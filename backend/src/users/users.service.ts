import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { InviteUserDto } from './dto/invite-user.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(accountId: string) {
    return this.prisma.user.findMany({
      where: { accountId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async invite(
    accountId: string,
    actorRole: UserRole,
    dto: InviteUserDto,
  ) {
    this.assertCanManageUsers(actorRole);
    if (dto.role === UserRole.OWNER && actorRole !== UserRole.OWNER) {
      throw new ForbiddenException('Only OWNER can invite another OWNER');
    }

    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    return this.prisma.user.create({
      data: {
        accountId,
        email: dto.email.toLowerCase(),
        name: dto.name,
        passwordHash,
        role: dto.role,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });
  }

  async updateRole(
    accountId: string,
    actorRole: UserRole,
    userId: string,
    dto: UpdateUserRoleDto,
  ) {
    this.assertCanManageUsers(actorRole);
    const user = await this.prisma.user.findFirst({
      where: { id: userId, accountId },
    });
    if (!user) {
      throw new NotFoundException(`User ${userId} not found`);
    }
    if (user.role === UserRole.OWNER && actorRole !== UserRole.OWNER) {
      throw new ForbiddenException('Only OWNER can change OWNER roles');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { role: dto.role },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        updatedAt: true,
      },
    });
  }

  private assertCanManageUsers(role: UserRole) {
    if (role !== UserRole.OWNER && role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only OWNER/ADMIN can manage users');
    }
  }
}
