import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';

export function registerCustomerRoutes(server: FastifyInstance, getPool: () => Pool) {

  server.get('/customers', async () => {
    const res = await getPool().query(
      'SELECT * FROM customers ORDER BY created_at DESC'
    );
    return { success: true, data: res.rows };
  });

  server.get<{ Params: { id: string } }>(
    '/customers/:id', async (req, reply) => {
      const res = await getPool().query(
        'SELECT * FROM customers WHERE id=$1', [req.params.id]
      );
      if (!res.rows.length)
        return reply.code(404).send({ success: false, error: 'Customer not found' });
      return { success: true, data: res.rows[0] };
    }
  );

  server.post<{
    Body: {
      name: string; email: string; phone?: string;
      company?: string; address?: string; city?: string; country?: string;
    }
  }>('/customers', async (req, reply) => {
    const { name, email, phone, company, address, city, country = 'India' } = req.body ?? {} as any;
    if (!name || !email)
      return reply.code(400).send({ success: false, error: 'name, email required' });
    try {
      const res = await getPool().query(
        `INSERT INTO customers (name,email,phone,company,address,city,country)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [name, email, phone ?? null, company ?? null, address ?? null, city ?? null, country]
      );
      return reply.code(201).send({ success: true, data: res.rows[0] });
    } catch (e: any) {
      if (e.code === '23505')
        return reply.code(409).send({ success: false, error: 'Email already exists' });
      return reply.code(500).send({ success: false, error: e.message });
    }
  });

  server.put<{
    Params: { id: string };
    Body: { name?: string; phone?: string; company?: string; address?: string; city?: string; status?: string; };
  }>('/customers/:id', async (req, reply) => {
    const { name, phone, company, address, city, status } = req.body ?? {} as any;
    const res = await getPool().query(
      `UPDATE customers SET
         name    = COALESCE($1, name),
         phone   = COALESCE($2, phone),
         company = COALESCE($3, company),
         address = COALESCE($4, address),
         city    = COALESCE($5, city),
         status  = COALESCE($6, status)
       WHERE id = $7 RETURNING *`,
      [name, phone, company, address, city, status, req.params.id]
    );
    if (!res.rows.length)
      return reply.code(404).send({ success: false, error: 'Not found' });
    return { success: true, data: res.rows[0] };
  });

  server.delete<{ Params: { id: string } }>(
    '/customers/:id', async (req, reply) => {
      const res = await getPool().query(
        'DELETE FROM customers WHERE id=$1 RETURNING id', [req.params.id]
      );
      if (!res.rows.length)
        return reply.code(404).send({ success: false, error: 'Not found' });
      return { success: true, message: 'Deleted' };
    }
  );
}
