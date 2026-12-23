import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Coupon,
  InvoiceStatus,
  PaymentStatus,
  PricingModel,
  Prisma,
  TaxRate,
} from '@prisma/client';
import { CouponsService } from '../coupons/coupons.service';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { RevenueService } from '../revenue/revenue.service';
import { TaxService } from '../tax/tax.service';
import { UsageService } from '../usage/usage.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { MarkPaidDto } from './dto/mark-paid.dto';

@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly couponsService: CouponsService,
    private readonly taxService: TaxService,
    private readonly usageService: UsageService,
    private readonly mailService: MailService,
    private readonly revenueService: RevenueService,
  ) {}

  async createManual(dto: CreateInvoiceDto) {
    if (!dto.lineItems?.length) {
      throw new BadRequestException('At least one line item is required');
    }

    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });
    if (!customer || customer.accountId !== dto.accountId) {
      throw new BadRequestException('Invalid customer for account');
    }

    if (dto.subscriptionId) {
      const subscription = await this.prisma.subscription.findUnique({
        where: { id: dto.subscriptionId },
      });
      if (
        !subscription ||
        subscription.accountId !== dto.accountId ||
        subscription.customerId !== dto.customerId
      ) {
        throw new BadRequestException('Invalid subscription for invoice');
      }
    }

    const lineItems = dto.lineItems.map((item) => ({
      description: item.description.trim(),
      quantity: item.quantity,
      amountCents: item.quantity * item.unitAmountCents,
    }));

    const subtotalCents = lineItems.reduce(
      (sum, item) => sum + item.amountCents,
      0,
    );
    if (subtotalCents < 0) {
      throw new BadRequestException('Subtotal cannot be negative');
    }

    let coupon: Coupon | null = null;
    if (dto.couponCode?.trim()) {
      coupon = await this.couponsService.findValidByCode(
        dto.accountId,
        dto.couponCode.trim(),
      );
    }

    const discountCents = coupon
      ? this.couponsService.calculateDiscount(coupon, subtotalCents)
      : 0;

    const taxableCents = Math.max(subtotalCents - discountCents, 0);

    let taxRate: TaxRate | null = null;
    if (dto.taxRateId) {
      taxRate = await this.taxService.findOne(dto.taxRateId);
      if (taxRate.accountId !== dto.accountId || !taxRate.active) {
        throw new BadRequestException('Invalid tax rate for account');
      }
    } else if (dto.applyDefaultTax !== false) {
      taxRate = await this.taxService.getDefaultForAccount(dto.accountId);
    }

    const taxCents = taxRate
      ? this.taxService.calculateTaxCents(
          taxableCents,
          taxRate.percentage,
          taxRate.inclusive,
        )
      : 0;

    const totalCents = taxRate?.inclusive
      ? taxableCents
      : taxableCents + taxCents;

    const createLines: Prisma.InvoiceLineItemCreateWithoutInvoiceInput[] = [
      ...lineItems,
    ];

    if (discountCents > 0) {
      createLines.push({
        description: `Discount (${coupon?.code ?? 'coupon'})`,
        quantity: 1,
        amountCents: -discountCents,
      });
    }

    const number = await this.nextInvoiceNumber(dto.accountId);
    const issueNow = dto.issueNow === true;
    const status = issueNow ? InvoiceStatus.OPEN : InvoiceStatus.DRAFT;
    const note = dto.notes?.trim();

    const invoice = await this.prisma.invoice.create({
      data: {
        accountId: dto.accountId,
        customerId: dto.customerId,
        subscriptionId: dto.subscriptionId,
        couponId: coupon?.id,
        taxRateId: taxRate?.id,
        number,
        status,
        currency: (dto.currency ?? 'usd').toLowerCase(),
        subtotalCents,
        discountCents,
        taxCents,
        totalCents,
        dueDate: dto.dueDate
          ? new Date(dto.dueDate)
          : issueNow
            ? new Date()
            : null,
        lineItems: { create: createLines },
      },
      include: {
        lineItems: true,
        customer: true,
        coupon: true,
        taxRate: true,
        payments: true,
      },
    });

    if (coupon && issueNow) {
      await this.couponsService.incrementRedemption(coupon.id);
    }

    if (issueNow) {
      await this.mailService.send({
        accountId: dto.accountId,
        toEmail: customer.email,
        subject: `Invoice ${invoice.number} is ready`,
        template: 'invoice_created',
        payload: {
          invoiceId: invoice.id,
          number: invoice.number,
          totalCents: invoice.totalCents,
          manual: true,
          notes: note,
        },
      });
    }

    return invoice;
  }

  async createForSubscription(
    subscriptionId: string,
    options?: { couponCode?: string; reason?: string },
  ) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: {
        price: { include: { product: true } },
        customer: true,
        coupon: true,
      },
    });

    if (!subscription) {
      throw new NotFoundException(`Subscription ${subscriptionId} not found`);
    }

    let usageQuantity = 0;
    if (
      subscription.price.pricingModel === PricingModel.USAGE_BASED ||
      subscription.price.pricingModel === PricingModel.HYBRID
    ) {
      const from = subscription.currentPeriodStart ?? subscription.createdAt;
      const to = subscription.currentPeriodEnd ?? new Date();
      const usage = await this.usageService.aggregateForSubscription(
        subscription.id,
        from,
        to,
      );
      usageQuantity = usage.reduce((sum, row) => sum + row.quantity, 0);
    }

    const billableQuantity =
      subscription.price.pricingModel === PricingModel.USAGE_BASED
        ? Math.max(usageQuantity, 1)
        : subscription.quantity;

    const baseAmount =
      subscription.price.unitAmountCents *
      (subscription.price.pricingModel === PricingModel.USAGE_BASED
        ? usageQuantity
        : billableQuantity);

    const hybridUsageAmount =
      subscription.price.pricingModel === PricingModel.HYBRID
        ? subscription.price.unitAmountCents * usageQuantity
        : 0;

    const subtotalCents = baseAmount + hybridUsageAmount;

    let coupon = subscription.coupon;
    if (options?.couponCode) {
      coupon = await this.couponsService.findValidByCode(
        subscription.accountId,
        options.couponCode,
      );
    }

    const discountCents = coupon
      ? this.couponsService.calculateDiscount(coupon, subtotalCents)
      : 0;

    const taxableCents = Math.max(subtotalCents - discountCents, 0);
    const taxRate = await this.taxService.getDefaultForAccount(
      subscription.accountId,
    );
    const taxCents = taxRate
      ? this.taxService.calculateTaxCents(
          taxableCents,
          taxRate.percentage,
          taxRate.inclusive,
        )
      : 0;

    const totalCents = taxRate?.inclusive
      ? taxableCents
      : taxableCents + taxCents;

    const number = await this.nextInvoiceNumber(subscription.accountId);
    const lineItems: Prisma.InvoiceLineItemCreateWithoutInvoiceInput[] = [
      {
        description: `${subscription.price.product.name} (${subscription.price.nickname ?? subscription.price.billingInterval})${options?.reason ? ` - ${options.reason}` : ''}`,
        quantity:
          subscription.price.pricingModel === PricingModel.USAGE_BASED
            ? Math.max(usageQuantity, 1)
            : subscription.quantity,
        amountCents: baseAmount,
      },
    ];

    if (hybridUsageAmount > 0) {
      lineItems.push({
        description: `Usage (${usageQuantity} units)`,
        quantity: usageQuantity,
        amountCents: hybridUsageAmount,
      });
    }

    if (discountCents > 0) {
      lineItems.push({
        description: `Discount (${coupon?.code ?? 'coupon'})`,
        quantity: 1,
        amountCents: -discountCents,
      });
    }

    const invoice = await this.prisma.invoice.create({
      data: {
        accountId: subscription.accountId,
        customerId: subscription.customerId,
        subscriptionId: subscription.id,
        couponId: coupon?.id,
        taxRateId: taxRate?.id,
        number,
        status: InvoiceStatus.OPEN,
        currency: subscription.price.currency,
        subtotalCents,
        discountCents,
        taxCents,
        totalCents,
        dueDate: new Date(),
        lineItems: { create: lineItems },
      },
      include: {
        lineItems: true,
        customer: true,
        subscription: true,
      },
    });

    if (coupon) {
      await this.couponsService.incrementRedemption(coupon.id);
    }

    await this.mailService.send({
      accountId: subscription.accountId,
      toEmail: subscription.customer.email,
      subject: `Invoice ${invoice.number} is ready`,
      template: 'invoice_created',
      payload: {
        invoiceId: invoice.id,
        number: invoice.number,
        totalCents: invoice.totalCents,
      },
    });

    return invoice;
  }

  findAll(filters: {
    accountId?: string;
    customerId?: string;
    status?: InvoiceStatus;
  }) {
    return this.prisma.invoice.findMany({
      where: {
        accountId: filters.accountId,
        customerId: filters.customerId,
        status: filters.status,
      },
      include: {
        lineItems: true,
        customer: true,
        payments: true,
        coupon: true,
        taxRate: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        lineItems: true,
        customer: true,
        payments: true,
        coupon: true,
        taxRate: true,
        subscription: {
          include: { price: { include: { product: true } } },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${id} not found`);
    }

    return invoice;
  }

  async issue(id: string) {
    const invoice = await this.findOne(id);

    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException('Only draft invoices can be issued');
    }

    const updated = await this.prisma.invoice.update({
      where: { id },
      data: {
        status: InvoiceStatus.OPEN,
        dueDate: invoice.dueDate ?? new Date(),
      },
      include: {
        lineItems: true,
        customer: true,
        coupon: true,
        taxRate: true,
        payments: true,
      },
    });

    if (invoice.couponId) {
      await this.couponsService.incrementRedemption(invoice.couponId);
    }

    await this.mailService.send({
      accountId: invoice.accountId,
      toEmail: invoice.customer.email,
      subject: `Invoice ${invoice.number} is ready`,
      template: 'invoice_created',
      payload: {
        invoiceId: invoice.id,
        number: invoice.number,
        totalCents: invoice.totalCents,
        manual: true,
      },
    });

    return updated;
  }

  async sendReminder(id: string) {
    const invoice = await this.findOne(id);

    if (invoice.status !== InvoiceStatus.OPEN) {
      throw new BadRequestException('Only open invoices can be reminded');
    }

    await this.mailService.send({
      accountId: invoice.accountId,
      toEmail: invoice.customer.email,
      subject: `Reminder: invoice ${invoice.number} is due`,
      template: 'invoice_reminder',
      payload: {
        invoiceId: invoice.id,
        number: invoice.number,
        totalCents: invoice.totalCents,
        dueDate: invoice.dueDate,
      },
    });

    return { ok: true, invoiceId: invoice.id };
  }

  async void(id: string) {
    const invoice = await this.findOne(id);

    if (
      invoice.status !== InvoiceStatus.DRAFT &&
      invoice.status !== InvoiceStatus.OPEN
    ) {
      throw new BadRequestException('Only draft or open invoices can be voided');
    }

    const hasSucceededPayment = invoice.payments.some(
      (payment) => payment.status === PaymentStatus.SUCCEEDED,
    );
    if (hasSucceededPayment) {
      throw new BadRequestException('Cannot void an invoice with a succeeded payment');
    }

    return this.prisma.invoice.update({
      where: { id },
      data: {
        status: InvoiceStatus.VOID,
        paidAt: null,
      },
      include: {
        lineItems: true,
        customer: true,
        payments: true,
        coupon: true,
        taxRate: true,
      },
    });
  }

  async markPaid(
    id: string,
    paidAt = new Date(),
    options?: MarkPaidDto & { recordPayment?: boolean },
  ) {
    const invoice = await this.findOne(id);

    if (invoice.status === InvoiceStatus.PAID) {
      return invoice;
    }

    if (invoice.status === InvoiceStatus.VOID) {
      throw new BadRequestException('Cannot mark a void invoice as paid');
    }

    if (
      invoice.status !== InvoiceStatus.OPEN &&
      invoice.status !== InvoiceStatus.UNCOLLECTIBLE &&
      invoice.status !== InvoiceStatus.DRAFT
    ) {
      throw new BadRequestException(
        'Invoice cannot be marked paid in its current status',
      );
    }

    const recordPayment = options?.recordPayment !== false;
    const provider = options?.provider?.trim() || (recordPayment ? 'manual' : 'stripe');
    const reference = options?.reference?.trim();

    if (recordPayment) {
      if (
        invoice.status !== InvoiceStatus.OPEN &&
        invoice.status !== InvoiceStatus.UNCOLLECTIBLE
      ) {
        throw new BadRequestException(
          'Only open or uncollectible invoices can be marked paid offline',
        );
      }

      await this.prisma.payment.create({
        data: {
          accountId: invoice.accountId,
          customerId: invoice.customerId,
          invoiceId: invoice.id,
          amountCents: invoice.totalCents,
          currency: invoice.currency,
          status: PaymentStatus.SUCCEEDED,
          provider,
          providerPaymentId: reference || `manual_${invoice.id}_${Date.now()}`,
          failureReason: options?.note?.trim() || null,
        },
      });
    }

    const updated = await this.prisma.invoice.update({
      where: { id },
      data: {
        status: InvoiceStatus.PAID,
        paidAt,
      },
      include: {
        lineItems: true,
        payments: true,
        customer: true,
        coupon: true,
        taxRate: true,
      },
    });

    if (invoice.subscriptionId) {
      await this.prisma.subscription.update({
        where: { id: invoice.subscriptionId },
        data: { status: 'ACTIVE' },
      });
    }

    await this.prisma.dunningJob.updateMany({
      where: {
        invoiceId: invoice.id,
        status: { in: ['PENDING', 'RETRYING'] },
      },
      data: { status: 'RECOVERED' },
    });

    await this.mailService.send({
      accountId: invoice.accountId,
      toEmail: invoice.customer.email,
      subject: `Payment received for ${invoice.number}`,
      template: 'invoice_paid',
      payload: {
        invoiceId: invoice.id,
        number: invoice.number,
        totalCents: invoice.totalCents,
        provider,
        reference,
      },
    });

    if (invoice.totalCents > 0) {
      await this.revenueService.createScheduleForInvoice(
        invoice.accountId,
        invoice.id,
        12,
      );
    }

    return updated;
  }

  async markOpen(id: string) {
    await this.findOne(id);

    return this.prisma.invoice.update({
      where: { id },
      data: {
        status: InvoiceStatus.OPEN,
        paidAt: null,
      },
    });
  }

  private async nextInvoiceNumber(accountId: string): Promise<string> {
    const count = await this.prisma.invoice.count({ where: { accountId } });
    const sequence = String(count + 1).padStart(5, '0');
    return `INV-${sequence}`;
  }
}
