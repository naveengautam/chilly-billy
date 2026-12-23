# Production Deployment Guide

## Architecture
- `frontend`: Next.js app (separate deploy)
- `backend`: NestJS API (separate deploy)
- `database`: managed PostgreSQL recommended in production

## Required Environment Variables

### Backend
- `PORT=4000`
- `DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB`
- `FRONTEND_ORIGIN=https://your-frontend-domain`
- `STRIPE_SECRET_KEY=sk_live_...`
- `STRIPE_WEBHOOK_SECRET=whsec_...`

### Frontend
- `NEXT_PUBLIC_API_BASE_URL=https://your-api-domain/api/v1`
- `INTERNAL_API_BASE_URL=https://your-api-domain/api/v1` (or private service URL)

## Deploy Steps
1. Provision PostgreSQL.
2. Deploy backend image/service with env vars.
3. Run `npx prisma migrate deploy` (already part of container start command).
4. Seed first account if needed: `npm run prisma:seed`.
5. Deploy frontend with API URL env vars.
6. Configure Stripe webhook endpoint:
   - `POST https://your-api-domain/api/v1/billing/webhooks/stripe`
7. Verify:
   - `/api/v1/health`
   - create customer → subscription → invoice → checkout

## Local Docker (pre-production)
```bash
docker compose up --build
cd backend
npm run prisma:seed
```

## Notes
- Without a real Stripe secret key, checkout runs in mock mode and marks invoices paid.
- Keep frontend and backend independently deployable; do not add shared runtime packages.
