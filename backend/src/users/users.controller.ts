import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { InviteUserDto } from './dto/invite-user.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth('bearer')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  findAll(@CurrentUser() user: { accountId: string }) {
    return this.usersService.findAll(user.accountId);
  }

  @Post('invite')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  invite(
    @CurrentUser() user: { accountId: string; role: UserRole },
    @Body() dto: InviteUserDto,
  ) {
    return this.usersService.invite(user.accountId, user.role, dto);
  }

  @Patch(':id/role')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  updateRole(
    @CurrentUser() user: { accountId: string; role: UserRole },
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.usersService.updateRole(user.accountId, user.role, id, dto);
  }
}
