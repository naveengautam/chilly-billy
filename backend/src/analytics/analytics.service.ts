import { Injectable } from '@nestjs/common';
import { InvoiceStatus, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(accountId?: string) {
    const whereAccount = accountId ? { accountId } : {};

    const [customers, activeSubscriptions, openInvoices, paidInvoices, pastDue] =
      await Promise.all([
        this.prisma.customer.count({ where: whereAccount }),
        this.prisma.subscription.count({
          where: { ...whereAccount, status: SubscriptionStatus.ACTIVE },
        }),
        this.prisma.invoice.findMany({
          where: { ...whereAccount, status: InvoiceStatus.OPEN },
          select: { totalCents: true },
        }),
        this.prisma.invoice.findMany({
          where: { ...whereAccount, status: InvoiceStatus.PAID },
          select: { totalCents: true },
        }),
        this.prisma.subscription.count({
          where: { ...whereAccount, status: SubscriptionStatus.PAST_DUE },
        }),
      ]);

    const mrrCents = await this.estimateMrrCents(accountId);

    return {
      customers,
      activeSubscriptions,
      pastDueSubscriptions: pastDue,
      openInvoiceCount: openInvoices.length,
      openInvoiceCents: openInvoices.reduce((sum, i) => sum + i.totalCents, 0),
      paidInvoiceCount: paidInvoices.length,
      paidInvoiceCents: paidInvoices.reduce((sum, i) => sum + i.totalCents, 0),
      mrrCents,
    };
  }

  private async estimateMrrCents(accountId?: string) {
    const subscriptions = await this.prisma.subscription.findMany({
      where: {
        accountId,
        status: {
          in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING],
        },
      },
      include: { price: true },
    });

    return subscriptions.reduce((sum, sub) => {
      const amount = sub.price.unitAmountCents * sub.quantity;
      switch (sub.price.billingInterval) {
        case 'YEAR':
          return sum + Math.round(amount / 12);
        case 'WEEK':
          return sum + Math.round((amount * 52) / 12);
        case 'DAY':
          return sum + Math.round((amount * 30) / sub.price.intervalCount);
        case 'MONTH':
        default:
          return sum + Math.round(amount / sub.price.intervalCount);
      }
    }, 0);
  }
}
