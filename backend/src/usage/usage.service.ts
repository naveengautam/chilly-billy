import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUsageEventDto } from './dto/create-usage-event.dto';

@Injectable()
export class UsageService {
  constructor(private readonly prisma: PrismaService) {}

  async ingest(dto: CreateUsageEventDto) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });
    if (!customer || customer.accountId !== dto.accountId) {
      throw new BadRequestException('Invalid customer for account');
    }

    try {
      return await this.prisma.usageEvent.create({
        data: {
          accountId: dto.accountId,
          customerId: dto.customerId,
          subscriptionId: dto.subscriptionId,
          priceId: dto.priceId,
          eventName: dto.eventName,
          quantity: dto.quantity ?? 1,
          idempotencyKey: dto.idempotencyKey,
          properties: dto.properties as Prisma.InputJsonValue | undefined,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.usageEvent.findFirst({
          where: {
            accountId: dto.accountId,
            idempotencyKey: dto.idempotencyKey,
          },
        });
        if (existing) {
          return existing;
        }
      }
      throw error;
    }
  }

  findAll(filters: {
    accountId?: string;
    customerId?: string;
    subscriptionId?: string;
  }) {
    return this.prisma.usageEvent.findMany({
      where: {
        accountId: filters.accountId,
        customerId: filters.customerId,
        subscriptionId: filters.subscriptionId,
      },
      orderBy: { occurredAt: 'desc' },
      take: 200,
    });
  }

  async aggregateForSubscription(
    subscriptionId: string,
    from: Date,
    to: Date,
  ) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!subscription) {
      throw new NotFoundException(`Subscription ${subscriptionId} not found`);
    }

    const grouped = await this.prisma.usageEvent.groupBy({
      by: ['eventName'],
      where: {
        subscriptionId,
        occurredAt: { gte: from, lt: to },
      },
      _sum: { quantity: true },
    });

    return grouped.map((row) => ({
      eventName: row.eventName,
      quantity: row._sum.quantity ?? 0,
    }));
  }
}
