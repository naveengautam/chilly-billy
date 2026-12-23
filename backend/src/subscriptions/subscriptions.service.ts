import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SubscriptionStatus } from '@prisma/client';
import { addBillingPeriod } from '../common/billing.util';
import { CouponsService } from '../coupons/coupons.service';
import { InvoicesService } from '../invoices/invoices.service';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { ChangePlanDto } from './dto/change-plan.dto';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly invoicesService: InvoicesService,
    private readonly couponsService: CouponsService,
    private readonly mailService: MailService,
  ) {}

  async create(dto: CreateSubscriptionDto) {
    const [account, customer, price] = await Promise.all([
      this.prisma.account.findUnique({ where: { id: dto.accountId } }),
      this.prisma.customer.findUnique({ where: { id: dto.customerId } }),
      this.prisma.price.findUnique({
        where: { id: dto.priceId },
        include: { product: true },
      }),
    ]);

    if (!account) {
      throw new NotFoundException(`Account ${dto.accountId} not found`);
    }
    if (!customer) {
      throw new NotFoundException(`Customer ${dto.customerId} not found`);
    }
    if (!price || !price.isActive) {
      throw new NotFoundException(`Active price ${dto.priceId} not found`);
    }
    if (customer.accountId !== dto.accountId) {
      throw new BadRequestException(
        'Customer does not belong to the provided account',
      );
    }
    if (price.product.accountId !== dto.accountId) {
      throw new BadRequestException(
        'Price does not belong to the provided account',
      );
    }

    let couponId: string | undefined;
    if (dto.couponCode) {
      const coupon = await this.couponsService.findValidByCode(
        dto.accountId,
        dto.couponCode,
      );
      couponId = coupon.id;
    }

    const now = new Date();
    const hasTrial = (price.trialDays ?? 0) > 0;
    const periodStart = now;
    const periodEnd = hasTrial
      ? new Date(now.getTime() + (price.trialDays ?? 0) * 24 * 60 * 60 * 1000)
      : addBillingPeriod(now, price.billingInterval, price.intervalCount);

    const subscription = await this.prisma.subscription.create({
      data: {
        accountId: dto.accountId,
        customerId: dto.customerId,
        priceId: dto.priceId,
        couponId,
        quantity: dto.quantity ?? 1,
        status: hasTrial
          ? SubscriptionStatus.TRIALING
          : SubscriptionStatus.ACTIVE,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
      include: {
        customer: true,
        price: { include: { product: true } },
        coupon: true,
      },
    });

    const invoice = hasTrial
      ? null
      : await this.invoicesService.createForSubscription(subscription.id, {
          couponCode: dto.couponCode,
        });

    await this.mailService.send({
      accountId: subscription.accountId,
      toEmail: subscription.customer.email,
      subject: 'Subscription created',
      template: 'subscription_created',
      payload: {
        subscriptionId: subscription.id,
        status: subscription.status,
      },
    });

    return {
      ...subscription,
      invoice,
    };
  }

  findAll(filters: {
    accountId?: string;
    customerId?: string;
    status?: SubscriptionStatus;
  }) {
    return this.prisma.subscription.findMany({
      where: {
        accountId: filters.accountId,
        customerId: filters.customerId,
        status: filters.status,
      },
      include: {
        customer: true,
        price: { include: { product: true } },
        coupon: true,
        invoices: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { id },
      include: {
        customer: true,
        price: { include: { product: true } },
        coupon: true,
        invoices: { include: { lineItems: true, payments: true } },
      },
    });

    if (!subscription) {
      throw new NotFoundException(`Subscription ${id} not found`);
    }

    return subscription;
  }

  async update(id: string, dto: UpdateSubscriptionDto) {
    const existing = await this.findOne(id);

    return this.prisma.subscription.update({
      where: { id },
      data: {
        status: dto.status,
        quantity: dto.quantity,
        cancelAtPeriodEnd: dto.cancelAtPeriodEnd,
        canceledAt:
          dto.status === SubscriptionStatus.CANCELED
            ? new Date()
            : existing.canceledAt,
      },
      include: {
        customer: true,
        price: { include: { product: true } },
      },
    });
  }

  async changePlan(id: string, dto: ChangePlanDto) {
    const subscription = await this.findOne(id);
    if (
      subscription.status === SubscriptionStatus.CANCELED ||
      subscription.status === SubscriptionStatus.EXPIRED
    ) {
      throw new BadRequestException('Cannot change a canceled subscription');
    }

    const newPrice = await this.prisma.price.findUnique({
      where: { id: dto.priceId },
      include: { product: true },
    });
    if (!newPrice || !newPrice.isActive) {
      throw new NotFoundException(`Active price ${dto.priceId} not found`);
    }
    if (newPrice.product.accountId !== subscription.accountId) {
      throw new BadRequestException('Price does not belong to this account');
    }

    const now = new Date();
    const periodStart = subscription.currentPeriodStart ?? subscription.createdAt;
    const periodEnd = subscription.currentPeriodEnd ?? now;
    const totalMs = Math.max(periodEnd.getTime() - periodStart.getTime(), 1);
    const remainingMs = Math.max(periodEnd.getTime() - now.getTime(), 0);
    const remainingRatio = remainingMs / totalMs;

    const oldAmount =
      subscription.price.unitAmountCents * subscription.quantity;
    const newQuantity = dto.quantity ?? subscription.quantity;
    const newAmount = newPrice.unitAmountCents * newQuantity;
    const prorationCents = Math.round(
      (newAmount - oldAmount) * remainingRatio,
    );

    const updated = await this.prisma.subscription.update({
      where: { id },
      data: {
        priceId: newPrice.id,
        quantity: newQuantity,
        status: SubscriptionStatus.ACTIVE,
      },
      include: {
        customer: true,
        price: { include: { product: true } },
      },
    });

    let prorationInvoice: Awaited<
      ReturnType<typeof this.prisma.invoice.create>
    > | null = null;
    if (prorationCents !== 0) {
      const number = `INV-${String(
        (await this.prisma.invoice.count({
          where: { accountId: subscription.accountId },
        })) + 1,
      ).padStart(5, '0')}`;

      prorationInvoice = await this.prisma.invoice.create({
        data: {
          accountId: subscription.accountId,
          customerId: subscription.customerId,
          subscriptionId: subscription.id,
          number,
          status: 'OPEN',
          currency: newPrice.currency,
          subtotalCents: prorationCents,
          discountCents: 0,
          taxCents: 0,
          totalCents: prorationCents,
          dueDate: now,
          lineItems: {
            create: [
              {
                description: `Proration for plan change to ${newPrice.product.name}`,
                quantity: 1,
                amountCents: prorationCents,
              },
            ],
          },
        },
        include: { lineItems: true },
      });
    }

    await this.mailService.send({
      accountId: subscription.accountId,
      toEmail: subscription.customer.email,
      subject: 'Subscription plan changed',
      template: 'subscription_plan_changed',
      payload: {
        subscriptionId: subscription.id,
        newPriceId: newPrice.id,
        prorationCents,
      },
    });

    return {
      ...updated,
      prorationCents,
      prorationInvoice,
    };
  }

  async cancel(id: string, immediately = false) {
    const existing = await this.findOne(id);

    const updated = immediately
      ? await this.prisma.subscription.update({
          where: { id },
          data: {
            status: SubscriptionStatus.CANCELED,
            canceledAt: new Date(),
            cancelAtPeriodEnd: false,
          },
        })
      : await this.prisma.subscription.update({
          where: { id },
          data: {
            cancelAtPeriodEnd: true,
            canceledAt: existing.canceledAt ?? new Date(),
          },
        });

    await this.mailService.send({
      accountId: existing.accountId,
      toEmail: existing.customer.email,
      subject: 'Subscription canceled',
      template: 'subscription_canceled',
      payload: {
        subscriptionId: existing.id,
        immediately,
      },
    });

    return updated;
  }
}
