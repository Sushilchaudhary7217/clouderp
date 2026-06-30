import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { Pool } from 'pg';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { registerHrmsRoutes } from './routes/hrms';
import { registerCustomerRoutes } from './routes/customers';
import { registerOrderRoutes } from './routes/orders';
import { registerInvoiceRoutes } from './routes/invoices';
import { registerDashboardRoutes } from './routes/dashboard';

interface TokenPayload { userId: string; email: string; role: string; }

function getSecret() {
  return process.env.JWT_SECRET || 'dev_secret_change_in_production';
}
function signToken(p: TokenPayload) {
  return jwt.sign(p, getSecret(), { expiresIn: '7d' });
}
function verifyToken(t: string) {
  return jwt.verify(t, getSecret()) as TokenPayload;
}
async function hashPw(pw: string) { return bcrypt.hash(pw, 10); }
async function comparePw(pw: string, hash: string) { return bcrypt.compare(pw, hash); }

let _pool: Pool | null = null;

function getPool(): Pool {
  if (!_pool) {
    _pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'admin',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'clouderp_db',
    });
  }
  return _pool;
}

export function setPool(p: Pool) { _pool = p; }

export async function buildServer() {
  const server = Fastify({ logger: false });

  await server.register(cors, { origin: '*' });
  await server.register(helmet, { global: true });

  server.get('/health', async () => ({ status: 'OK', timestamp: new Date().toISOString() }));

  server.post<{ Body: { email: string; name: string; password: string } }>(
    '/auth/register', async (req, reply) => {
      const { email, name, password } = req.body ?? {};
      if (!email || !name || !password)
        return reply.code(400).send({ success: false, error: 'email, name, password required' });
      try {
        const hash = await hashPw(password);
        const res = await getPool().query<{ id: string }>(
          `INSERT INTO users (email,name,password_hash,role) VALUES ($1,$2,$3,'user') RETURNING id`,
          [email, name, hash]
        );
        const token = signToken({ userId: res.rows[0].id, email, role: 'user' });
        return reply.code(201).send({ success: true, data: { token } });
      } catch (e: any) {
        if (e.code === '23505') return reply.code(409).send({ success: false, error: 'Email already exists' });
        return reply.code(500).send({ success: false, error: e.message });
      }
    }
  );

  server.post<{ Body: { email: string; password: string } }>(
    '/auth/login', async (req, reply) => {
      const { email, password } = req.body ?? {};
      if (!email || !password) return reply.code(400).send({ success: false, error: 'email, password required' });
      const res = await getPool().query<{ id: string; password_hash: string; role: string }>(
        'SELECT id, password_hash, role FROM users WHERE email=$1', [email]
      );
      if (!res.rows.length) return reply.code(401).send({ success: false, error: 'Invalid credentials' });
      if (!await comparePw(password, res.rows[0].password_hash))
        return reply.code(401).send({ success: false, error: 'Invalid credentials' });
      const token = signToken({ userId: res.rows[0].id, email, role: res.rows[0].role });
      return { success: true, data: { token } };
    }
  );

  const OPEN = ['/health', '/auth/register', '/auth/login'];
  server.addHook('preHandler', async (req: any, reply) => {
    if (OPEN.includes(req.url)) return;
    const auth = req.headers['authorization'];
    if (!auth?.startsWith('Bearer '))
      return reply.code(401).send({ success: false, error: 'Missing auth token' });
    try { req.user = verifyToken(auth.slice(7)); }
    catch { return reply.code(401).send({ success: false, error: 'Invalid token' }); }
  });

  server.get('/users', async (req: any, reply) => {
    if (req.user.role !== 'admin') return reply.code(403).send({ success: false, error: 'Forbidden' });
    const res = await getPool().query('SELECT id,email,name,role,created_at FROM users ORDER BY created_at DESC');
    return { success: true, data: res.rows };
  });

  server.get('/products', async () => {
    const res = await getPool().query('SELECT * FROM products ORDER BY created_at DESC');
    return { success: true, data: res.rows };
  });

  server.post<{ Body: { name: string; sku: string; price?: number; stock?: number } }>(
    '/products', async (req, reply) => {
      const { name, sku, price = 0, stock = 0 } = req.body ?? {} as any;
      if (!name || !sku) return reply.code(400).send({ success: false, error: 'name, sku required' });
      const res = await getPool().query(
        `INSERT INTO products (name,sku,price,stock) VALUES ($1,$2,$3,$4) RETURNING *`,
        [name, sku, price, stock]
      );
      return reply.code(201).send({ success: true, data: res.rows[0] });
    }
  );

  server.put<{ Params: { id: string }; Body: { name?: string; price?: number; stock?: number } }>(
    '/products/:id', async (req, reply) => {
      const res = await getPool().query(
        `UPDATE products SET name=COALESCE($1,name),price=COALESCE($2,price),stock=COALESCE($3,stock) WHERE id=$4 RETURNING *`,
        [req.body.name, req.body.price, req.body.stock, req.params.id]
      );
      if (!res.rows.length) return reply.code(404).send({ success: false, error: 'Not found' });
      return { success: true, data: res.rows[0] };
    }
  );

  server.delete<{ Params: { id: string } }>('/products/:id', async (req, reply) => {
    const res = await getPool().query('DELETE FROM products WHERE id=$1 RETURNING id', [req.params.id]);
    if (!res.rows.length) return reply.code(404).send({ success: false, error: 'Not found' });
    return { success: true, message: 'Deleted' };
  });

  // ── New Modules ───────────────────────────────────────────────
  registerHrmsRoutes(server, getPool);
  registerCustomerRoutes(server, getPool);
  registerOrderRoutes(server, getPool);
  registerInvoiceRoutes(server, getPool);
  registerDashboardRoutes(server, getPool);

  return server;
}

if (require.main === module) {
  // Load .env only when running directly (not in tests)
  require('dotenv').config();
  buildServer().then(server =>
    server.listen({ port: Number(process.env.PORT) || 3000, host: process.env.HOST || '127.0.0.1' },
      (err, addr) => { if (err) { console.error(err); process.exit(1); } console.log(`API at ${addr}`); }
    )
  );
}
