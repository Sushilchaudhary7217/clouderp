#!/usr/bin/env bash
# ─────────────────────────────────────────────
# CloudERP  –  One-command local start
# Usage: ./start.sh
# ─────────────────────────────────────────────
set -e

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
API_DIR="$ROOT/apps/api"
ADMIN_DIR="$ROOT/apps/admin"

# ── Colours ──────────────────────────────────
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'

log()  { echo -e "${GREEN}[clouderp]${NC} $*"; }
warn() { echo -e "${YELLOW}[clouderp]${NC} $*"; }

# ── 1. Docker infrastructure ─────────────────
log "Starting Docker services (Postgres, Redis, RabbitMQ, MinIO)..."
docker compose -f "$ROOT/docker-compose.yml" up -d
sleep 3

# ── 2. Database tables ───────────────────────
log "Ensuring database tables exist..."
docker exec clouderp_postgres psql -U admin -d clouderp_db -c "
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
" > /dev/null 2>&1 && log "Tables ready." || warn "Table check skipped (may already exist)."

# ── 3. API env file ──────────────────────────
if [ ! -f "$API_DIR/.env" ]; then
  warn ".env not found – copying from .env.example"
  cp "$API_DIR/.env.example" "$API_DIR/.env"
fi

# Read .env values (ignore comments, handle quoted values)
eval "$(grep -v '^#' "$API_DIR/.env" | grep '=' | sed 's/^/export /')" 2>/dev/null || true

# ── 4. Install deps ──────────────────────────
log "Installing root dependencies (pnpm)..."
cd "$ROOT" && pnpm install --ignore-scripts 2>/dev/null || true

log "Installing admin dependencies (npm)..."
cd "$ADMIN_DIR" && npm install --silent 2>/dev/null || true

# ── 5. Start API ─────────────────────────────
log "Starting API server on :${PORT:-3000}..."
TSNODE=$(ls "$ROOT/node_modules/.pnpm/ts-node@"*/node_modules/ts-node/dist/bin.js 2>/dev/null | head -1)

if [ -z "$TSNODE" ]; then
  warn "ts-node not found via pnpm – trying global ts-node"
  TSNODE="ts-node"
fi

cd "$API_DIR"
DB_HOST="${DB_HOST:-localhost}" \
DB_PORT="${DB_PORT:-5432}" \
DB_USER="${DB_USER:-admin}" \
DB_PASSWORD="${DB_PASSWORD}" \
DB_NAME="${DB_NAME:-clouderp_db}" \
JWT_SECRET="${JWT_SECRET:-change_me}" \
PORT="${PORT:-3000}" \
HOST="${HOST:-127.0.0.1}" \
  nohup node "$TSNODE" src/server.ts > /tmp/clouderp-api.log 2>&1 &
API_PID=$!
echo $API_PID > /tmp/clouderp-api.pid
log "API started (PID $API_PID) – logs: tail -f /tmp/clouderp-api.log"

sleep 3

# ── 6. Start Admin Frontend ──────────────────
log "Starting Admin frontend on :5173..."
cd "$ADMIN_DIR"
nohup npx vite > /tmp/clouderp-admin.log 2>&1 &
ADMIN_PID=$!
echo $ADMIN_PID > /tmp/clouderp-admin.pid
log "Admin started (PID $ADMIN_PID) – logs: tail -f /tmp/clouderp-admin.log"

sleep 3

# ── 7. Health check ──────────────────────────
log "Running health check..."
if curl -sf "http://localhost:${PORT:-3000}/health" > /dev/null; then
  log "✅ API is healthy at http://localhost:${PORT:-3000}"
else
  warn "⚠️  API health check failed – check /tmp/clouderp-api.log"
fi

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║       CloudERP is running! 🚀             ║${NC}"
echo -e "${GREEN}╠══════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║  API      → http://localhost:3000         ║${NC}"
echo -e "${GREEN}║  Admin UI → http://localhost:5173         ║${NC}"
echo -e "${GREEN}║  RabbitMQ → http://localhost:15672        ║${NC}"
echo -e "${GREEN}║  MinIO    → http://localhost:9001         ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════╝${NC}"
echo ""
log "To stop: ./stop.sh"
