import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { AccountsService } from './accounts.service';

@ApiTags('Accounts')
@ApiBearerAuth('bearer')
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  findAll(@CurrentUser() user: { accountId: string }) {
    return this.accountsService.findAll(user.accountId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: { accountId: string }) {
    return this.accountsService.findOneForAccount(id, user.accountId);
  }
}
