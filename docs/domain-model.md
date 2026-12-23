# Domain Model

## Core Entities
- `Account`: tenant/company using Chilly-Billy
- `Customer`: end customer billed by an account
- `Product`: sellable offering
- `Price`: amount + interval + pricing model for a product
- `Subscription`: customer linked to a price over time
- `Invoice` / `InvoiceLineItem`: billed amounts and line details

## Relationships
- Account 1..* Product
- Product 1..* Price
- Account 1..* Customer
- Customer 1..* Subscription
- Subscription *..1 Price
- Customer 1..* Invoice

## Pricing Models Supported in Schema
- FLAT_RATE
- PER_SEAT
- TIERED
- VOLUME
- GRADUATED
- USAGE_BASED
- HYBRID

MVP APIs currently implement FLAT_RATE flows first.
