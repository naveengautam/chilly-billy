# Product Scope (MVP)

## Target
General B2B SaaS companies that need recurring billing.

## In Scope (MVP)
- Multi-tenant accounts
- Product catalog and prices
- Subscription lifecycle
- Invoicing
- One payment gateway (Stripe)
- Basic dunning
- Customer portal
- REST API + webhooks

Shown in the admin **Main Menu**:
Dashboard, Products, Customers, Subscriptions, Invoices, Payments, Dunning, Portal, Team.

## Out of Scope (Later) / Advanced
- Revenue recognition
- Multi-entity accounting
- Advanced forecasting
- Multiple payment gateways
- SSO/SAML

Supporting extras built early are grouped under admin **Advanced**:
Quotes, Coupons, Tax, Usage, Accounting exports, Revenue recognition.

## Build Order
1. Database + catalog (products/prices) — current
2. Customers + subscriptions
3. Stripe payments + webhooks
4. Invoices + customer portal UI
5. Dunning + basic analytics
