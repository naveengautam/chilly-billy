import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { QuoteStatus } from '@prisma/client';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { CreateQuoteDto } from './dto/create-quote.dto';

@Injectable()
export class QuotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  async create(dto: CreateQuoteDto) {
    if (!dto.lineItems?.length) {
      throw new BadRequestException('At least one line item is required');
    }

    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });
    if (!customer || customer.accountId !== dto.accountId) {
      throw new BadRequestException('Invalid customer for account');
    }

    const subtotalCents = dto.lineItems.reduce(
      (sum, item) => sum + item.quantity * item.unitAmountCents,
      0,
    );
    const discountCents = Math.min(dto.discountCents ?? 0, subtotalCents);
    const totalCents = subtotalCents - discountCents;
    const count = await this.prisma.quote.count({
      where: { accountId: dto.accountId },
    });
    const number = `Q-${String(count + 1).padStart(5, '0')}`;

    return this.prisma.quote.create({
      data: {
        accountId: dto.accountId,
        customerId: dto.customerId,
        number,
        title: dto.title,
        currency: dto.currency ?? 'usd',
        subtotalCents,
        discountCents,
        totalCents,
        minimumCommitCents: dto.minimumCommitCents,
        prepaidCreditsCents: dto.prepaidCreditsCents,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
        notes: dto.notes,
        lineItems: {
          create: dto.lineItems.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unitAmountCents: item.unitAmountCents,
            amountCents: item.quantity * item.unitAmountCents,
          })),
        },
      },
      include: { lineItems: true, customer: true },
    });
  }

  findAll(accountId: string) {
    return this.prisma.quote.findMany({
      where: { accountId },
      include: { customer: true, lineItems: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, accountId: string) {
    const quote = await this.prisma.quote.findFirst({
      where: { id, accountId },
      include: { customer: true, lineItems: true },
    });
    if (!quote) {
      throw new NotFoundException(`Quote ${id} not found`);
    }
    return quote;
  }

  async send(id: string, accountId: string) {
    const quote = await this.findOne(id, accountId);
    const updated = await this.prisma.quote.update({
      where: { id: quote.id },
      data: { status: QuoteStatus.SENT },
      include: { customer: true, lineItems: true },
    });

    await this.mailService.send({
      accountId,
      toEmail: updated.customer.email,
      subject: `Quote ${updated.number}: ${updated.title}`,
      template: 'quote_sent',
      payload: {
        quoteId: updated.id,
        number: updated.number,
        totalCents: updated.totalCents,
      },
    });

    return updated;
  }

  async accept(id: string, accountId: string, priceId?: string) {
    const quote = await this.findOne(id, accountId);
    if (
      quote.status !== QuoteStatus.SENT &&
      quote.status !== QuoteStatus.DRAFT
    ) {
      throw new BadRequestException('Quote cannot be accepted in current status');
    }

    const updated = await this.prisma.quote.update({
      where: { id: quote.id },
      data: {
        status: QuoteStatus.ACCEPTED,
        acceptedAt: new Date(),
      },
      include: { customer: true, lineItems: true },
    });

    let subscription: Awaited<
      ReturnType<SubscriptionsService['create']>
    > | null = null;
    if (priceId) {
      subscription = await this.subscriptionsService.create({
        accountId,
        customerId: quote.customerId,
        priceId,
      });
      await this.prisma.quote.update({
        where: { id: quote.id },
        data: { status: QuoteStatus.CONVERTED },
      });
    }

    return { quote: updated, subscription };
  }
}
