import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaxRateDto } from './dto/create-tax-rate.dto';

@Injectable()
export class TaxService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTaxRateDto) {
    const taxRate = await this.prisma.taxRate.create({
      data: {
        accountId: dto.accountId,
        name: dto.name,
        percentage: dto.percentage,
        inclusive: dto.inclusive ?? false,
        active: dto.active ?? true,
      },
    });

    if (dto.setAsDefault) {
      await this.prisma.account.update({
        where: { id: dto.accountId },
        data: { defaultTaxRateId: taxRate.id },
      });
    }

    return taxRate;
  }

  findAll(accountId?: string) {
    return this.prisma.taxRate.findMany({
      where: accountId ? { accountId } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const taxRate = await this.prisma.taxRate.findUnique({ where: { id } });
    if (!taxRate) {
      throw new NotFoundException(`Tax rate ${id} not found`);
    }
    return taxRate;
  }

  async getDefaultForAccount(accountId: string) {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      include: { defaultTaxRate: true },
    });
    return account?.defaultTaxRate ?? null;
  }

  calculateTaxCents(
    taxableCents: number,
    percentage: number,
    inclusive: boolean,
  ) {
    if (percentage <= 0) {
      return 0;
    }
    if (inclusive) {
      return Math.round(taxableCents - taxableCents / (1 + percentage / 100));
    }
    return Math.round((taxableCents * percentage) / 100);
  }
}
