import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { QuotesService } from './quotes.service';

@ApiTags('Quotes')
@ApiBearerAuth('bearer')
@Controller('quotes')
export class QuotesController {
  constructor(private readonly quotesService: QuotesService) {}

  @Post()
  create(
    @CurrentUser() user: { accountId: string },
    @Body() dto: CreateQuoteDto,
  ) {
    return this.quotesService.create({ ...dto, accountId: user.accountId });
  }

  @Get()
  findAll(@CurrentUser() user: { accountId: string }) {
    return this.quotesService.findAll(user.accountId);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: { accountId: string },
    @Param('id') id: string,
  ) {
    return this.quotesService.findOne(id, user.accountId);
  }

  @Post(':id/send')
  send(@CurrentUser() user: { accountId: string }, @Param('id') id: string) {
    return this.quotesService.send(id, user.accountId);
  }

  @Post(':id/accept')
  accept(
    @CurrentUser() user: { accountId: string },
    @Param('id') id: string,
    @Body() body: { priceId?: string },
  ) {
    return this.quotesService.accept(id, user.accountId, body.priceId);
  }
}
