import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RevenueService {
  constructor(private readonly prisma: PrismaService) {}

  findSchedules(accountId: string) {
    return this.prisma.revenueSchedule.findMany({
      where: { accountId },
      include: {
        invoice: true,
        entries: { orderBy: { recognizeOn: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createScheduleForInvoice(
    accountId: string,
    invoiceId: string,
    months = 12,
  ) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, accountId },
    });
    if (!invoice) {
      throw new NotFoundException(`Invoice ${invoiceId} not found`);
    }

    const existing = await this.prisma.revenueSchedule.findFirst({
      where: { invoiceId },
    });
    if (existing) {
      return this.prisma.revenueSchedule.findUnique({
        where: { id: existing.id },
        include: { entries: true, invoice: true },
      });
    }

    const startDate = invoice.paidAt ?? invoice.createdAt;
    const endDate = new Date(startDate);
    endDate.setUTCMonth(endDate.getUTCMonth() + months);

    const monthly = Math.floor(invoice.totalCents / months);
    const remainder = invoice.totalCents - monthly * months;

    const entries = Array.from({ length: months }).map((_, index) => {
      const recognizeOn = new Date(startDate);
      recognizeOn.setUTCMonth(recognizeOn.getUTCMonth() + index);
      return {
        amountCents: monthly + (index === months - 1 ? remainder : 0),
        recognizeOn,
      };
    });

    return this.prisma.revenueSchedule.create({
      data: {
        accountId,
        invoiceId,
        totalCents: invoice.totalCents,
        recognizedCents: 0,
        remainingCents: invoice.totalCents,
        startDate,
        endDate,
        entries: { create: entries },
      },
      include: { entries: true, invoice: true },
    });
  }

  async recognizeDue(accountId: string) {
    const dueEntries = await this.prisma.revenueEntry.findMany({
      where: {
        recognizedAt: null,
        recognizeOn: { lte: new Date() },
        schedule: { accountId, status: 'OPEN' },
      },
      include: { schedule: true },
      take: 200,
    });

    const results: Array<{
      entryId: string;
      scheduleId: string;
      amountCents: number;
      remainingCents: number;
    }> = [];
    for (const entry of dueEntries) {
      await this.prisma.revenueEntry.update({
        where: { id: entry.id },
        data: { recognizedAt: new Date() },
      });

      const recognizedCents =
        entry.schedule.recognizedCents + entry.amountCents;
      const remainingCents = Math.max(
        entry.schedule.totalCents - recognizedCents,
        0,
      );

      const schedule = await this.prisma.revenueSchedule.update({
        where: { id: entry.scheduleId },
        data: {
          recognizedCents,
          remainingCents,
          status: remainingCents === 0 ? 'RECOGNIZED' : 'OPEN',
        },
      });

      results.push({
        entryId: entry.id,
        scheduleId: schedule.id,
        amountCents: entry.amountCents,
        remainingCents: schedule.remainingCents,
      });
    }

    return { processed: results.length, results };
  }

  async deferredRevenueReport(accountId: string) {
    const schedules = await this.prisma.revenueSchedule.findMany({
      where: { accountId },
      include: { invoice: true },
    });

    const deferredCents = schedules.reduce(
      (sum, schedule) => sum + schedule.remainingCents,
      0,
    );
    const recognizedCents = schedules.reduce(
      (sum, schedule) => sum + schedule.recognizedCents,
      0,
    );

    return {
      scheduleCount: schedules.length,
      deferredCents,
      recognizedCents,
      schedules,
    };
  }
}
