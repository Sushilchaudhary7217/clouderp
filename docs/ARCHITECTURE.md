# CloudERP — Architecture Deep Dive

## Overview

CloudERP is a **monorepo** containing a full-stack ERP application. It follows a clean separation of concerns across three layers: Client, API, and Infrastructure.

---

## 1. Monorepo Structure

```
clouderp/
├── apps/          → Deployable applications
│   ├── api/       → Node.js REST API
│   ├── admin/     → React SPA
│   ├── worker/    → Background job processor
│   └── mobile/    → Mobile app (future)
└── packages/      → Shared internal libraries
    ├── auth/
    ├── database/
    ├── common/
    ├── config/
    └── logger/
```

**Tooling:** pnpm workspaces — allows packages to reference each other via `@clouderp/package-name` without publishing to npm.

---

## 2. API Layer (apps/api)

### Framework: Fastify v5

Fastify is chosen over Express for:
- **2-3x faster** throughput (benchmarks: ~77k req/s vs ~30k req/s)
- Built-in **JSON schema validation**
- **TypeScript-first** design
- Built-in logging via Pino

### Route Architecture

All routes are currently in `server.ts` (single-file for simplicity). The production path is to split into route plugins:

```
src/
├── server.ts          ← app factory (buildServer function)
├── routes/
│   ├── auth.ts        ← /auth/register, /auth/login
│   ├── products.ts    ← /products CRUD
│   └── users.ts       ← /users (admin)
├── hooks/
│   └── auth-guard.ts  ← JWT verification preHandler
├── services/
│   ├── auth.service.ts
│   └── product.service.ts
└── config/
    └── db.ts          ← PG Pool singleton
```

### Authentication Flow

```
Client                    API                     DB
  │                        │                       │
  ├─POST /auth/register──► │                       │
  │  {email,name,pass}     │──bcrypt.hash(pass)    │
  │                        │──INSERT users ────────►│
  │                        │◄─ {id} ───────────────┤
  │◄─ {token: JWT} ────────│                       │
  │                        │                       │
  ├─POST /auth/login ─────►│                       │
  │  {email,pass}          │──SELECT users ────────►│
  │                        │◄─ {hash,role} ─────── │
  │                        │──bcrypt.compare()      │
  │◄─ {token: JWT} ────────│                       │
  │                        │                       │
  ├─GET /products ────────►│                       │
  │  Bearer: <JWT>         │──verifyToken()         │
  │                        │──SELECT products ─────►│
  │◄─ {data: [...]} ───────│◄──────────────────────┤
```

### JWT Token Structure

```json
{
  "userId": "uuid",
  "email": "user@example.com",
  "role": "user | admin",
  "iat": 1782788567,
  "exp": 1783393367
}
```

- Signed with `HS256` algorithm
- 7-day expiry
- Role embedded in token (stateless RBAC)

---

## 3. Frontend Layer (apps/admin)

### Framework: React 18 + Vite 5

**Component Structure (App.tsx — single file):**

```
<App>
  └─ authed?
      ├─ <Dashboard>
      │    ├─ <ProductsTab>   → CRUD products
      │    ├─ <UsersTab>      → View users (admin)
      │    └─ <HealthTab>     → API health display
      └─ <LoginPage>
           ├─ Login form
           └─ Register form
```

**API Communication:**
- All fetch calls go to `/api/*`
- Vite proxy rewrites to `http://localhost:3000/*`
- JWT stored in `localStorage`
- Token auto-attached via `Authorization: Bearer` header

---

## 4. Infrastructure Layer

### PostgreSQL 15

**Schema:**
```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,    -- bcrypt hash, never plain text
  role TEXT NOT NULL DEFAULT 'user',  -- 'user' | 'admin'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Products table
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,       -- Stock Keeping Unit
  price NUMERIC(10,2) DEFAULT 0,
  stock INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Connection:** `pg.Pool` with max 10 connections, singleton pattern.

### Redis 7

Currently running, ready for:
- Session storage
- Rate limiting
- API response caching
- Real-time features (pub/sub)

### RabbitMQ 3

Currently running, ready for:
- Email sending (register → welcome email)
- Invoice generation (order → PDF → email)
- Inventory alerts (stock < threshold)
- Audit log processing

### MinIO (S3-compatible)

Currently running, ready for:
- Product images
- Invoice PDFs
- Document attachments
- User avatars

---

## 5. Security Considerations

| Concern | Implementation |
|---------|---------------|
| Password storage | bcrypt with salt rounds = 10 |
| Auth tokens | JWT HS256, 7-day TTL |
| Route protection | preHandler hook validates every non-public route |
| CORS | `@fastify/cors` — currently `*`, should restrict in prod |
| Headers | `@fastify/helmet` — sets security HTTP headers |
| SQL injection | Parameterized queries (`$1, $2`) — never string concat |
| `.env` secrets | Gitignored, `.env.example` provided |

**Production hardening needed:**
- Restrict CORS origin to specific domains
- Move JWT secret to environment variable management (AWS Secrets Manager, etc.)
- Add rate limiting (`@fastify/rate-limit`)
- Add request validation schemas
- Use HTTPS / TLS termination

---

## 6. Testing Strategy

```
apps/api/src/__tests__/server.test.ts
```

**Approach:** Unit testing with mocked DB pool.

```ts
// Mock the DB pool — no real DB needed
function makePool(queryFn) {
  return { query: vi.fn(queryFn) };
}
```

This means:
- Tests run in **< 1 second** (no Docker needed)
- Tests are **deterministic** (controlled data)
- CI/CD can run tests **without infrastructure**

**Test Coverage:**
- Health endpoint
- Auth: register (success, duplicate, validation)
- Auth: login (success, wrong password, missing fields)
- Users: auth guard, role guard, success
- Products: full CRUD (7 scenarios)

---

## 7. Deployment Options

### Local Development
```bash
./start.sh
```

### Docker Compose (full stack)
```bash
# Add API + Admin services to docker-compose.yml
docker compose up -d
```

### Kubernetes
```
docker/kubernetes/   ← K8s manifests (planned)
```

### Cloud
- **API:** AWS ECS, Railway, Render, Fly.io
- **Admin:** Vercel, Netlify, AWS S3 + CloudFront
- **DB:** AWS RDS (PostgreSQL), Supabase
- **Queue:** AWS SQS (replace RabbitMQ), CloudAMQP
- **Storage:** AWS S3 (replace MinIO)
- **Cache:** AWS ElastiCache (replace Redis)
