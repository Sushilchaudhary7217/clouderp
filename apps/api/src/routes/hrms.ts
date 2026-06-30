import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';

export function registerHrmsRoutes(server: FastifyInstance, getPool: () => Pool) {

  // ── Departments ────────────────────────────────────────────

  server.get('/departments', async () => {
    const res = await getPool().query(
      'SELECT * FROM departments ORDER BY name ASC'
    );
    return { success: true, data: res.rows };
  });

  server.post<{ Body: { name: string; description?: string } }>(
    '/departments', async (req, reply) => {
      const { name, description } = req.body ?? {} as any;
      if (!name)
        return reply.code(400).send({ success: false, error: 'name required' });
      try {
        const res = await getPool().query(
          `INSERT INTO departments (name, description) VALUES ($1,$2) RETURNING *`,
          [name, description ?? null]
        );
        return reply.code(201).send({ success: true, data: res.rows[0] });
      } catch (e: any) {
        if (e.code === '23505')
          return reply.code(409).send({ success: false, error: 'Department already exists' });
        return reply.code(500).send({ success: false, error: e.message });
      }
    }
  );

  server.delete<{ Params: { id: string } }>(
    '/departments/:id', async (req, reply) => {
      const res = await getPool().query(
        'DELETE FROM departments WHERE id=$1 RETURNING id',
        [req.params.id]
      );
      if (!res.rows.length)
        return reply.code(404).send({ success: false, error: 'Not found' });
      return { success: true, message: 'Deleted' };
    }
  );

  // ── Employees ──────────────────────────────────────────────

  server.get('/employees', async () => {
    const res = await getPool().query(`
      SELECT e.*, d.name AS department_name
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      ORDER BY e.created_at DESC
    `);
    return { success: true, data: res.rows };
  });

  server.get<{ Params: { id: string } }>(
    '/employees/:id', async (req, reply) => {
      const res = await getPool().query(`
        SELECT e.*, d.name AS department_name
        FROM employees e
        LEFT JOIN departments d ON e.department_id = d.id
        WHERE e.id = $1
      `, [req.params.id]);
      if (!res.rows.length)
        return reply.code(404).send({ success: false, error: 'Employee not found' });
      return { success: true, data: res.rows[0] };
    }
  );

  server.post<{
    Body: {
      employee_code: string; name: string; email: string;
      phone?: string; department_id?: string; designation: string;
      salary?: number; join_date: string; status?: string;
    }
  }>('/employees', async (req, reply) => {
    const {
      employee_code, name, email, phone, department_id,
      designation, salary = 0, join_date, status = 'active'
    } = req.body ?? {} as any;
    if (!employee_code || !name || !email || !designation || !join_date)
      return reply.code(400).send({
        success: false,
        error: 'employee_code, name, email, designation, join_date required'
      });
    try {
      const res = await getPool().query(
        `INSERT INTO employees
           (employee_code,name,email,phone,department_id,designation,salary,join_date,status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [employee_code, name, email, phone ?? null,
          department_id ?? null, designation, salary, join_date, status]
      );
      return reply.code(201).send({ success: true, data: res.rows[0] });
    } catch (e: any) {
      if (e.code === '23505')
        return reply.code(409).send({ success: false, error: 'Employee code or email already exists' });
      return reply.code(500).send({ success: false, error: e.message });
    }
  });

  server.put<{
    Params: { id: string };
    Body: { name?: string; designation?: string; salary?: number; department_id?: string; status?: string; };
  }>('/employees/:id', async (req, reply) => {
    const { name, designation, salary, department_id, status } = req.body ?? {} as any;
    const res = await getPool().query(
      `UPDATE employees SET
         name        = COALESCE($1, name),
         designation = COALESCE($2, designation),
         salary      = COALESCE($3, salary),
         department_id = COALESCE($4, department_id),
         status      = COALESCE($5, status)
       WHERE id = $6 RETURNING *`,
      [name, designation, salary, department_id, status, req.params.id]
    );
    if (!res.rows.length)
      return reply.code(404).send({ success: false, error: 'Not found' });
    return { success: true, data: res.rows[0] };
  });

  server.delete<{ Params: { id: string } }>(
    '/employees/:id', async (req, reply) => {
      const res = await getPool().query(
        'DELETE FROM employees WHERE id=$1 RETURNING id',
        [req.params.id]
      );
      if (!res.rows.length)
        return reply.code(404).send({ success: false, error: 'Not found' });
      return { success: true, message: 'Deleted' };
    }
  );

  // ── Leave Management ───────────────────────────────────────

  server.get('/leaves', async () => {
    const res = await getPool().query(`
      SELECT l.*, e.name AS employee_name, e.employee_code
      FROM leaves l
      JOIN employees e ON l.employee_id = e.id
      ORDER BY l.created_at DESC
    `);
    return { success: true, data: res.rows };
  });

  server.get<{ Params: { employeeId: string } }>(
    '/employees/:employeeId/leaves', async (req) => {
      const res = await getPool().query(
        `SELECT * FROM leaves WHERE employee_id=$1 ORDER BY created_at DESC`,
        [req.params.employeeId]
      );
      return { success: true, data: res.rows };
    }
  );

  server.post<{
    Body: {
      employee_id: string; leave_type: string;
      from_date: string; to_date: string; days: number; reason?: string;
    }
  }>('/leaves', async (req, reply) => {
    const { employee_id, leave_type, from_date, to_date, days, reason } = req.body ?? {} as any;
    if (!employee_id || !leave_type || !from_date || !to_date || !days)
      return reply.code(400).send({
        success: false,
        error: 'employee_id, leave_type, from_date, to_date, days required'
      });
    const res = await getPool().query(
      `INSERT INTO leaves (employee_id,leave_type,from_date,to_date,days,reason)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [employee_id, leave_type, from_date, to_date, days, reason ?? null]
    );
    return reply.code(201).send({ success: true, data: res.rows[0] });
  });

  server.put<{ Params: { id: string }; Body: { status: string; approved_by?: string } }>(
    '/leaves/:id/status', async (req, reply) => {
      const { status, approved_by } = req.body ?? {} as any;
      if (!status)
        return reply.code(400).send({ success: false, error: 'status required' });
      const res = await getPool().query(
        `UPDATE leaves SET status=$1, approved_by=$2 WHERE id=$3 RETURNING *`,
        [status, approved_by ?? null, req.params.id]
      );
      if (!res.rows.length)
        return reply.code(404).send({ success: false, error: 'Leave not found' });
      return { success: true, data: res.rows[0] };
    }
  );
}
