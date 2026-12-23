import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCustomerDto) {
    const account = await this.prisma.account.findUnique({
      where: { id: dto.accountId },
    });
    if (!account) {
      throw new NotFoundException(`Account ${dto.accountId} not found`);
    }

    const externalRef =
      dto.externalRef?.trim() ||
      `CUS-${Date.now().toString(36).toUpperCase()}`;

    try {
      return await this.prisma.customer.create({
        data: {
          accountId: dto.accountId,
          email: dto.email.toLowerCase(),
          name: dto.name.trim(),
          companyName: dto.companyName?.trim() || null,
          phone: dto.phone?.trim() || null,
          taxId: dto.taxId?.trim() || null,
          currency: (dto.currency ?? 'usd').toLowerCase(),
          paymentTerms: dto.paymentTerms ?? 'NET_30',
          paymentMethod: dto.paymentMethod ?? null,
          externalRef,
          notes: dto.notes?.trim() || null,
          tags: dto.tags?.map((tag) => tag.trim()).filter(Boolean) ?? [],
          billingStreet: dto.billingStreet?.trim() || null,
          billingCity: dto.billingCity?.trim() || null,
          billingState: dto.billingState?.trim() || null,
          billingPostalCode: dto.billingPostalCode?.trim() || null,
          billingCountry: dto.billingCountry?.trim() || null,
          shippingStreet: dto.shippingStreet?.trim() || null,
          shippingCity: dto.shippingCity?.trim() || null,
          shippingState: dto.shippingState?.trim() || null,
          shippingPostalCode: dto.shippingPostalCode?.trim() || null,
          shippingCountry: dto.shippingCountry?.trim() || null,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `Customer with email ${dto.email} already exists for this account`,
        );
      }
      throw error;
    }
  }

  findAll(accountId?: string) {
    return this.prisma.customer.findMany({
      where: accountId ? { accountId } : undefined,
      include: {
        subscriptions: {
          include: { price: { include: { product: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        subscriptions: {
          include: { price: { include: { product: true } } },
        },
        invoices: true,
      },
    });

    if (!customer) {
      throw new NotFoundException(`Customer ${id} not found`);
    }

    return customer;
  }

  async update(id: string, dto: UpdateCustomerDto) {
    await this.findOne(id);

    return this.prisma.customer.update({
      where: { id },
      data: {
        email: dto.email?.toLowerCase(),
        name: dto.name?.trim(),
        companyName: dto.companyName?.trim(),
        phone: dto.phone?.trim(),
        taxId: dto.taxId?.trim(),
        currency: dto.currency?.toLowerCase(),
        paymentTerms: dto.paymentTerms,
        paymentMethod: dto.paymentMethod,
        externalRef: dto.externalRef?.trim(),
        notes: dto.notes?.trim(),
        tags: dto.tags?.map((tag) => tag.trim()).filter(Boolean),
        billingStreet: dto.billingStreet?.trim(),
        billingCity: dto.billingCity?.trim(),
        billingState: dto.billingState?.trim(),
        billingPostalCode: dto.billingPostalCode?.trim(),
        billingCountry: dto.billingCountry?.trim(),
        shippingStreet: dto.shippingStreet?.trim(),
        shippingCity: dto.shippingCity?.trim(),
        shippingState: dto.shippingState?.trim(),
        shippingPostalCode: dto.shippingPostalCode?.trim(),
        shippingCountry: dto.shippingCountry?.trim(),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.customer.delete({ where: { id } });
  }
}
