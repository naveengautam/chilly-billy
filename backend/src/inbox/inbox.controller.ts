import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InboxService } from './inbox.service';

@ApiTags('Inbox')
@ApiBearerAuth('bearer')
@Controller('inbox')
export class InboxController {
  constructor(private readonly inboxService: InboxService) {}

  @Get('summary')
  summary(@Query('accountId') accountId?: string) {
    if (!accountId) {
      throw new BadRequestException('accountId is required');
    }
    return this.inboxService.summary(accountId);
  }

  @Get('messages')
  messages(@Query('accountId') accountId?: string) {
    if (!accountId) {
      throw new BadRequestException('accountId is required');
    }
    return this.inboxService.messages(accountId);
  }
}
