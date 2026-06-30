# ☁️ CloudERP

> A modern, **production-ready**, open-source ERP system built as a **monorepo** — featuring JWT auth, HRMS, Orders, Invoices, Customers, Products, and a live Dashboard. Built with Fastify, React, PostgreSQL, Redis, RabbitMQ, and MinIO.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
[![Fastify](https://img.shields.io/badge/Fastify-5.x-black)](https://fastify.dev/)
[![React](https://img.shields.io/badge/React-18-61DAFB)](https://react.dev/)
[![Tests](https://img.shields.io/badge/Tests-36%20passing-brightgreen)](#testing)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED)](https://docs.docker.com/compose/)
[![License](https://img.shields.io/badge/License-MIT-green)](./LICENSE)

---

## 📋 Table of Contents

- [What is CloudERP?](#what-is-clouderp)
- [Modules](#modules)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Manual Setup](#manual-setup)
- [Local URLs & Credentials](#local-urls--credentials)
- [API Reference](#api-reference)
- [Admin Dashboard](#admin-dashboard)
- [Testing](#testing)
- [Database Schema](#database-schema)
- [Use Cases](#use-cases)
- [Roadmap](#roadmap)

---

## 🤔 What is CloudERP?

**CloudERP** is a full-stack, open-source Enterprise Resource Planning system. It gives you a working backend + admin UI that covers the core modules every business needs:

| Module | What it does |
|--------|-------------|
| 🔐 **Auth** | JWT register/login, role-based access (admin/user) |
| 📦 **Products** | Inventory with SKU, price, stock tracking |
| 👔 **HRMS** | Departments, Employees, Leave management & approval |
| 🤝 **Customers** | CRM — customer profiles and management |
| 🛒 **Orders** | Order creation with items, atomic stock deduction |
| 🧾 **Invoices** | Billing with GST (18%) auto-calculation |
| 📊 **Dashboard** | Live stats aggregated across all modules |

Real-world ERPs (SAP, Oracle, Tally) cost lakhs. CloudERP is the same architecture, open-source and free.

---

## 🧩 Modules

### 🔐 Authentication
- JWT-based stateless auth (7-day expiry)
- bcrypt password hashing (cost factor 10)
- Role-based access: `admin` sees all users, `user` sees own data

### 📦 Products
- Full CRUD with SKU (unique identifier), price, stock
- Stock auto-deducted when orders are placed

### 👔 HRMS (Human Resource Management)
- **Departments** — create org hierarchy (Engineering, Sales, HR, Finance, etc.)
- **Employees** — full profile: code, designation, salary, join date, department
- **Leave Management** — apply leave, manager approves/rejects, full audit trail

### 🤝 Customers
- Customer CRM: name, email, phone, company, city, country
- Linked to Orders and Invoices (foreign key relationships)

### 🛒 Orders
- Create orders with multiple line items (products + quantities)
- **DB Transaction** ensures atomic order creation + stock deduction
- Auto-generated order numbers: `ORD-20260630-0001`
- Status lifecycle: `pending → confirmed → delivered → cancelled`

### 🧾 Invoices
- Create invoices with line items
- **GST 18% auto-calculated**: subtotal → tax → total
- Auto-generated invoice numbers: `INV-20260630-0001`
- Status lifecycle: `draft → sent → paid → cancelled`
- Can be linked to an Order

### 📊 Dashboard
- Single endpoint aggregates all stats in parallel (`Promise.all`)
- Returns: total users, products, active employees, active customers, total orders, revenue, paid invoices

---

## 🏛️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                              │
│   Browser ──► React Admin Dashboard (Vite, port 5173)           │
│                        │  /api/* proxy                          │
└────────────────────────┼────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────┐
│                  API LAYER (Fastify, port 3000)                  │
│                                                                  │
│  CORS + Helmet ──► JWT preHandler ──► Route Handlers            │
│                                                                  │
│  Routes:                                                         │
│  /auth/*          → Auth (register, login)                      │
│  /products/*      → Products CRUD                               │
│  /departments/*   → HRMS Departments                            │
│  /employees/*     → HRMS Employees                              │
│  /leaves/*        → HRMS Leave Management                       │
│  /customers/*     → Customer CRM                                │
│  /orders/*        → Orders + DB Transactions                    │
│  /invoices/*      → Invoices + GST                              │
│  /dashboard/stats → Aggregated Stats                            │
└──────┬──────────────────────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────────────────────┐
│                   INFRASTRUCTURE LAYER (Docker)                  │
│                                                                  │
│  ┌─────────────┐  ┌──────────┐  ┌───────────┐  ┌────────────┐  │
│  │ PostgreSQL  │  │  Redis   │  │ RabbitMQ  │  │   MinIO    │  │
│  │  :5432      │  │  :6379   │  │ :5672     │  │ :9000/9001 │  │
│  │  10 tables  │  │  Cache   │  │  Queue    │  │  Storage   │  │
│  └─────────────┘  └──────────┘  └───────────┘  └────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### Monorepo Layout

```
clouderp/
├── apps/
│   ├── api/      → Fastify REST API (all modules)
│   ├── admin/    → React 18 + Vite Admin Dashboard
│   ├── worker/   → Background job processor (RabbitMQ consumer)
│   └── mobile/   → Mobile app (planned)
└── packages/
    ├── @clouderp/auth      → JWT + bcrypt helpers
    ├── @clouderp/database  → PostgreSQL pool
    ├── @clouderp/common    → Shared types
    ├── @clouderp/config    → Env config loader
    └── @clouderp/logger    → Pino structured logger
```

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Backend | Fastify v5 | 2-3× faster than Express (~77k req/s) |
| Language | TypeScript 5 | Type safety, better DX |
| Auth | JWT + bcrypt | Stateless, secure password hashing |
| Frontend | React 18 + Vite 5 | Fast SPA dev server |
| Database | PostgreSQL 15 | ACID transactions, foreign keys |
| Cache | Redis 7 | Ready for caching/sessions |
| Queue | RabbitMQ 3 | Async background jobs |
| Storage | MinIO (S3-compatible) | Free local S3 replacement |
| Testing | Vitest | 36 tests, 100% pass, mocked DB |
| Package Mgr | pnpm workspaces | Monorepo management |
| Container | Docker Compose | One-command local infra |

---

## 📁 Project Structure

```
clouderp/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── server.ts              # Fastify app factory + Auth + Products
│   │   │   ├── routes/
│   │   │   │   ├── hrms.ts            # Departments + Employees + Leaves
│   │   │   │   ├── customers.ts       # Customer CRM
│   │   │   │   ├── orders.ts          # Orders + DB Transactions
│   │   │   │   ├── invoices.ts        # Invoices + GST
│   │   │   │   └── dashboard.ts       # Stats aggregation
│   │   │   ├── config/
│   │   │   │   └── db.ts              # PostgreSQL pool singleton
│   │   │   └── __tests__/
│   │   │       ├── server.test.ts     # 17 tests: auth, users, products
│   │   │       └── modules.test.ts    # 19 tests: hrms, customers, dashboard
│   │   ├── .env.example
│   │   └── vitest.config.ts
│   ├── admin/
│   │   ├── src/
│   │   │   └── App.tsx                # 8-tab React admin dashboard
│   │   └── vite.config.ts             # Proxy /api/* → :3000
│   └── worker/                        # RabbitMQ consumer (ready to extend)
├── packages/
│   ├── auth/      # @clouderp/auth
│   ├── database/  # @clouderp/database
│   ├── common/    # @clouderp/common
│   ├── config/    # @clouderp/config
│   └── logger/    # @clouderp/logger
├── docker-compose.yml
├── start.sh        # One-command local startup
├── stop.sh         # One-command shutdown
└── docs/
    └── ARCHITECTURE.md
```

---

## 🚀 Quick Start

**Prerequisites:** [Docker Desktop](https://docs.docker.com/get-docker/), [Node.js 18+](https://nodejs.org/), [pnpm](https://pnpm.io/installation)

```bash
# 1. Clone
git clone https://github.com/Sushilchaudhary7217/clouderp.git
cd clouderp

# 2. Copy env
cp apps/api/.env.example apps/api/.env

# 3. Start everything
./start.sh
```

Done! Open **http://localhost:5173** in your browser.

To stop:
```bash
./stop.sh
```

---

## 🔧 Manual Setup

### 1. Start Docker infrastructure
```bash
docker compose up -d
```

### 2. Create database tables
```bash
docker exec -i clouderp_postgres psql -U admin -d clouderp_db << 'SQL'
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL, sku TEXT UNIQUE NOT NULL,
  price NUMERIC(10,2) DEFAULT 0, stock INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL, description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_code TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL, phone TEXT,
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  designation TEXT NOT NULL, salary NUMERIC(12,2) DEFAULT 0,
  join_date DATE NOT NULL, status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS leaves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL, from_date DATE NOT NULL, to_date DATE NOT NULL,
  days INTEGER NOT NULL DEFAULT 1, reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  approved_by UUID REFERENCES employees(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  phone TEXT, company TEXT, address TEXT, city TEXT,
  country TEXT DEFAULT 'India', status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending',
  total_amount NUMERIC(12,2) DEFAULT 0, notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL DEFAULT 1, unit_price NUMERIC(12,2) NOT NULL,
  total_price NUMERIC(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED
);
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT UNIQUE NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,
  subtotal NUMERIC(12,2) DEFAULT 0, tax_percent NUMERIC(5,2) DEFAULT 18,
  tax_amount NUMERIC(12,2) DEFAULT 0, total_amount NUMERIC(12,2) DEFAULT 0,
  notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL, quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(12,2) NOT NULL,
  total_price NUMERIC(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED
);
SQL
```

### 3. Configure environment
```bash
cp apps/api/.env.example apps/api/.env
```

### 4. Install dependencies
```bash
pnpm install --ignore-scripts   # root + api
cd apps/admin && npm install     # frontend
```

### 5. Start API
```bash
cd apps/api
DB_PASSWORD='Admin@123456789##' JWT_SECRET=my_super_secret_key_for_development_only \
DB_HOST=localhost DB_USER=admin DB_NAME=clouderp_db PORT=3000 HOST=127.0.0.1 \
node ../../node_modules/.pnpm/ts-node@*/node_modules/ts-node/dist/bin.js src/server.ts &
```

### 6. Start Frontend
```bash
cd apps/admin && npx vite &
```

---

## 🔐 Local URLs & Credentials

### Browser URLs

| Service | URL | Description |
|---------|-----|-------------|
| **Admin Dashboard** | **http://localhost:5173** | Main UI — open this |
| API Health | http://localhost:3000/health | API status |
| RabbitMQ Management | http://localhost:15672 | Message queue UI |
| MinIO Console | http://localhost:9001 | File storage UI |

### Login Accounts

| Email | Password | Role | Access |
|-------|----------|------|--------|
| `demo@clouderp.com` | `Demo@1234` | **admin** | All tabs including Users |
| `sysadmin@clouderp.com` | `Admin@123` | user | All tabs except Users |

> To create your own admin: register via UI → `docker exec -it clouderp_postgres psql -U admin -d clouderp_db -c "UPDATE users SET role='admin' WHERE email='you@example.com';"`

### Service Credentials

| Service | Username | Password |
|---------|----------|----------|
| PostgreSQL | `admin` | `Admin@123456789##` |
| RabbitMQ | `guest` | `guest` |
| MinIO | `minioadmin` | `minioadmin` |

---

## 📡 API Reference

**Base URL:** `http://localhost:3000`

### Public Endpoints (no token needed)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login → get JWT token |

### Auth & Users
| Method | Endpoint | Role |
|--------|----------|------|
| GET | `/users` | admin only |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/products` | List all |
| POST | `/products` | Create |
| PUT | `/products/:id` | Update |
| DELETE | `/products/:id` | Delete |

### HRMS
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/departments` | List departments |
| POST | `/departments` | Create department |
| DELETE | `/departments/:id` | Delete |
| GET | `/employees` | List employees (with dept name) |
| GET | `/employees/:id` | Single employee |
| POST | `/employees` | Create employee |
| PUT | `/employees/:id` | Update employee |
| DELETE | `/employees/:id` | Delete |
| GET | `/leaves` | All leave requests |
| GET | `/employees/:id/leaves` | Employee's leaves |
| POST | `/leaves` | Apply leave |
| PUT | `/leaves/:id/status` | Approve / Reject |

### Customers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/customers` | List all |
| GET | `/customers/:id` | Single customer |
| POST | `/customers` | Create |
| PUT | `/customers/:id` | Update |
| DELETE | `/customers/:id` | Delete |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/orders` | List all orders |
| GET | `/orders/:id` | Order + line items |
| POST | `/orders` | Create order (atomic transaction) |
| PUT | `/orders/:id/status` | Update status |
| DELETE | `/orders/:id` | Delete |

### Invoices
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/invoices` | List all |
| GET | `/invoices/:id` | Invoice + line items |
| POST | `/invoices` | Create invoice (GST auto-calc) |
| PUT | `/invoices/:id/status` | Update status |
| DELETE | `/invoices/:id` | Delete |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard/stats` | All module counts + revenue |

### Quick curl example
```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@clouderp.com","password":"Demo@1234"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['token'])")

# Dashboard stats
curl http://localhost:3000/dashboard/stats -H "Authorization: Bearer $TOKEN"

# Create employee
curl -X POST http://localhost:3000/employees \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"employee_code":"EMP010","name":"Anita Roy","email":"anita@co.com","designation":"Manager","join_date":"2024-01-01","salary":120000}'
```

---

## 🖥️ Admin Dashboard

**8 tabs at `http://localhost:5173`:**

| Tab | Icon | Features |
|-----|------|---------|
| Dashboard | 📊 | Stat cards — users, employees, revenue, orders |
| Products | 📦 | Add / Edit / Delete inventory |
| Users | 👥 | All registered users (admin role only) |
| HRMS | 👔 | Sub-tabs: Departments · Employees · Leaves |
| Customers | 🤝 | Customer CRUD with search |
| Orders | 🛒 | Order list with colored status badges |
| Invoices | 🧾 | Invoice list with GST totals |
| Health | 💚 | Live API health check |

---

## 🧪 Testing

```bash
cd apps/api
pnpm test
```

**36 tests across 2 files — all passing:**

| File | Suite | Tests |
|------|-------|-------|
| server.test.ts | Health | 1 |
| server.test.ts | Auth Register | 3 |
| server.test.ts | Auth Login | 3 |
| server.test.ts | Users | 3 |
| server.test.ts | Products CRUD | 7 |
| modules.test.ts | Departments | 4 |
| modules.test.ts | Employees | 5 |
| modules.test.ts | Leaves | 3 |
| modules.test.ts | Customers | 5 |
| modules.test.ts | Dashboard | 1 |

All tests use **mocked PostgreSQL pool** — no Docker needed, runs in ~700ms.

---

## 🗄️ Database Schema

**10 tables with foreign key relationships:**

```
users ──────────────────────────────────────────────────────
products ───────────────────────────────────────────────────
                                                            │
departments ◄── employees ──► leaves                       │
                                                            │
customers ◄── orders ◄── order_items ──────────────────────┘
         └──► invoices ◄── invoice_items
```

**Foreign key behaviors:**
- `employees.department_id` → `ON DELETE SET NULL` (employee stays if dept deleted)
- `leaves.employee_id` → `ON DELETE CASCADE` (leaves deleted with employee)
- `orders.customer_id` → `ON DELETE RESTRICT` (can't delete customer with orders)
- `order_items.product_id` → `ON DELETE RESTRICT` (can't delete product in order)

---

## 💼 Use Cases

1. **Small business inventory + HR** — products, staff, leaves all in one system
2. **Freelancer billing** — customers + invoices with GST, download-ready
3. **Order management** — track orders from placement to delivery
4. **SaaS backend starter** — auth + CRUD + transactions already done, add your domain
5. **Learning production architecture** — monorepo, Fastify, JWT, transactions, testing

---

## 🗺️ Roadmap

- [x] JWT Authentication (register/login/RBAC)
- [x] Products inventory CRUD
- [x] HRMS — departments, employees, leave management
- [x] Customers CRM
- [x] Orders with DB transactions + stock deduction
- [x] Invoices with GST calculation
- [x] Dashboard stats API
- [x] React Admin Dashboard (8 tabs)
- [x] 36 Vitest unit tests
- [x] Docker Compose infrastructure
- [ ] Redis caching for product/employee lists
- [ ] Email notifications via RabbitMQ worker
- [ ] File uploads — employee photos, invoice PDFs (MinIO)
- [ ] Payroll module
- [ ] Reports & analytics (charts)
- [ ] GitHub Actions CI/CD
- [ ] Kubernetes deployment manifests
- [ ] Swagger / OpenAPI docs
- [ ] Mobile app (React Native)

---

## 🤝 Contributing

```bash
git checkout -b feature/your-feature
git commit -m 'feat: description'
git push origin feature/your-feature
# Open a Pull Request
```

---

## 📄 License

MIT © 2026 CloudERP Contributors

---

<div align="center">
Built with ☁️ &nbsp; TypeScript · Fastify · React · PostgreSQL · Docker
</div>
