# Chilly-Billy

Billing SaaS MVP for B2B subscriptions, invoices, payments, dunning, and analytics.

Apps are fully separate and independently deployable:

- `frontend` — Next.js admin + customer portal
- `backend` — NestJS billing API
- `database` — PostgreSQL

## Quick Start (Docker Desktop)

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:4000/api/v1 |
| Swagger docs | http://localhost:4000/api/docs |
| OpenAPI JSON | http://localhost:4000/api/docs-json |
| Health | http://localhost:4000/api/v1/health |
| Postgres | `localhost:5432` / db `chilly_billy` |

Seed demo catalog (once):

```bash
cd backend
npm run prisma:seed
```

## What Is Implemented

- Multi-tenant accounts with JWT auth (register/login)
- Frontend login wall on every page except `/login` (dashboard included)
- Team RBAC (OWNER/ADMIN/MEMBER invite + role checks)
- Product catalog + prices
- Customers
- Subscriptions (create/cancel/change-plan with proration)
- Quotes/contracts with send + accept/convert
- Coupons (percent/fixed) applied on invoices
- Tax rates + invoice tax calculation
- Usage event ingestion + aggregation for usage/hybrid billing
- Invoice generation on subscription
- Checkout via Stripe (or mock mode without real keys)
- Payments + webhook receiver scaffold
- Accounting export payloads (QuickBooks/Xero/NetSuite/Generic)
- Revenue recognition schedules + deferred revenue report
- Email notification logging (Resend when configured)
- Dunning enqueue/process (+ `/dunning` UI)
- Payments wallet history (+ `/payments` UI)
- Header inbox: notifications, messages, cards/payments panels
- Analytics overview (customers, MRR, invoices)
- Admin UI with Main Menu (MVP) vs Advanced feature groups
- Customer portal

### Demo login
- Email: `demo@chillybilly.local`
- Password: `password123`

Unauthenticated visits to `/` (or any app page) redirect to `/login`.

## Core Billing Flow

1. Create customer
2. Create subscription from a price
3. System creates an open invoice
4. Call checkout (`/billing/checkout`)
5. Invoice becomes paid (mock or Stripe)
6. If payment fails, enqueue dunning and process retries

## Environment

### Backend (`backend/.env.example`)
- `PORT`
- `DATABASE_URL`
- `FRONTEND_ORIGIN`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`

### Frontend (`frontend/.env.example`)
- `NEXT_PUBLIC_API_BASE_URL` (browser)
- `INTERNAL_API_BASE_URL` (server-side / Docker network)

## Production

See [docs/production-deploy.md](docs/production-deploy.md).

Recommended:
1. Managed Postgres
2. Deploy backend independently
3. Deploy frontend independently
4. Set real Stripe keys + webhook endpoint
5. Point frontend API URL to backend domain

## Useful Commands

```bash
# rebuild stack
docker compose up --build -d

# backend migrations
cd backend
npm run prisma:migrate
npm run prisma:seed

# local backend/frontend without Docker app containers
cd backend && npm run start:dev
cd frontend && npm run dev
```
