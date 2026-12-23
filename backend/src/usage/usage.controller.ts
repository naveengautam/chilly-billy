import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateUsageEventDto } from './dto/create-usage-event.dto';
import { UsageService } from './usage.service';

@ApiTags('Usage')
@ApiBearerAuth('bearer')
@Controller('usage')
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

  @Post('events')
  ingest(@Body() dto: CreateUsageEventDto) {
    return this.usageService.ingest(dto);
  }

  @Get('events')
  findAll(
    @Query('accountId') accountId?: string,
    @Query('customerId') customerId?: string,
    @Query('subscriptionId') subscriptionId?: string,
  ) {
    return this.usageService.findAll({ accountId, customerId, subscriptionId });
  }
}
