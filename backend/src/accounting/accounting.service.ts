import { Injectable, NotFoundException } from '@nestjs/common';
import { AccountingProvider } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AccountingService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(accountId: string) {
    return this.prisma.accountingExport.findMany({
      where: { accountId },
      include: { invoice: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async exportInvoice(
    accountId: string,
    invoiceId: string,
    provider: AccountingProvider = AccountingProvider.GENERIC,
  ) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, accountId },
      include: {
        customer: true,
        lineItems: true,
        taxRate: true,
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${invoiceId} not found`);
    }

    const payload = {
      provider,
      exportedAt: new Date().toISOString(),
      invoice: {
        id: invoice.id,
        number: invoice.number,
        status: invoice.status,
        currency: invoice.currency,
        subtotalCents: invoice.subtotalCents,
        discountCents: invoice.discountCents,
        taxCents: invoice.taxCents,
        totalCents: invoice.totalCents,
        customer: {
          id: invoice.customer.id,
          email: invoice.customer.email,
          name: invoice.customer.name,
        },
        lineItems: invoice.lineItems,
        taxRate: invoice.taxRate,
      },
    };

    return this.prisma.accountingExport.create({
      data: {
        accountId,
        invoiceId: invoice.id,
        provider,
        status: 'EXPORTED',
        payload,
        exportedAt: new Date(),
      },
    });
  }
}
