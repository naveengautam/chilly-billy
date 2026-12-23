import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DunningService } from './dunning.service';

@ApiTags('Dunning')
@ApiBearerAuth('bearer')
@Controller('dunning')
export class DunningController {
  constructor(private readonly dunningService: DunningService) {}

  @Get()
  findAll(@Query('accountId') accountId?: string) {
    return this.dunningService.findAll(accountId);
  }

  @Post('invoices/:invoiceId/enqueue')
  enqueue(@Param('invoiceId') invoiceId: string) {
    return this.dunningService.enqueueForInvoice(invoiceId);
  }

  @Post('process')
  processDue(@Query('force') force?: string) {
    return this.dunningService.processDueRetries(force === 'true');
  }
}
