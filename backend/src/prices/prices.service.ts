import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePriceDto } from './dto/create-price.dto';
import { UpdatePriceDto } from './dto/update-price.dto';

@Injectable()
export class PricesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePriceDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });

    if (!product) {
      throw new NotFoundException(`Product ${dto.productId} not found`);
    }

    return this.prisma.price.create({
      data: {
        productId: dto.productId,
        nickname: dto.nickname,
        currency: dto.currency?.toLowerCase() ?? 'usd',
        unitAmountCents: dto.unitAmountCents,
        pricingModel: dto.pricingModel,
        billingInterval: dto.billingInterval,
        intervalCount: dto.intervalCount ?? 1,
        trialDays: dto.trialDays,
        isActive: dto.isActive ?? true,
      },
    });
  }

  findAll(productId?: string) {
    return this.prisma.price.findMany({
      where: productId ? { productId } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const price = await this.prisma.price.findUnique({
      where: { id },
    });

    if (!price) {
      throw new NotFoundException(`Price ${id} not found`);
    }

    return price;
  }

  async update(id: string, dto: UpdatePriceDto) {
    await this.findOne(id);

    return this.prisma.price.update({
      where: { id },
      data: {
        ...dto,
        currency: dto.currency?.toLowerCase(),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.price.delete({
      where: { id },
    });
  }
}
