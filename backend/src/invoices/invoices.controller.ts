import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InvoiceStatus } from '@prisma/client';
import { CurrentUser } from '../auth/current-user.decorator';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { MarkPaidDto } from './dto/mark-paid.dto';
import { InvoicesService } from './invoices.service';

@ApiTags('Invoices')
@ApiBearerAuth('bearer')
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Post()
  create(
    @CurrentUser() user: { accountId: string },
    @Body() dto: CreateInvoiceDto,
  ) {
    return this.invoicesService.createManual({
      ...dto,
      accountId: user.accountId,
    });
  }

  @Get()
  findAll(
    @Query('accountId') accountId?: string,
    @Query('customerId') customerId?: string,
    @Query('status') status?: InvoiceStatus,
  ) {
    return this.invoicesService.findAll({ accountId, customerId, status });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.invoicesService.findOne(id);
  }

  @Post(':id/issue')
  issue(@Param('id') id: string) {
    return this.invoicesService.issue(id);
  }

  @Post(':id/send-reminder')
  sendReminder(@Param('id') id: string) {
    return this.invoicesService.sendReminder(id);
  }

  @Post(':id/void')
  void(@Param('id') id: string) {
    return this.invoicesService.void(id);
  }

  @Post(':id/mark-paid')
  markPaid(@Param('id') id: string, @Body() dto: MarkPaidDto) {
    return this.invoicesService.markPaid(id, new Date(), dto);
  }
}
