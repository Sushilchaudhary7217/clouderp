import { describe, it, expect, vi, beforeAll } from 'vitest';
import jwt from 'jsonwebtoken';

const TEST_SECRET = 'dev_secret_change_in_production';

// Set env before server is imported so getSecret() returns the right value
beforeAll(() => {
  process.env.JWT_SECRET = TEST_SECRET;
});

import { buildServer, setPool } from '../server';

// NOTE: Orders and Invoices endpoints are NOT tested here because they use
// pool.connect() for transactions, which requires a more complex client mock
// (with query/release methods). The simple pool.query mock pattern used here
// is not sufficient for those routes.

function makePool(queryFn: (sql: string, params?: unknown[]) => any) {
  return { query: vi.fn(queryFn), connect: vi.fn() } as any;
}

async function makeServer(queryFn: (sql: string, params?: unknown[]) => any) {
  setPool(makePool(queryFn));
  const s = await buildServer();
  await s.ready();
  return s;
}

function token(role = 'user') {
  return 'Bearer ' + jwt.sign({ userId: 'u1', email: 'test@test.com', role }, TEST_SECRET);
}

// ── Departments ───────────────────────────────────────────────

describe('Departments', () => {
  const dept = { id: 'd1', name: 'Engineering', description: 'Dev team' };

  it('GET /departments returns list', async () => {
    const s = await makeServer(() => ({ rows: [dept] }));
    const res = await s.inject({
      method: 'GET',
      url: '/departments',
      headers: { authorization: token() },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data).toHaveLength(1);
    expect(JSON.parse(res.body).data[0].name).toBe('Engineering');
    await s.close();
  });

  it('POST /departments creates department', async () => {
    const s = await makeServer(() => ({ rows: [dept] }));
    const res = await s.inject({
      method: 'POST',
      url: '/departments',
      headers: { authorization: token() },
      payload: { name: 'Engineering', description: 'Dev team' },
    });
    expect(res.statusCode).toBe(201);
    expect(JSON.parse(res.body).data.name).toBe('Engineering');
    await s.close();
  });

  it('POST /departments returns 400 when name missing', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({
      method: 'POST',
      url: '/departments',
      headers: { authorization: token() },
      payload: { description: 'No name here' },
    });
    expect(res.statusCode).toBe(400);
    await s.close();
  });

  it('POST /departments returns 409 on duplicate name', async () => {
    const s = await makeServer(() => {
      const e: any = new Error('duplicate');
      e.code = '23505';
      throw e;
    });
    const res = await s.inject({
      method: 'POST',
      url: '/departments',
      headers: { authorization: token() },
      payload: { name: 'Engineering' },
    });
    expect(res.statusCode).toBe(409);
    await s.close();
  });
});

// ── Employees ─────────────────────────────────────────────────

describe('Employees', () => {
  const employee = {
    id: 'e1',
    employee_code: 'EMP001',
    name: 'Alice',
    email: 'alice@test.com',
    designation: 'Engineer',
    join_date: '2024-01-01',
    department_name: 'Engineering',
  };

  it('GET /employees returns list', async () => {
    const s = await makeServer(() => ({ rows: [employee] }));
    const res = await s.inject({
      method: 'GET',
      url: '/employees',
      headers: { authorization: token() },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data).toHaveLength(1);
    expect(JSON.parse(res.body).data[0].name).toBe('Alice');
    await s.close();
  });

  it('POST /employees creates employee', async () => {
    const s = await makeServer(() => ({ rows: [employee] }));
    const res = await s.inject({
      method: 'POST',
      url: '/employees',
      headers: { authorization: token() },
      payload: {
        employee_code: 'EMP001',
        name: 'Alice',
        email: 'alice@test.com',
        designation: 'Engineer',
        join_date: '2024-01-01',
      },
    });
    expect(res.statusCode).toBe(201);
    expect(JSON.parse(res.body).data.name).toBe('Alice');
    await s.close();
  });

  it('POST /employees returns 400 when required fields missing', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({
      method: 'POST',
      url: '/employees',
      headers: { authorization: token() },
      payload: { name: 'Alice' }, // missing employee_code, email, designation, join_date
    });
    expect(res.statusCode).toBe(400);
    await s.close();
  });

  it('GET /employees/:id returns employee', async () => {
    const s = await makeServer(() => ({ rows: [employee] }));
    const res = await s.inject({
      method: 'GET',
      url: '/employees/e1',
      headers: { authorization: token() },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data.name).toBe('Alice');
    await s.close();
  });

  it('GET /employees/:id returns 404 when not found', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({
      method: 'GET',
      url: '/employees/missing',
      headers: { authorization: token() },
    });
    expect(res.statusCode).toBe(404);
    await s.close();
  });
});

// ── Leaves ────────────────────────────────────────────────────

