import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';

export function registerInvoiceRoutes(server: FastifyInstance, getPool: () => Pool) {

  server.get('/invoices', async () => {
    const res = await getPool().query(`
      SELECT i.*, c.name AS customer_name, c.email AS customer_email
      FROM invoices i
      JOIN customers c ON i.customer_id = c.id
      ORDER BY i.created_at DESC
    `);
    return { success: true, data: res.rows };
  });

  server.get<{ Params: { id: string } }>(
    '/invoices/:id', async (req, reply) => {
      const inv = await getPool().query(`
        SELECT i.*, c.name AS customer_name, c.email AS customer_email
        FROM invoices i
        JOIN customers c ON i.customer_id = c.id
        WHERE i.id = $1
      `, [req.params.id]);
      if (!inv.rows.length)
        return reply.code(404).send({ success: false, error: 'Invoice not found' });

      const items = await getPool().query(
        'SELECT * FROM invoice_items WHERE invoice_id=$1', [req.params.id]
      );
      return { success: true, data: { ...inv.rows[0], items: items.rows } };
    }
  );

  server.post<{
    Body: {
      customer_id: string;
      order_id?: string;
      due_date: string;
      tax_percent?: number;
      notes?: string;
      items: { description: string; quantity: number; unit_price: number }[];
    }
  }>('/invoices', async (req, reply) => {
    const {
      customer_id, order_id, due_date,
      tax_percent = 18, notes, items
    } = req.body ?? {} as any;

    if (!customer_id || !due_date || !items?.length)
      return reply.code(400).send({
        success: false,
        error: 'customer_id, due_date, items required'
      });

    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const countRes = await client.query('SELECT COUNT(*) FROM invoices');
      const seq = String(Number(countRes.rows[0].count) + 1).padStart(4, '0');
      const invoice_number = `INV-${dateStr}-${seq}`;

      const subtotal: number = items.reduce(
        (s: number, i: any) => s + i.quantity * i.unit_price, 0
      );
      const tax_amount = +(subtotal * tax_percent / 100).toFixed(2);
      const total_amount = +(subtotal + tax_amount).toFixed(2);

      const invRes = await client.query(
        `INSERT INTO invoices
           (invoice_number, customer_id, order_id, due_date,
            subtotal, tax_percent, tax_amount, total_amount, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [invoice_number, customer_id, order_id ?? null, due_date,
          subtotal, tax_percent, tax_amount, total_amount, notes ?? null]
      );
      const invoice = invRes.rows[0];

      for (const item of items) {
        await client.query(
          `INSERT INTO invoice_items (invoice_id, description, quantity, unit_price)
           VALUES ($1,$2,$3,$4)`,
          [invoice.id, item.description, item.quantity, item.unit_price]
        );
      }

      await client.query('COMMIT');
      return reply.code(201).send({ success: true, data: invoice });
    } catch (e: any) {
      await client.query('ROLLBACK');
      return reply.code(500).send({ success: false, error: e.message });
    } finally {
      client.release();
    }
  });

  server.put<{ Params: { id: string }; Body: { status: string } }>(
    '/invoices/:id/status', async (req, reply) => {
      const { status } = req.body ?? {} as any;
      if (!status)
        return reply.code(400).send({ success: false, error: 'status required' });
      const res = await getPool().query(
        `UPDATE invoices SET status=$1 WHERE id=$2 RETURNING *`,
        [status, req.params.id]
      );
      if (!res.rows.length)
        return reply.code(404).send({ success: false, error: 'Not found' });
      return { success: true, data: res.rows[0] };
    }
  );

  server.delete<{ Params: { id: string } }>(
    '/invoices/:id', async (req, reply) => {
      const res = await getPool().query(
        'DELETE FROM invoices WHERE id=$1 RETURNING id', [req.params.id]
      );
      if (!res.rows.length)
        return reply.code(404).send({ success: false, error: 'Not found' });
      return { success: true, message: 'Deleted' };
    }
  );
}
