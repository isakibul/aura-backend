# NextGear Backend

Modular monolith REST API for NextGear (storefront + admin dashboard), built with Express 5, TypeScript, Prisma (PostgreSQL), Redis, MinIO/S3, and Nodemailer.

## Architecture & Repository Structure

```txt
next-gear-backend/
├── prisma/
│   └── schema.prisma       # Single unified PostgreSQL schema
├── src/
│   ├── index.ts            # Server entry point, admin seeding, cart expiry listener, graceful shutdown
│   ├── app.ts              # Express app, security middleware, rate limiting, /api routes
│   ├── config/             # Environment parsing & production secret validation
│   ├── lib/                # Shared Prisma, Redis, JWT, auth helpers, mailer, MinIO/S3 storage, logger
│   ├── middlewares/        # Auth JWT verification, request context, rate limiters, error handler
│   └── modules/
│       ├── auth/           # Registration, login, JWT, refresh tokens, verification, password flows
│       ├── user/           # User profiles & admin user profile management
│       ├── email/          # Email delivery & audit log (in-process async with Redis idempotency)
│       ├── product/        # Product catalog & MinIO/S3 image uploads
│       ├── inventory/      # Stock management & audit history
│       ├── cart/           # Redis-backed cart sessions, TTL expiry & inventory reservation
│       └── order/          # Checkout, order lifecycle & cancellation
└── docker-compose.yaml     # Local infrastructure: Postgres 16, Redis Stack, MailHog, MinIO
```

## Local Infrastructure

Start PostgreSQL, Redis, MailHog, and MinIO:

```bash
docker compose up -d
```

Local UIs:
- **API Server:** `http://localhost:8081/api` (health: `http://localhost:8081/health`)
- **MailHog:** `http://localhost:8026`
- **RedisInsight:** `http://localhost:8011`
- **MinIO Console:** `http://localhost:9101` (`minioadmin` / `minioadmin`)

## Running Locally

```bash
cp .env.example .env
npm install
npm run generate
npm run migrate:dev
npm run dev
```

## Scripts

- `npm run dev` — Start development server with hot reload on port `8081`
- `npm run build` — Generate Prisma client and compile TypeScript to `dist/`
- `npm run start` — Run compiled production server
- `npm run migrate:dev` / `npm run migrate:prod` — Run Prisma migrations
- `npm run seed` — Seed 12 sample products and initial inventory (idempotent; safe to re-run)
