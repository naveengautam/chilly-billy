import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { RevenueService } from './revenue.service';

@ApiTags('Revenue')
@ApiBearerAuth('bearer')
@Controller('revenue')
export class RevenueController {
  constructor(private readonly revenueService: RevenueService) {}

  @Get('schedules')
  findSchedules(@CurrentUser() user: { accountId: string }) {
    return this.revenueService.findSchedules(user.accountId);
  }

  @Get('deferred')
  deferred(@CurrentUser() user: { accountId: string }) {
    return this.revenueService.deferredRevenueReport(user.accountId);
  }

  @Post('schedules')
  createSchedule(
    @CurrentUser() user: { accountId: string },
    @Body() body: { invoiceId: string; months?: number },
  ) {
    return this.revenueService.createScheduleForInvoice(
      user.accountId,
      body.invoiceId,
      body.months ?? 12,
    );
  }

  @Post('recognize-due')
  recognizeDue(@CurrentUser() user: { accountId: string }) {
    return this.revenueService.recognizeDue(user.accountId);
  }
}
