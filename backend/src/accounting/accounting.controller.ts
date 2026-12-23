import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AccountingProvider } from '@prisma/client';
import { CurrentUser } from '../auth/current-user.decorator';
import { AccountingService } from './accounting.service';

@ApiTags('Accounting')
@ApiBearerAuth('bearer')
@Controller('accounting')
export class AccountingController {
  constructor(private readonly accountingService: AccountingService) {}

  @Get('exports')
  findAll(@CurrentUser() user: { accountId: string }) {
    return this.accountingService.findAll(user.accountId);
  }

  @Post('exports')
  exportInvoice(
    @CurrentUser() user: { accountId: string },
    @Body()
    body: { invoiceId: string; provider?: AccountingProvider },
  ) {
    return this.accountingService.exportInvoice(
      user.accountId,
      body.invoiceId,
      body.provider ?? AccountingProvider.GENERIC,
    );
  }
}
