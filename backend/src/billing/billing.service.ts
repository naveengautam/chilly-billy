import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentsService } from '../payments/payments.service';
import { DunningService } from '../dunning/dunning.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';

@Injectable()
export class BillingService {
  private readonly stripe: Stripe | null;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly paymentsService: PaymentsService,
    private readonly dunningService: DunningService,
  ) {
    const key = this.config.get<string>('STRIPE_SECRET_KEY') ?? '';
    this.stripe = this.isLiveStripeKey(key) ? new Stripe(key) : null;
  }

  isMockMode() {
    return this.stripe === null;
  }

  async createCheckoutSession(dto: CreateCheckoutDto) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: dto.invoiceId },
      include: {
        customer: true,
        lineItems: true,
        subscription: true,
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${dto.invoiceId} not found`);
    }

    const payment = await this.paymentsService.createPendingForInvoice(
      invoice.id,
    );

    const successUrl =
      dto.successUrl ??
      `${this.config.get('FRONTEND_ORIGIN') ?? 'http://localhost:3000'}/portal?checkout=success&invoiceId=${invoice.id}`;
    const cancelUrl =
      dto.cancelUrl ??
      `${this.config.get('FRONTEND_ORIGIN') ?? 'http://localhost:3000'}/portal?checkout=cancel&invoiceId=${invoice.id}`;

    if (!this.stripe) {
      // Local/dev mock checkout: immediately succeed payment
      const succeeded = await this.paymentsService.markSucceeded(
        payment.id,
        `mock_pay_${payment.id}`,
      );

      return {
        mode: 'mock',
        checkoutUrl: successUrl,
        payment: succeeded,
        message:
          'Stripe key not configured. Mock checkout marked invoice as paid.',
      };
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: invoice.customer.email,
      line_items: invoice.lineItems.map((item) => ({
        quantity: item.quantity,
        price_data: {
          currency: invoice.currency,
          unit_amount: Math.round(item.amountCents / item.quantity),
          product_data: {
            name: item.description,
          },
        },
      })),
      metadata: {
        invoiceId: invoice.id,
        paymentId: payment.id,
        accountId: invoice.accountId,
        customerId: invoice.customerId,
      },
    });

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { providerPaymentId: session.id },
    });

    return {
      mode: 'stripe',
      checkoutUrl: session.url,
      sessionId: session.id,
      paymentId: payment.id,
    };
  }

  async handleStripeWebhook(rawBody: Buffer, signature: string | undefined) {
    const webhookSecret = this.config.get<string>('STRIPE_WEBHOOK_SECRET');

    if (!this.stripe || !webhookSecret || webhookSecret === 'whsec_xxx') {
      return { received: true, mode: 'mock', ignored: true };
    }

    if (!signature) {
      throw new NotFoundException('Missing Stripe signature');
    }

    const event = this.stripe.webhooks.constructEvent(
      rawBody,
      signature,
      webhookSecret,
    );

    const existing = await this.prisma.webhookEvent.findUnique({
      where: {
        provider_eventId: {
          provider: 'stripe',
          eventId: event.id,
        },
      },
    });

    if (existing?.processedAt) {
      return { received: true, duplicate: true };
    }

    await this.prisma.webhookEvent.upsert({
      where: {
        provider_eventId: {
          provider: 'stripe',
          eventId: event.id,
        },
      },
      update: {},
      create: {
        provider: 'stripe',
        eventId: event.id,
        eventType: event.type,
        payload: event as object,
      },
    });

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const paymentId = session.metadata?.paymentId;
      if (paymentId) {
        await this.paymentsService.markSucceeded(paymentId, session.id);
      }
    }

    if (event.type === 'invoice.payment_failed') {
      const stripeInvoice = event.data.object as Stripe.Invoice;
      const invoiceId = stripeInvoice.metadata?.invoiceId;
      if (invoiceId) {
        const invoice = await this.prisma.invoice.findUnique({
          where: { id: invoiceId },
        });
        if (invoice?.subscriptionId) {
          await this.dunningService.enqueueForInvoice(invoice.id);
        }
      }
    }

    await this.prisma.webhookEvent.update({
      where: {
        provider_eventId: {
          provider: 'stripe',
          eventId: event.id,
        },
      },
      data: { processedAt: new Date() },
    });

    return { received: true, eventType: event.type };
  }

  private isLiveStripeKey(key: string) {
    return Boolean(key) && key.startsWith('sk_') && !key.includes('xxx');
  }
}