describe('Leaves', () => {
  const leave = {
    id: 'l1',
    employee_id: 'e1',
    leave_type: 'annual',
    from_date: '2024-06-01',
    to_date: '2024-06-05',
    days: 5,
    employee_name: 'Alice',
    employee_code: 'EMP001',
  };

  it('GET /leaves returns list', async () => {
    const s = await makeServer(() => ({ rows: [leave] }));
    const res = await s.inject({
      method: 'GET',
      url: '/leaves',
      headers: { authorization: token() },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data).toHaveLength(1);
    expect(JSON.parse(res.body).data[0].leave_type).toBe('annual');
    await s.close();
  });

  it('POST /leaves creates leave', async () => {
    const s = await makeServer(() => ({ rows: [leave] }));
    const res = await s.inject({
      method: 'POST',
      url: '/leaves',
      headers: { authorization: token() },
      payload: {
        employee_id: 'e1',
        leave_type: 'annual',
        from_date: '2024-06-01',
        to_date: '2024-06-05',
        days: 5,
      },
    });
    expect(res.statusCode).toBe(201);
    expect(JSON.parse(res.body).data.leave_type).toBe('annual');
    await s.close();
  });

  it('POST /leaves returns 400 when required fields missing', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({
      method: 'POST',
      url: '/leaves',
      headers: { authorization: token() },
      payload: { employee_id: 'e1' }, // missing leave_type, from_date, to_date, days
    });
    expect(res.statusCode).toBe(400);
    await s.close();
  });
});

// ── Customers ─────────────────────────────────────────────────

describe('Customers', () => {
  const customer = {
    id: 'c1',
    name: 'Acme Corp',
    email: 'acme@test.com',
    phone: '1234567890',
    company: 'Acme',
    country: 'India',
    status: 'active',
  };

  it('GET /customers returns list', async () => {
    const s = await makeServer(() => ({ rows: [customer] }));
    const res = await s.inject({
      method: 'GET',
      url: '/customers',
      headers: { authorization: token() },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data).toHaveLength(1);
    expect(JSON.parse(res.body).data[0].name).toBe('Acme Corp');
    await s.close();
  });

  it('POST /customers creates customer', async () => {
    const s = await makeServer(() => ({ rows: [customer] }));
    const res = await s.inject({
      method: 'POST',
      url: '/customers',
      headers: { authorization: token() },
      payload: { name: 'Acme Corp', email: 'acme@test.com' },
    });
    expect(res.statusCode).toBe(201);
    expect(JSON.parse(res.body).data.name).toBe('Acme Corp');
    await s.close();
  });

  it('POST /customers returns 400 when name or email missing', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({
      method: 'POST',
      url: '/customers',
      headers: { authorization: token() },
      payload: { name: 'Acme Corp' }, // missing email
    });
    expect(res.statusCode).toBe(400);
    await s.close();
  });

  it('POST /customers returns 409 on duplicate email', async () => {
    const s = await makeServer(() => {
      const e: any = new Error('duplicate');
      e.code = '23505';
      throw e;
    });
    const res = await s.inject({
      method: 'POST',
      url: '/customers',
      headers: { authorization: token() },
      payload: { name: 'Acme Corp', email: 'acme@test.com' },
    });
    expect(res.statusCode).toBe(409);
    await s.close();
  });

  it('DELETE /customers/:id deletes customer', async () => {
    const s = await makeServer(() => ({ rows: [{ id: 'c1' }] }));
    const res = await s.inject({
      method: 'DELETE',
      url: '/customers/c1',
      headers: { authorization: token() },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).success).toBe(true);
    await s.close();
  });

  it('DELETE /customers/:id returns 404 when not found', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({
      method: 'DELETE',
      url: '/customers/missing',
      headers: { authorization: token() },
    });
    expect(res.statusCode).toBe(404);
    await s.close();
  });
});

// ── Dashboard ─────────────────────────────────────────────────

describe('Dashboard', () => {
  it('GET /dashboard/stats returns counts', async () => {
    // dashboard runs 6 Promise.all queries; each call gets the same mock row
    const s = await makeServer((sql: string) => {
      if (sql.includes('SUM')) {
        // orders query: COUNT(*) + SUM(total_amount)
        return { rows: [{ count: '10', revenue: '50000' }] };
      }
      return { rows: [{ count: '5' }] };
    });
    const res = await s.inject({
      method: 'GET',
      url: '/dashboard/stats',
      headers: { authorization: token() },
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.success).toBe(true);
    expect(body.data).toMatchObject({
      total_users: 5,
      total_products: 5,
      active_employees: 5,
      active_customers: 5,
      total_orders: 10,
      total_revenue: 50000,
      paid_invoices: 5,
    });
    await s.close();
  });
});
