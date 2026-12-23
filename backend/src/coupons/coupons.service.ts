import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Coupon } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCouponDto } from './dto/create-coupon.dto';

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateCouponDto) {
    if (dto.type === 'PERCENT' && !dto.percentOff) {
      throw new BadRequestException('percentOff is required for PERCENT coupons');
    }
    if (dto.type === 'FIXED' && !dto.amountOffCents) {
      throw new BadRequestException(
        'amountOffCents is required for FIXED coupons',
      );
    }

    return this.prisma.coupon.create({
      data: {
        accountId: dto.accountId,
        code: dto.code.toUpperCase(),
        type: dto.type,
        percentOff: dto.percentOff,
        amountOffCents: dto.amountOffCents,
        maxRedemptions: dto.maxRedemptions,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        active: dto.active ?? true,
      },
    });
  }

  findAll(accountId?: string) {
    return this.prisma.coupon.findMany({
      where: accountId ? { accountId } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) {
      throw new NotFoundException(`Coupon ${id} not found`);
    }
    return coupon;
  }

  async findValidByCode(accountId: string, code: string) {
    const coupon = await this.prisma.coupon.findUnique({
      where: {
        accountId_code: {
          accountId,
          code: code.toUpperCase(),
        },
      },
    });

    if (!coupon || !coupon.active) {
      throw new NotFoundException(`Coupon ${code} not found`);
    }
    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      throw new BadRequestException('Coupon expired');
    }
    if (
      coupon.maxRedemptions != null &&
      coupon.redemptionCount >= coupon.maxRedemptions
    ) {
      throw new BadRequestException('Coupon redemption limit reached');
    }

    return coupon;
  }

  calculateDiscount(coupon: Coupon, subtotalCents: number) {
    if (coupon.type === 'PERCENT') {
      return Math.min(
        subtotalCents,
        Math.round((subtotalCents * (coupon.percentOff ?? 0)) / 100),
      );
    }
    return Math.min(subtotalCents, coupon.amountOffCents ?? 0);
  }

  async incrementRedemption(id: string) {
    return this.prisma.coupon.update({
      where: { id },
      data: { redemptionCount: { increment: 1 } },
    });
  }
}
