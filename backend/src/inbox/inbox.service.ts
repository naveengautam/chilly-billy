import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InboxService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(accountId: string) {
    const [
      openInvoices,
      pastDueSubscriptions,
      dunningJobs,
      failedPayments,
      recentPayments,
      messages,
    ] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { accountId, status: 'OPEN' },
        include: { customer: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.prisma.subscription.findMany({
        where: { accountId, status: 'PAST_DUE' },
        include: {
          customer: true,
          price: { include: { product: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 20,
      }),
      this.prisma.dunningJob.findMany({
        where: {
          accountId,
          status: { in: ['PENDING', 'RETRYING', 'FAILED'] },
        },
        include: { customer: true, invoice: true },
        orderBy: { updatedAt: 'desc' },
        take: 20,
      }),
      this.prisma.payment.findMany({
        where: { accountId, status: 'FAILED' },
        include: { customer: true, invoice: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.prisma.payment.findMany({
        where: { accountId },
        include: { customer: true, invoice: true },
        orderBy: { createdAt: 'desc' },
        take: 12,
      }),
      this.prisma.emailLog.findMany({
        where: { accountId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const now = Date.now();
    const notifications = [
      ...pastDueSubscriptions.map((subscription) => ({
        id: `sub-past-due-${subscription.id}`,
        type: 'subscription_past_due' as const,
        title: 'Subscription past due',
        body: `${subscription.customer?.name || subscription.customer?.email || 'Customer'} · ${subscription.price?.product?.name || 'Plan'}`,
        href: '/subscriptions',
        createdAt: subscription.updatedAt,
        tone: 'warn' as const,
      })),
      ...dunningJobs.map((job) => ({
        id: `dunning-${job.id}`,
        type: 'dunning' as const,
        title: `Dunning ${job.status.toLowerCase()}`,
        body: `${job.customer?.name || job.customer?.email || 'Customer'} · Invoice ${job.invoice?.number || job.invoiceId}`,
        href: '/dunning',
        createdAt: job.updatedAt,
        tone: job.status === 'FAILED' ? ('danger' as const) : ('warn' as const),
      })),
      ...failedPayments.map((payment) => ({
        id: `pay-failed-${payment.id}`,
        type: 'payment_failed' as const,
        title: 'Payment failed',
        body: `${payment.customer?.name || payment.customer?.email || 'Customer'} · ${payment.failureReason || 'Card declined'}`,
        href: '/payments',
        createdAt: payment.createdAt,
        tone: 'danger' as const,
      })),
      ...openInvoices
        .filter((invoice) => invoice.dueDate && invoice.dueDate.getTime() < now)
        .map((invoice) => ({
          id: `inv-overdue-${invoice.id}`,
          type: 'invoice_overdue' as const,
          title: 'Invoice overdue',
          body: `${invoice.customer?.name || invoice.customer?.email || 'Customer'} · ${invoice.number}`,
          href: `/invoices/${invoice.id}`,
          createdAt: invoice.dueDate ?? invoice.createdAt,
          tone: 'warn' as const,
        })),
      ...openInvoices
        .filter((invoice) => !invoice.dueDate || invoice.dueDate.getTime() >= now)
        .slice(0, 8)
        .map((invoice) => ({
          id: `inv-open-${invoice.id}`,
          type: 'invoice_open' as const,
          title: 'Open invoice awaiting payment',
          body: `${invoice.customer?.name || invoice.customer?.email || 'Customer'} · ${invoice.number}`,
          href: `/invoices/${invoice.id}`,
          createdAt: invoice.createdAt,
          tone: 'info' as const,
        })),
    ]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 25);

    const messageItems = messages.map((message) => ({
      id: message.id,
      type: 'email' as const,
      title: message.subject,
      body: `${message.toEmail} · ${message.template} · ${message.status}`,
      href: '/messages',
      createdAt: message.createdAt,
      status: message.status,
      template: message.template,
      toEmail: message.toEmail,
    }));

    const succeededCents = recentPayments
      .filter((payment) => payment.status === 'SUCCEEDED')
      .reduce((sum, payment) => sum + payment.amountCents, 0);
    const pendingCents = recentPayments
      .filter((payment) => payment.status === 'PENDING')
      .reduce((sum, payment) => sum + payment.amountCents, 0);
    const failedCount = recentPayments.filter(
      (payment) => payment.status === 'FAILED',
    ).length;

    return {
      notifications,
      messages: messageItems,
      wallet: {
        recentPayments,
        succeededCents,
        pendingCents,
        failedCount,
        currency: recentPayments[0]?.currency ?? 'usd',
      },
      counts: {
        notifications: notifications.length,
        messages: messageItems.length,
        wallet: recentPayments.length,
      },
    };
  }

  messages(accountId: string) {
    return this.prisma.emailLog.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
