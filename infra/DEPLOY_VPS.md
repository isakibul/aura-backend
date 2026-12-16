# Unmanaged VPS Deployment Guide (GitHub Actions Tarball → PM2 + Nginx + Docker Infra)

## Architecture
- **GitHub Actions** runs tests, builds TypeScript/Next.js, packages a production `.tar.gz` artifact per changed app, and uploads it via SCP.
- **VPS** never builds code — it only extracts the artifact, links persistent `.env` files from `/var/www/ecom/env/`, runs Prisma migrations, and reloads PM2.
- **Docker** runs only local infrastructure (`postgres`, `redis`, `rabbitmq`, `minio`) bound strictly to `127.0.0.1`.
- **Nginx + Certbot** serves `yourdomain.com`, `api.yourdomain.com`, and `cdn.yourdomain.com` over HTTPS.

---

## Step 1: One-Time VPS Prep (Ubuntu 24.04 + Node 22 + PM2 + Nginx + Docker)

Ensure Node.js on your VPS matches the GitHub Actions runner (**Node 22**):
```bash
node -v   # should be v22.x (matches ubuntu-24.04 + setup-node 22 for bcrypt)
sudo npm i -g pm2 prisma
```

Create the app and persistent env directories:
```bash
sudo mkdir -p /var/www/ecom/env /var/www/ecom/infra
sudo chown -R $USER:$USER /var/www/ecom
```

---

## Step 2: Start Production Infrastructure (Docker on `127.0.0.1` only)

Copy `infra/docker-compose.infra.yaml`, `infra/postgres/init.sql`, and `infra/.env.infra.example` to `/var/www/ecom/infra/`:
```bash
cd /var/www/ecom/infra
cp .env.infra.example .env
# Edit .env with strong random passwords!
docker compose -f docker-compose.infra.yaml up -d
```

---

## Step 3: Place Production `.env` Files in `/var/www/ecom/env/`

Store each app's secrets **outside** release folders so redeploys never overwrite them:
- `/var/www/ecom/env/auth.env`
- `/var/www/ecom/env/user.env`
- `/var/www/ecom/env/product.env`
- `/var/www/ecom/env/inventory.env`
- `/var/www/ecom/env/cart.env`
- `/var/www/ecom/env/order.env`
- `/var/www/ecom/env/email.env`
- `/var/www/ecom/env/api-gateway.env`
- `/var/www/ecom/env/client.env.local`

Key production values to double-check:
- `INTERNAL_GATEWAY_SECRET` — same 64-char random string in `api-gateway.env` and all 7 service `.env` files (`openssl rand -hex 32`).
- `REDIS_URL=redis://:<REDIS_PASSWORD>@127.0.0.1:6380` in `auth.env`, `cart.env`, and `email.env`.
- `QUEUE_URL=amqp://<RABBITMQ_USER>:<RABBITMQ_PASS>@127.0.0.1:5672` in `auth.env`, `cart.env`, `order.env`, and `email.env`.
- `DATABASE_URL=postgresql://postgres:<POSTGRES_PASSWORD>@127.0.0.1:5433/<db_name>?schema=public` in the 6 Postgres services (`auth`, `user`, `product`, `inventory`, `order`, `email`).
- `MINIO_ENDPOINT=http://127.0.0.1:9100` and `MINIO_PUBLIC_URL=https://cdn.yourdomain.com` in `product.env`.
- `CORS_ORIGIN=https://yourdomain.com` and `GATEWAY_ORIGIN=https://api.yourdomain.com` in `api-gateway.env`.
- `NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api`, `GATEWAY_API_URL=http://127.0.0.1:8081/api`, and `AUTH_SECRET=<random>` in `client.env.local`.

---

## Step 4: Configure Nginx & SSL

```bash
sudo cp infra/nginx/ecom.conf /etc/nginx/sites-available/ecom.conf
# Edit yourdomain.com inside /etc/nginx/sites-available/ecom.conf
sudo ln -sf /etc/nginx/sites-available/ecom.conf /etc/nginx/sites-enabled/ecom.conf
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d yourdomain.com -d api.yourdomain.com -d cdn.yourdomain.com
```

---

## Step 5: Add GitHub Repository Secrets & Deploy!

In GitHub → **Settings → Secrets and variables → Actions**, add:
- `VPS_HOST` — your VPS IP or hostname
- `VPS_USER` — SSH username (e.g. `ubuntu` or `deploy`)
- `VPS_SSH_KEY` — private SSH key authorized on the VPS
- `NEXT_PUBLIC_API_URL` — `https://api.yourdomain.com/api`
- *(Optional)* `VPS_PORT` (default `22`), `VPS_APP_ROOT` (default `/var/www/ecom`)

Then go to **Actions → Build & Deploy Artifacts to VPS → Run workflow → target: `all`** for your first full deploy. After that, every push to `main` automatically builds and deploys **only the changed services**!
