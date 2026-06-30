import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';

export function registerOrderRoutes(server: FastifyInstance, getPool: () => Pool) {

  server.get('/orders', async () => {
    const res = await getPool().query(`
      SELECT o.*, c.name AS customer_name, c.email AS customer_email
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      ORDER BY o.created_at DESC
    `);
    return { success: true, data: res.rows };
  });

  server.get<{ Params: { id: string } }>(
    '/orders/:id', async (req, reply) => {
      const order = await getPool().query(`
        SELECT o.*, c.name AS customer_name
        FROM orders o
        JOIN customers c ON o.customer_id = c.id
        WHERE o.id = $1
      `, [req.params.id]);
      if (!order.rows.length)
        return reply.code(404).send({ success: false, error: 'Order not found' });

      const items = await getPool().query(`
        SELECT oi.*, p.name AS product_name, p.sku
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = $1
      `, [req.params.id]);

      return { success: true, data: { ...order.rows[0], items: items.rows } };
    }
  );

  server.post<{
    Body: {
      customer_id: string;
      items: { product_id: string; quantity: number; unit_price: number }[];
      notes?: string;
    }
  }>('/orders', async (req, reply) => {
    const { customer_id, items, notes } = req.body ?? {} as any;
    if (!customer_id || !items?.length)
      return reply.code(400).send({ success: false, error: 'customer_id and items required' });

    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Generate order number: ORD-YYYYMMDD-XXXX
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const countRes = await client.query('SELECT COUNT(*) FROM orders');
      const seq = String(Number(countRes.rows[0].count) + 1).padStart(4, '0');
      const order_number = `ORD-${dateStr}-${seq}`;

      const total_amount = items.reduce(
        (sum: number, i: any) => sum + i.quantity * i.unit_price, 0
      );

      const orderRes = await client.query(
        `INSERT INTO orders (order_number, customer_id, total_amount, notes)
         VALUES ($1,$2,$3,$4) RETURNING *`,
        [order_number, customer_id, total_amount, notes ?? null]
      );
      const order = orderRes.rows[0];

      for (const item of items) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
           VALUES ($1,$2,$3,$4)`,
          [order.id, item.product_id, item.quantity, item.unit_price]
        );
        // Deduct stock
        await client.query(
          `UPDATE products SET stock = stock - $1 WHERE id = $2`,
          [item.quantity, item.product_id]
        );
      }

      await client.query('COMMIT');
      return reply.code(201).send({ success: true, data: order });
    } catch (e: any) {
      await client.query('ROLLBACK');
      return reply.code(500).send({ success: false, error: e.message });
    } finally {
      client.release();
    }
  });

  server.put<{ Params: { id: string }; Body: { status: string } }>(
    '/orders/:id/status', async (req, reply) => {
      const { status } = req.body ?? {} as any;
      if (!status)
        return reply.code(400).send({ success: false, error: 'status required' });
      const res = await getPool().query(
        `UPDATE orders SET status=$1 WHERE id=$2 RETURNING *`,
        [status, req.params.id]
      );
      if (!res.rows.length)
        return reply.code(404).send({ success: false, error: 'Not found' });
      return { success: true, data: res.rows[0] };
    }
  );

  server.delete<{ Params: { id: string } }>(
    '/orders/:id', async (req, reply) => {
      const res = await getPool().query(
        'DELETE FROM orders WHERE id=$1 RETURNING id', [req.params.id]
      );
      if (!res.rows.length)
        return reply.code(404).send({ success: false, error: 'Not found' });
      return { success: true, message: 'Deleted' };
    }
  );
}
