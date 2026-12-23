import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(accountId: string) {
    return this.prisma.account.findMany({
      where: { id: accountId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    const account = await this.prisma.account.findUnique({
      where: { id },
    });

    if (!account) {
      throw new NotFoundException(`Account ${id} not found`);
    }

    return account;
  }

  async findOneForAccount(id: string, accountId: string) {
    if (id !== accountId) {
      throw new ForbiddenException('Cannot access another account');
    }
    return this.findOne(id);
  }
}
