import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaymentStatus } from '@prisma/client';
import { InvoicesService } from '../invoices/invoices.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly invoicesService: InvoicesService,
  ) {}

  findAll(accountId?: string) {
    return this.prisma.payment.findMany({
      where: accountId ? { accountId } : undefined,
      include: { invoice: true, customer: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: { invoice: true, customer: true },
    });

    if (!payment) {
      throw new NotFoundException(`Payment ${id} not found`);
    }

    return payment;
  }

  async createPendingForInvoice(invoiceId: string) {
    const invoice = await this.invoicesService.findOne(invoiceId);

    if (invoice.status !== 'OPEN') {
      throw new BadRequestException(
        `Invoice ${invoiceId} must be OPEN before checkout`,
      );
    }

    return this.prisma.payment.create({
      data: {
        accountId: invoice.accountId,
        customerId: invoice.customerId,
        invoiceId: invoice.id,
        amountCents: invoice.totalCents,
        currency: invoice.currency,
        status: PaymentStatus.PENDING,
        provider: 'stripe',
      },
    });
  }

  async markSucceeded(
    paymentId: string,
    providerPaymentId?: string,
  ) {
    const payment = await this.findOne(paymentId);

    const updated = await this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: PaymentStatus.SUCCEEDED,
        providerPaymentId,
        failureReason: null,
      },
    });

    await this.invoicesService.markPaid(payment.invoiceId, new Date(), {
      recordPayment: false,
      provider: payment.provider || 'stripe',
      reference: providerPaymentId,
    });

    if (payment.invoice.subscriptionId) {
      await this.prisma.subscription.update({
        where: { id: payment.invoice.subscriptionId },
        data: { status: 'ACTIVE' },
      });
    }

    await this.prisma.dunningJob.updateMany({
      where: {
        invoiceId: payment.invoiceId,
        status: { in: ['PENDING', 'RETRYING'] },
      },
      data: { status: 'RECOVERED' },
    });

    return updated;
  }

  async markFailed(paymentId: string, failureReason: string) {
    const payment = await this.findOne(paymentId);

    const updated = await this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: PaymentStatus.FAILED,
        failureReason,
      },
    });

    if (payment.invoice.subscriptionId) {
      await this.prisma.subscription.update({
        where: { id: payment.invoice.subscriptionId },
        data: { status: 'PAST_DUE' },
      });
    }

    return updated;
  }
}
