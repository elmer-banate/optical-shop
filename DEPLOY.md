# Vercel demo with Turso

Use an empty Turso database and fictional records only. Set these server-only
variables in Vercel for the deployment environment. Keep secrets out of Git.

- TURSO_DATABASE_URL (libsql://...)
- TURSO_AUTH_TOKEN (write access)
- SESSION_SECRET (at least 32 random characters)
- DEMO_ADMIN_PASSWORD (at least 16 characters for the first deployment)

Use separate databases for previews or disable previews. Leave Vercel system
environment variables enabled. The repository build command generates Prisma
Client, applies SQLite migrations through libSQL and creates demo@optical.local
as superuser with one branch if there are no users. The password variable
does not reset existing accounts. The demo starts without sample inventory.
Product photos are stored in Turso. Local records and files stay local.

The Turso runner tracks applied folders in _demo_migrations. Use Prisma-generated
SQL with one statement terminator per line. Test migrations with
`npx tsx --test prisma/setup-demo.test.ts`. The regular Prisma CLI and seed,
reset and reset-admin scripts target local SQLite only.

# Deploying to a Local Linux Server

This is a self-contained Next.js + SQLite app. **No Docker or database server required** — the database is a single file (`prisma/dev.db`).

## Requirements

- Node.js 20 or newer (`node -v` to check)
- npm (comes with Node)

## Deploying with `deploy.sh`

The repo includes `deploy.sh`, which runs the whole deploy for you. You only need to do the setup in "First-time setup" once — after that, deployments are a single command.

### First-time setup (on the server, once)

```bash
# 1. Copy the project to the server (see "Manual steps" section for rsync)
cd /opt/optical-shop

# 2. Create .env with a session secret
echo "SESSION_SECRET=$(openssl rand -hex 32)" > .env

# 3. Make the script executable (only needed if the bit was lost in copy)
chmod +x deploy.sh

# 4. Run the first deploy (this also seeds the database)
./deploy.sh --first
```

### Regular deploys

After copying new code to the server (exclude `prisma/dev.db` and `uploads/` — see "Updating to a new version"):

```bash
cd /opt/optical-shop
./deploy.sh
```

### What the script does

| Step | Command it runs |
|------|-----------------|
| Load `.env`, verify `SESSION_SECRET` is set | — |
| Install dependencies | `npm ci` |
| Apply database migrations | `npx prisma migrate deploy` |
| Seed database | `npm run seed` (only with `--first`) |
| Build the app | `npm run build` |
| Restart the app | see below |

### How it restarts the app

The script auto-detects, in this order:

1. **systemd** — if an `optical-shop.service` unit exists, runs `sudo systemctl restart optical-shop` (may prompt for your sudo password)
2. **pm2** — if `pm2` is installed, restarts or starts the app as `optical-shop`
3. **nohup fallback** — kills any running `next start` and starts in the background, logging to `optical-shop.log`

### Options

- `PORT` — override the port (default `3000`): `PORT=8080 ./deploy.sh`

### Verifying it worked

```bash
curl http://localhost:3000        # should return the app's HTML

# logs, depending on how it was restarted:
journalctl -u optical-shop -f     # systemd
pm2 logs optical-shop             # pm2
tail -f optical-shop.log          # nohup fallback
```

### Common errors

| Error | Fix |
|-------|-----|
| `SESSION_SECRET is not set` | Create `.env` as shown in step 2 above |
| `Permission denied` running `./deploy.sh` | `chmod +x deploy.sh` |
| `node: command not found` | Install Node.js 20+ on the server |
| `sudo: a password is required` | Run the script as a user with sudo, or restart manually: `sudo systemctl restart optical-shop` |

## Manual steps

### 1. Copy the project to the server

Copy everything **except** `node_modules` and `.next`:

```bash
rsync -av --exclude node_modules --exclude .next --exclude .git \
  ./optical-shop/ user@server:/opt/optical-shop/
```

### 2. Install dependencies

```bash
cd /opt/optical-shop
npm ci
```

### 3. Set the environment variable

Create a `.env` file (or export it in your shell / systemd unit):

```bash
SESSION_SECRET=<a-long-random-string>
```

Generate one with:

```bash
openssl rand -hex 32
```

> `DATABASE_URL` is not needed — the schema uses `file:./dev.db` (SQLite).

### 4. Set up the database

```bash
npx prisma migrate deploy   # create/migrate the SQLite database
npm run seed                # optional: load initial data (admin user, etc.)
```

### 5. Build and start

```bash
npm run build
npm start        # serves on http://localhost:3000
```

## Keeping it running (systemd)

Create `/etc/systemd/system/optical-shop.service`:

```ini
[Unit]
Description=Optical Shop
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/optical-shop
Environment=NODE_ENV=production
Environment=SESSION_SECRET=your-random-secret-here
Environment=PORT=3000
ExecStart=/usr/bin/npm start
Restart=always
User=optical

[Install]
WantedBy=multi-user.target
```

Then:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now optical-shop
```

## Updating to a new version

```bash
rsync -av --exclude node_modules --exclude .next --exclude .git \
  --exclude prisma/dev.db --exclude uploads \
  ./optical-shop/ user@server:/opt/optical-shop/

cd /opt/optical-shop
npm ci
npx prisma migrate deploy
npm run build
sudo systemctl restart optical-shop
```

> **Important:** exclude `prisma/dev.db` and `uploads/` when syncing so you don't overwrite live data.

## Backups

Only two things hold state — back them up regularly:

- `prisma/dev.db` — the entire database
- `uploads/` — product images

```bash
cp prisma/dev.db backups/dev-$(date +%F).db
tar czf backups/uploads-$(date +%F).tar.gz uploads/
```

## Optional: reverse proxy (HTTPS / port 80)

Put nginx or Caddy in front if you need a real domain or HTTPS. Example Caddyfile:

```
optical.local {
    reverse_proxy localhost:3000
}
```

## Notes

- SQLite is fine for a single-server setup — do not run multiple app instances against the same `dev.db`.
- Logs from systemd: `journalctl -u optical-shop -f`
