# API Outline (`/api/v1`)

Interactive docs (Swagger UI): [http://localhost:4000/api/docs](http://localhost:4000/api/docs)  
OpenAPI JSON: [http://localhost:4000/api/docs-json](http://localhost:4000/api/docs-json)

Auth: most endpoints require `Authorization: Bearer <jwt>`.
Public: `/health`, `/auth/register`, `/auth/login`, `/billing/webhooks/stripe`.

## Auth
- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`

## Accounts
- `GET /accounts`
- `GET /accounts/:id`

## Products / Prices
- CRUD `/products`
- CRUD `/prices`

## Customers / Subscriptions
- CRUD `/customers`
- `POST /subscriptions`
- `GET /subscriptions`
- `POST /subscriptions/:id/change-plan`
- `POST /subscriptions/:id/cancel`

## Invoices / Payments / Billing
- `GET /invoices`
- `POST /invoices/:id/mark-paid`
- `GET /payments`
- `POST /billing/checkout`
- `POST /billing/webhooks/stripe`

## Coupons / Tax / Usage
- CRUD-ish `/coupons`
- CRUD-ish `/tax-rates`
- `POST /usage/events`
- `GET /usage/events`

## Dunning / Analytics
- `GET /dunning`
- `POST /dunning/invoices/:invoiceId/enqueue`
- `POST /dunning/process?force=true`
- `GET /analytics/overview`
