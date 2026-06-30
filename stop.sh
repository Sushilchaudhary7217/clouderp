#!/usr/bin/env bash
# ─────────────────────────────────────────────
# CloudERP  –  Stop all local services
# Usage: ./stop.sh
# ─────────────────────────────────────────────
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GREEN='\033[0;32m'; NC='\033[0m'
log() { echo -e "${GREEN}[clouderp]${NC} $*"; }

log "Stopping API server..."
[ -f /tmp/clouderp-api.pid ] && kill "$(cat /tmp/clouderp-api.pid)" 2>/dev/null && rm /tmp/clouderp-api.pid || true
pkill -f "ts-node.*server.ts" 2>/dev/null || true

log "Stopping Admin frontend..."
[ -f /tmp/clouderp-admin.pid ] && kill "$(cat /tmp/clouderp-admin.pid)" 2>/dev/null && rm /tmp/clouderp-admin.pid || true
pkill -f "vite" 2>/dev/null || true

log "Stopping Docker services..."
docker compose -f "$ROOT/docker-compose.yml" down

log "✅ All services stopped."
