#!/usr/bin/env bash
# Deploy script for Optical Shop — run this on the server.
#
# Usage:
#   ./deploy.sh            # deploy (install, migrate, build, restart)
#   ./deploy.sh --first    # first-time setup (also seeds the database)
#
# Assumes: Node.js 20+ installed, project already copied to this directory.

set -euo pipefail
cd "$(dirname "$0")"

APP_NAME="optical-shop"
PORT="${PORT:-3000}"

# --- Load .env -----------------------------------------------------------------
if [ -f .env ]; then
  set -a; . ./.env; set +a
fi

if [ -z "${SESSION_SECRET:-}" ]; then
  echo "ERROR: SESSION_SECRET is not set. Create a .env file first:"
  echo "  echo \"SESSION_SECRET=\$(openssl rand -hex 32)\" > .env"
  exit 1
fi

export NODE_ENV=production
export PORT

echo "==> Installing dependencies..."
npm ci

echo "==> Running database migrations..."
npx prisma migrate deploy

if [ "${1:-}" = "--first" ]; then
  echo "==> Seeding database (first deploy)..."
  npm run seed
fi

echo "==> Building..."
npm run build

# --- Restart -------------------------------------------------------------------
if systemctl list-unit-files 2>/dev/null | grep -q "^${APP_NAME}.service"; then
  echo "==> Restarting systemd service '${APP_NAME}'..."
  sudo systemctl restart "${APP_NAME}"
elif command -v pm2 >/dev/null 2>&1; then
  echo "==> Restarting with pm2..."
  pm2 describe "${APP_NAME}" >/dev/null 2>&1 \
    && pm2 restart "${APP_NAME}" \
    || pm2 start npm --name "${APP_NAME}" -- start
  pm2 save >/dev/null 2>&1 || true
else
  echo "==> No systemd unit or pm2 found."
  echo "    Stopping any running instance and starting in background with nohup..."
  pkill -f "next start" 2>/dev/null || true
  nohup npm start > "${APP_NAME}.log" 2>&1 &
  echo "    Started (pid $!), logs: ${APP_NAME}.log"
fi

echo "==> Done. App should be serving on http://localhost:${PORT}"
