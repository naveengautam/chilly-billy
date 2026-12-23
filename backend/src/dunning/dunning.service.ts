import { Injectable, NotFoundException } from '@nestjs/common';
import { DunningStatus, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DunningService {
  constructor(private readonly prisma: PrismaService) {}

  async enqueueForInvoice(invoiceId: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
    });

    if (!invoice || !invoice.subscriptionId) {
      throw new NotFoundException(
        `Invoice ${invoiceId} not found or has no subscription`,
      );
    }

    const existing = await this.prisma.dunningJob.findFirst({
      where: {
        invoiceId,
        status: { in: [DunningStatus.PENDING, DunningStatus.RETRYING] },
      },
    });

    if (existing) {
      return existing;
    }

    if (invoice.subscriptionId) {
      await this.prisma.subscription.update({
        where: { id: invoice.subscriptionId },
        data: { status: 'PAST_DUE' },
      });
    }

    return this.prisma.dunningJob.create({
      data: {
        accountId: invoice.accountId,
        customerId: invoice.customerId,
        subscriptionId: invoice.subscriptionId,
        invoiceId: invoice.id,
        status: DunningStatus.PENDING,
        attemptCount: 0,
        // First attempt is eligible immediately; later attempts use backoff.
        nextRetryAt: new Date(),
      },
    });
  }

  findAll(accountId?: string) {
    return this.prisma.dunningJob.findMany({
      where: accountId ? { accountId } : undefined,
      include: {
        customer: true,
        invoice: true,
        subscription: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async processDueRetries(force = false) {
    const dueJobs = await this.prisma.dunningJob.findMany({
      where: {
        status: { in: [DunningStatus.PENDING, DunningStatus.RETRYING] },
        ...(force
          ? {}
          : {
              OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: new Date() } }],
            }),
      },
      include: { invoice: true },
      take: 50,
    });

    const results: Array<{
      jobId: string;
      status: DunningStatus;
      paymentId: string;
    }> = [];

    for (const job of dueJobs) {
      const attemptCount = job.attemptCount + 1;
      const maxAttempts = 3;

      // Simulated retry: create a new pending payment and mark as recovered in mock mode
      const payment = await this.prisma.payment.create({
        data: {
          accountId: job.accountId,
          customerId: job.customerId,
          invoiceId: job.invoiceId,
          amountCents: job.invoice.totalCents,
          currency: job.invoice.currency,
          status: PaymentStatus.PENDING,
          provider: 'stripe',
        },
      });

      const recovered = attemptCount >= 2;

      if (recovered) {
        await this.prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.SUCCEEDED,
            providerPaymentId: `dunning_retry_${payment.id}`,
          },
        });

        await this.prisma.invoice.update({
          where: { id: job.invoiceId },
          data: { status: 'PAID', paidAt: new Date() },
        });

        await this.prisma.subscription.update({
          where: { id: job.subscriptionId },
          data: { status: 'ACTIVE' },
        });

        const updated = await this.prisma.dunningJob.update({
          where: { id: job.id },
          data: {
            status: DunningStatus.RECOVERED,
            attemptCount,
            lastError: null,
            nextRetryAt: null,
          },
        });

        results.push({ jobId: job.id, status: updated.status, paymentId: payment.id });
        continue;
      }

      if (attemptCount >= maxAttempts) {
        const updated = await this.prisma.dunningJob.update({
          where: { id: job.id },
          data: {
            status: DunningStatus.FAILED,
            attemptCount,
            lastError: 'Max dunning attempts reached',
            nextRetryAt: null,
          },
        });

        await this.prisma.invoice.update({
          where: { id: job.invoiceId },
          data: { status: 'UNCOLLECTIBLE' },
        });

        results.push({ jobId: job.id, status: updated.status, paymentId: payment.id });
        continue;
      }

      const updated = await this.prisma.dunningJob.update({
        where: { id: job.id },
        data: {
          status: DunningStatus.RETRYING,
          attemptCount,
          lastError: 'Payment retry scheduled',
          // Short backoff for MVP/mock mode; replace with longer windows in production.
          nextRetryAt: new Date(Date.now() + attemptCount * 2 * 1000),
        },
      });

      await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
          failureReason: 'Simulated failed retry',
        },
      });

      results.push({ jobId: job.id, status: updated.status, paymentId: payment.id });
    }

    return {
      processed: results.length,
      results,
    };
  }
}
