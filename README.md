# ☁️ CloudERP

> A modern, cloud-native Enterprise Resource Planning (ERP) system built as a **production-ready monorepo** — featuring a Fastify REST API, React Admin dashboard, JWT authentication, PostgreSQL database, Redis caching, RabbitMQ message queue, and MinIO object storage.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
[![Fastify](https://img.shields.io/badge/Fastify-5.x-black)](https://fastify.dev/)
[![React](https://img.shields.io/badge/React-18-61DAFB)](https://react.dev/)
[![Tests](https://img.shields.io/badge/Tests-17%20passing-brightgreen)](#testing)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED)](https://docs.docker.com/compose/)
[![License](https://img.shields.io/badge/License-MIT-green)](./LICENSE)

---

## 📋 Table of Contents

- [What is CloudERP?](#what-is-clouderp)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start (1 command)](#quick-start)
- [Manual Setup](#manual-setup)
- [API Reference](#api-reference)
- [Admin Dashboard](#admin-dashboard)
- [Testing](#testing)
- [Services & Ports](#services--ports)
- [Use Cases](#use-cases)
- [Roadmap](#roadmap)

---

## 🤔 What is CloudERP?

**CloudERP** is an open-source, full-stack ERP starter kit designed for businesses that need to manage:

- 👥 **Users** — role-based access control (admin / user)
- 📦 **Products** — inventory with SKU, price, and stock tracking
- 🔐 **Authentication** — JWT-based secure login & registration
- 🏗️ **Infrastructure** — PostgreSQL, Redis, RabbitMQ, MinIO — all containerized

It is **not** a toy project. It is architected to scale — with a monorepo structure, shared packages, a message queue for async jobs, and object storage for files.

### Who is it for?
- Developers learning **production-grade backend/full-stack** architecture
- Startups that need a **working ERP base** to customise
- Teams evaluating **Fastify + React + TypeScript** stack
- Anyone who wants a **battle-tested monorepo** template

---

## 🏛️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                          │
│                                                             │
│   Browser  ──►  React Admin (Vite, port 5173)               │
│                      │  /api/* proxy                        │
└──────────────────────┼──────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                      API LAYER (port 3000)                   │
│                                                             │
│   Fastify v5  ──  TypeScript  ──  JWT Auth                  │
│        │                │               │                   │
│    Routes:          Middleware:      Services:               │
│   /health           CORS             bcrypt                 │
│   /auth/*           Helmet           jsonwebtoken           │
│   /users            Auth Guard       pg (PostgreSQL)        │
│   /products                                                 │
└──────┬──────────────────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────────────────┐
│                   INFRASTRUCTURE LAYER                       │
│                                                             │
│  ┌──────────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐  │
│  │  PostgreSQL  │  │  Redis   │  │RabbitMQ  │  │ MinIO  │  │
│  │   :5432      │  │  :6379   │  │ :5672    │  │ :9000  │  │
│  │  (primary DB)│  │ (cache,  │  │(message  │  │(object │  │
│  │  users table │  │  sessions│  │ queue)   │  │storage)│  │
│  │  products    │  │          │  │          │  │        │  │
│  └──────────────┘  └──────────┘  └──────────┘  └────────┘  │
│                    Docker Network: clouderp_net              │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

```
1. User → Admin UI (React/Vite :5173)
2. Admin UI → /api/* → Vite Proxy → API (:3000)
3. API → validates JWT → executes handler
4. Handler → PostgreSQL (data) / Redis (cache) / RabbitMQ (async jobs)
5. Workers → consume RabbitMQ queue → process background tasks
6. Files → MinIO S3-compatible storage
```

### Monorepo Package Graph

```
apps/
  ├── api/        ← Fastify REST API (main backend)
  │     └── depends on: pg, fastify, bcryptjs, jsonwebtoken
  ├── admin/      ← React + Vite Admin Dashboard
  │     └── depends on: react, react-dom, vite
  ├── worker/     ← Background job processor (RabbitMQ consumer)
  └── mobile/     ← Mobile app (planned)

packages/
  ├── @clouderp/auth      ← JWT helpers, bcrypt wrappers
  ├── @clouderp/database  ← PostgreSQL pool + query helpers
  ├── @clouderp/common    ← Shared types, utilities
  ├── @clouderp/config    ← Environment config loader
  └── @clouderp/logger    ← Pino structured logger
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend** | [Fastify v5](https://fastify.dev/) | High-performance HTTP server |
| **Language** | TypeScript 5 | Type safety across the stack |
| **Auth** | JWT + bcrypt | Stateless auth, password hashing |
| **Frontend** | React 18 + Vite 5 | Admin dashboard SPA |
| **Database** | PostgreSQL 15 | Primary relational data store |
| **Cache** | Redis 7 | Sessions, caching (ready to use) |
| **Queue** | RabbitMQ 3 | Async background job processing |
| **Storage** | MinIO | S3-compatible object storage |
| **Testing** | Vitest | Unit tests (17 tests, 100% pass) |
| **Package Mgr** | pnpm workspaces | Monorepo dependency management |
| **Container** | Docker Compose | Local infrastructure orchestration |

---

## 📁 Project Structure

```
clouderp/
├── apps/
│   ├── api/                    # Backend REST API
│   │   ├── src/
│   │   │   ├── server.ts       # Main Fastify server + all routes
│   │   │   ├── config/
│   │   │   │   └── db.ts       # PostgreSQL connection pool
│   │   │   ├── routes/
│   │   │   │   └── health.ts   # Health check route
│   │   │   └── __tests__/
│   │   │       └── server.test.ts  # 17 unit tests
│   │   ├── .env                # Local environment (gitignored)
│   │   ├── .env.example        # Environment template
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vitest.config.ts
│   ├── admin/                  # React Admin Dashboard
│   │   ├── src/
│   │   │   ├── App.tsx         # Full app: Login, Products, Users, Health
│   │   │   └── main.tsx        # React entry point
│   │   ├── index.html
│   │   ├── vite.config.ts      # Vite + proxy config
│   │   └── package.json
│   ├── worker/                 # Background job worker (RabbitMQ)
│   └── mobile/                 # Mobile app (future)
├── packages/
│   ├── auth/                   # @clouderp/auth  – JWT + bcrypt
│   ├── database/               # @clouderp/database – PG pool
│   ├── common/                 # @clouderp/common – shared types
│   ├── config/                 # @clouderp/config – env loader
│   └── logger/                 # @clouderp/logger – Pino logger
├── docker/
│   └── kubernetes/             # K8s manifests (planned)
├── docker-compose.yml          # All infrastructure services
├── start.sh                    # 🚀 One-command local startup
├── stop.sh                     # 🛑 One-command shutdown
├── pnpm-workspace.yaml         # pnpm monorepo config
└── package.json                # Root workspace package
```

---

## 🚀 Quick Start

**Prerequisites:** [Docker](https://docs.docker.com/get-docker/), [Node.js 18+](https://nodejs.org/), [pnpm](https://pnpm.io/installation)

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/clouderp.git
cd clouderp

# 2. Copy env file
cp apps/api/.env.example apps/api/.env

# 3. One command to start everything!
./start.sh
```

That's it! After 10-15 seconds:

| Service | URL |
|---------|-----|
| 🖥️ Admin Dashboard | http://localhost:5173 |
| 🔌 API | http://localhost:3000 |
| 🗄️ RabbitMQ Management | http://localhost:15672 (guest/guest) |
| 📦 MinIO Console | http://localhost:9001 (minioadmin/minioadmin) |

To stop everything:
```bash
./stop.sh
```

---

## 🔧 Manual Setup

### Step 1: Start Infrastructure

```bash
docker compose up -d
```

This starts:
- **PostgreSQL** on port 5432 (`clouderp_db`)
- **Redis** on port 6379
- **RabbitMQ** on port 5672 (management UI: 15672)
- **MinIO** on port 9000 (console: 9001)

### Step 2: Create Database Tables

```bash
docker exec -i clouderp_postgres psql -U admin -d clouderp_db << 'SQL'
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  price NUMERIC(10,2) DEFAULT 0,
  stock INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
SQL
```

### Step 3: Configure Environment

```bash
cp apps/api/.env.example apps/api/.env
# Edit apps/api/.env if needed
```

### Step 4: Install Dependencies

```bash
# Root + API dependencies
pnpm install --ignore-scripts

# Admin frontend
cd apps/admin && npm install
```

### Step 5: Start API

```bash
# From root directory
cd apps/api
DB_HOST=localhost DB_PORT=5432 DB_USER=admin \
DB_PASSWORD='Admin@123456789##' DB_NAME=clouderp_db \
JWT_SECRET=my_super_secret_key_for_development_only \
PORT=3000 HOST=127.0.0.1 \
node ../../node_modules/.pnpm/ts-node@*/node_modules/ts-node/dist/bin.js src/server.ts
```

### Step 6: Start Admin Frontend

```bash
cd apps/admin && npx vite
# Opens at http://localhost:5173
```

---

## 📡 API Reference

### Base URL: `http://localhost:3000`

#### 🟢 Public Endpoints (no auth required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Server health check |
| `POST` | `/auth/register` | Register new user |
| `POST` | `/auth/login` | Login, get JWT token |

#### 🔐 Protected Endpoints (Bearer token required)

| Method | Endpoint | Description | Role |
|--------|----------|-------------|------|
| `GET` | `/products` | List all products | any |
| `POST` | `/products` | Create product | any |
| `PUT` | `/products/:id` | Update product | any |
| `DELETE` | `/products/:id` | Delete product | any |
| `GET` | `/users` | List all users | admin |

#### Example: Register + Login + Use API

```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","name":"Your Name","password":"YourPass@123"}'

# Login (get token)
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"YourPass@123"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['token'])")

# List products (authenticated)
curl http://localhost:3000/products \
  -H "Authorization: Bearer $TOKEN"

# Create product
curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Laptop Pro","sku":"LPT-001","price":1299.99,"stock":50}'
```

#### Response Format

All responses follow a consistent structure:

```json
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": "Error message" }
```

---

## 🖥️ Admin Dashboard

The React admin panel at `http://localhost:5173` provides:

- **Login / Register** — JWT auth with local storage token
- **Products tab** — full CRUD: add, edit, delete products
- **Users tab** — view all users (admin-only in API)
- **Health tab** — live API health check display

The Vite dev server proxies all `/api/*` requests to the backend:
```ts
// vite.config.ts
proxy: {
  '/api': { target: 'http://localhost:3000', rewrite: (p) => p.replace(/^\/api/, '') }
}
```

---

## 🧪 Testing

```bash
cd apps/api
pnpm test
# or
node ../../node_modules/.pnpm/vitest@*/node_modules/vitest/vitest.mjs run
```

**17 tests across 5 test suites:**

| Suite | Tests |
|-------|-------|
| `GET /health` | 1 |
| `POST /auth/register` | 3 |
| `POST /auth/login` | 3 |
| `GET /users` | 3 |
| Products CRUD | 7 |

All tests use **in-memory mocks** (no real DB needed) — fast, reliable CI.

---

## 🔌 Services & Ports

| Service | Port | Credentials | UI |
|---------|------|-------------|-----|
| Fastify API | 3000 | — | — |
| React Admin | 5173 | — | http://localhost:5173 |
| PostgreSQL | 5432 | admin / Admin@123456789## | — |
| Redis | 6379 | — | — |
| RabbitMQ | 5672 | guest / guest | http://localhost:15672 |
| MinIO API | 9000 | minioadmin / minioadmin | — |
| MinIO Console | 9001 | minioadmin / minioadmin | http://localhost:9001 |

---

## 💼 Use Cases

### 1. Small Business Inventory System
Register products with SKU, price, stock. Update quantities. Multi-user access with roles.

### 2. SaaS Backend Starter
Use this as your API foundation. Add your domain models (orders, customers, invoices) to the existing auth + product pattern.

### 3. Learning Resource
Perfect for studying:
- Monorepo architecture with pnpm workspaces
- Fastify with TypeScript in production patterns
- JWT auth with bcrypt password hashing
- Docker Compose for local dev
- React + Vite frontend with proxy to backend
- Vitest unit testing with mocked DB

### 4. ERP Platform Base
Extend with:
- **Orders** management
- **Customers** / CRM module
- **Invoices** & billing
- **Reports** & analytics
- **Email** notifications via RabbitMQ + worker

---

## 🗺️ Roadmap

- [x] Auth (JWT register/login)
- [x] Products CRUD API
- [x] React Admin Dashboard
- [x] Docker Compose infrastructure
- [x] 17 unit tests
- [ ] Orders module
- [ ] Customer / CRM module
- [ ] Email worker (RabbitMQ → Nodemailer)
- [ ] File uploads (MinIO integration)
- [ ] Redis caching layer
- [ ] Kubernetes manifests
- [ ] CI/CD with GitHub Actions
- [ ] API documentation (Swagger/OpenAPI)
- [ ] Mobile app (React Native)

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/orders-module`
3. Commit your changes: `git commit -m 'feat: add orders CRUD'`
4. Push the branch: `git push origin feature/orders-module`
5. Open a Pull Request

---

## 📄 License

MIT © 2026 CloudERP Contributors

---

<div align="center">
Built with ☁️ TypeScript · Fastify · React · PostgreSQL · Docker
</div>
