# E-Commerce Microservices

Full-stack e-commerce microservices platform with a Next.js App Router storefront & admin dashboard, an Express API Gateway, and seven standalone backend microservices backed by PostgreSQL, Redis, RabbitMQ, MinIO (S3-compatible), and SMTP/MailHog.

## Architecture & Repository Structure

```txt
e-commerce-microservice/
├── client/               # Next.js App Router storefront + admin dashboard (port 3000)
├── api-gateway/          # Express API Gateway: routing, auth, rate limiting, request IDs (port 8081)
├── services/             # Standalone microservices (each independently buildable & deployable)
│   ├── product/          # Product catalog & MinIO/S3 image uploads (port 4001)
│   ├── inventory/        # Stock management & audit history (port 4002)
│   ├── auth/             # Registration, login, JWT, refresh tokens, password/email flows (port 4003)
│   ├── user/             # User profiles & admin user management (port 4004)
│   ├── email/            # Async email worker & delivery log via RabbitMQ + SMTP (port 4005)
│   ├── cart/             # Redis-backed shopping cart & inventory reservation (port 4006)
│   └── order/            # Checkout, order lifecycle & cancellation (port 4007)
└── docker-compose.yaml   # Local infrastructure: Postgres 16, Redis Stack, RabbitMQ, MailHog, MinIO
```

Every directory under `client/`, `api-gateway/`, and `services/*` is **100% self-contained** with its own `package.json`, `Dockerfile`, `.env.example`, Prisma schema/migrations (where applicable), and Vitest test suite.

## Local Infrastructure

Start PostgreSQL, Redis, RabbitMQ, MailHog, and MinIO:

```bash
docker compose up -d
```

Local developer UIs:
- **Storefront & Admin:** `http://localhost:3000`
- **API Gateway:** `http://localhost:8081/api`
- **RabbitMQ Management:** `http://localhost:15672` (`guest` / `guest`)
- **MailHog:** `http://localhost:8026`
- **RedisInsight:** `http://localhost:8011`
- **MinIO Console:** `http://localhost:9101` (`minioadmin` / `minioadmin`)

## Running Services Locally

Copy `.env.example` to `.env` inside each service (and `.env.local` in `client/`), ensure `INTERNAL_GATEWAY_SECRET` matches across `api-gateway` and all 7 services, then run migrations and start each app:

```bash
# Example for any Prisma-backed service (auth, user, product, inventory, order, email)
cd services/auth
npm install
npm run migrate:dev
npm run dev

# API Gateway
cd api-gateway
npm install
npm run dev

# Next.js Client
cd client
npm install
npm run dev
```

## Individual Service Deployment

Each app includes a production multi-stage `Dockerfile` and can be deployed independently on Railway, Render, Cloud Run, AWS ECS, or Kubernetes:

- Set `NODE_ENV=production` and provide strong secrets (`INTERNAL_GATEWAY_SECRET`, `JWT_SECRET`, `AUTH_SECRET`).
- Keep `services/*` on a **private network/VPC**; expose only `client` and `api-gateway` publicly.
- Run `npx prisma migrate deploy` as a release step for the 6 PostgreSQL-backed services (`auth`, `user`, `product`, `inventory`, `order`, `email`).
- Use `REDIS_URL` (with auth/TLS) for managed Redis in `auth`, `cart`, and `email`, and set `SMTP_USER`, `SMTP_PASS`, and `SMTP_SECURE=true` in `email`.
