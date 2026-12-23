import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Chilly Billy Billing API')
    .setDescription(
      [
        'REST API for B2B subscriptions, customers, invoices, payments, and dunning.',
        '',
        '## Authentication',
        '1. `POST /api/v1/auth/login` or `POST /api/v1/auth/register`',
        '2. Copy `accessToken` from the response',
        '3. Click **Authorize** and paste: `Bearer <accessToken>`',
        '',
        '## Third-party ingest pattern',
        '- Customers: `POST /api/v1/customers` (store your ID in `externalRef`)',
        '- Invoices: `POST /api/v1/invoices` then optionally `POST /api/v1/invoices/:id/issue`',
        '- Payments: `POST /api/v1/invoices/:id/mark-paid` with `provider` + `reference`',
        '- Stripe events: public webhook `POST /api/v1/billing/webhooks/stripe`',
        '',
        '## Base URL',
        '`http://localhost:4000/api/v1`',
      ].join('\n'),
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT from /auth/login or /auth/register',
      },
      'bearer',
    )
    .addTag('Health', 'Service health checks')
    .addTag('Auth', 'Register, login, and profile')
    .addTag('Accounts', 'Tenant accounts')
    .addTag('Users', 'Team members and invites')
    .addTag('Products', 'Product catalog')
    .addTag('Prices', 'Pricing plans')
    .addTag('Customers', 'Customer directory')
    .addTag('Subscriptions', 'Subscription lifecycle')
    .addTag('Invoices', 'Invoice create, issue, pay, void')
    .addTag('Payments', 'Payment records')
    .addTag('Billing', 'Checkout and Stripe webhooks')
    .addTag('Dunning', 'Failed payment retries')
    .addTag('Inbox', 'Notifications, messages, wallet summary')
    .addTag('Analytics', 'MRR and billing overview')
    .addTag('Coupons', 'Discount codes')
    .addTag('Tax', 'Tax rates')
    .addTag('Usage', 'Usage event ingestion')
    .addTag('Quotes', 'Quotes and conversion')
    .addTag('Accounting', 'Accounting export payloads')
    .addTag('Revenue', 'Revenue recognition')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
    customSiteTitle: 'Chilly Billy API Docs',
  });
}
