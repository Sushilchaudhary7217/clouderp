import { describe, it, expect, vi, beforeAll } from 'vitest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const TEST_SECRET = 'dev_secret_change_in_production';

// Set env before server is imported so getSecret() returns the right value
beforeAll(() => {
  process.env.JWT_SECRET = TEST_SECRET;
});

import { buildServer, setPool } from '../server';

function makePool(queryFn: (sql: string, params?: unknown[]) => any) {
  return { query: vi.fn(queryFn) } as any;
}

async function makeServer(queryFn: (sql: string, params?: unknown[]) => any) {
  setPool(makePool(queryFn));
  const s = await buildServer();
  await s.ready();
  return s;
}

function token(role: string) {
  return 'Bearer ' + jwt.sign({ userId: 'u1', email: 'test@test.com', role }, TEST_SECRET);
}

// ── Health ────────────────────────────────────────────────────
describe('GET /health', () => {
  it('returns OK', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).status).toBe('OK');
    await s.close();
  });
});

// ── Auth ──────────────────────────────────────────────────────
describe('POST /auth/register', () => {
  it('returns 400 when fields missing', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({ method: 'POST', url: '/auth/register', payload: { email: 'a@b.com' } });
    expect(res.statusCode).toBe(400);
    await s.close();
  });

  it('creates user and returns token', async () => {
    const s = await makeServer(() => ({ rows: [{ id: 'uuid-1' }] }));
    const res = await s.inject({
      method: 'POST', url: '/auth/register',
      payload: { email: 'test@test.com', name: 'Test', password: 'pass123' },
    });
    expect(res.statusCode).toBe(201);
    expect(JSON.parse(res.body).data.token).toBeTruthy();
    await s.close();
  });

  it('returns 409 on duplicate email', async () => {
    const s = await makeServer(() => { const e: any = new Error(); e.code = '23505'; throw e; });
    const res = await s.inject({
      method: 'POST', url: '/auth/register',
      payload: { email: 'dup@test.com', name: 'D', password: 'p' },
    });
    expect(res.statusCode).toBe(409);
    await s.close();
  });
});

describe('POST /auth/login', () => {
  it('returns 400 on missing fields', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({ method: 'POST', url: '/auth/login', payload: {} });
    expect(res.statusCode).toBe(400);
    await s.close();
  });

  it('returns 401 for unknown user', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({ method: 'POST', url: '/auth/login', payload: { email: 'x@x.com', password: 'x' } });
    expect(res.statusCode).toBe(401);
    await s.close();
  });

  it('returns token for valid credentials', async () => {
    const hash = await bcrypt.hash('mypassword', 10);
    const s = await makeServer(() => ({ rows: [{ id: 'u1', password_hash: hash, role: 'user' }] }));
    const res = await s.inject({
      method: 'POST', url: '/auth/login', payload: { email: 'u@test.com', password: 'mypassword' },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data.token).toBeTruthy();
    await s.close();
  });
});

// ── Users ─────────────────────────────────────────────────────
describe('GET /users', () => {
  it('returns 401 with no token', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({ method: 'GET', url: '/users' });
    expect(res.statusCode).toBe(401);
    await s.close();
  });

  it('returns 403 for non-admin', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({ method: 'GET', url: '/users', headers: { authorization: token('user') } });
    expect(res.statusCode).toBe(403);
    await s.close();
  });

  it('returns list for admin', async () => {
    const s = await makeServer(() => ({ rows: [{ id: 'u1', email: 'a@b.com', name: 'A', role: 'admin' }] }));
    const res = await s.inject({ method: 'GET', url: '/users', headers: { authorization: token('admin') } });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data).toHaveLength(1);
    await s.close();
  });
});

// ── Products ──────────────────────────────────────────────────
describe('Products CRUD', () => {
  const product = { id: 'p1', name: 'Widget', sku: 'WDG-01', price: 9.99, stock: 100 };

  it('GET /products returns list', async () => {
    const s = await makeServer(() => ({ rows: [product] }));
    const res = await s.inject({ method: 'GET', url: '/products', headers: { authorization: token('user') } });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data).toHaveLength(1);
    await s.close();
  });

  it('POST /products creates product', async () => {
    const s = await makeServer(() => ({ rows: [product] }));
    const res = await s.inject({
      method: 'POST', url: '/products',
      headers: { authorization: token('user') },
      payload: { name: 'Widget', sku: 'WDG-01', price: 9.99, stock: 100 },
    });
    expect(res.statusCode).toBe(201);
    expect(JSON.parse(res.body).data.name).toBe('Widget');
    await s.close();
  });

  it('POST /products returns 400 when sku missing', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({
      method: 'POST', url: '/products',
      headers: { authorization: token('user') },
      payload: { name: 'Widget' },
    });
    expect(res.statusCode).toBe(400);
    await s.close();
  });

  it('PUT /products/:id updates product', async () => {
    const s = await makeServer(() => ({ rows: [{ ...product, price: 19.99 }] }));
    const res = await s.inject({
      method: 'PUT', url: '/products/p1',
      headers: { authorization: token('user') },
      payload: { price: 19.99 },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data.price).toBe(19.99);
    await s.close();
  });

  it('PUT /products/:id returns 404', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({
      method: 'PUT', url: '/products/miss',
      headers: { authorization: token('user') },
      payload: { price: 5 },
    });
    expect(res.statusCode).toBe(404);
    await s.close();
  });

  it('DELETE /products/:id deletes product', async () => {
    const s = await makeServer(() => ({ rows: [{ id: 'p1' }] }));
    const res = await s.inject({ method: 'DELETE', url: '/products/p1', headers: { authorization: token('user') } });
    expect(res.statusCode).toBe(200);
    await s.close();
  });

  it('DELETE /products/:id returns 404', async () => {
    const s = await makeServer(() => ({ rows: [] }));
    const res = await s.inject({ method: 'DELETE', url: '/products/miss', headers: { authorization: token('user') } });
    expect(res.statusCode).toBe(404);
    await s.close();
  });
});
