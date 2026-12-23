import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const existingAccount = await this.prisma.account.findUnique({
      where: { slug: dto.accountSlug.toLowerCase() },
    });
    if (existingAccount) {
      throw new ConflictException('Account slug already taken');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const account = await this.prisma.account.create({
      data: {
        name: dto.accountName,
        slug: dto.accountSlug.toLowerCase(),
        users: {
          create: {
            email: dto.email.toLowerCase(),
            name: dto.name,
            passwordHash,
            role: 'OWNER',
          },
        },
        taxRates: {
          create: {
            name: 'Standard VAT/Sales Tax',
            percentage: 0,
            inclusive: false,
          },
        },
      },
      include: { users: true, taxRates: true },
    });

    const defaultTax = account.taxRates[0];
    if (defaultTax) {
      await this.prisma.account.update({
        where: { id: account.id },
        data: { defaultTaxRateId: defaultTax.id },
      });
    }

    const user = account.users[0];
    return this.buildAuthResponse(user.id, account.id, user.email, user.role);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.buildAuthResponse(
      user.id,
      user.accountId,
      user.email,
      user.role,
    );
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { account: true },
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      account: user.account,
    };
  }

  async updateMe(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    const data: {
      name?: string | null;
      email?: string;
      passwordHash?: string;
    } = {};

    if (dto.name !== undefined) {
      data.name = dto.name.trim() || null;
    }

    if (dto.email !== undefined) {
      const email = dto.email.toLowerCase().trim();
      if (email !== user.email) {
        const existing = await this.prisma.user.findUnique({
          where: { email },
        });
        if (existing) {
          throw new ConflictException('Email already registered');
        }
        data.email = email;
      }
    }

    if (dto.password) {
      if (!dto.currentPassword) {
        throw new BadRequestException(
          'Current password is required to set a new password',
        );
      }
      const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
      if (!valid) {
        throw new UnauthorizedException('Current password is incorrect');
      }
      data.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    await this.prisma.user.update({
      where: { id: userId },
      data,
    });

    return this.me(userId);
  }

  private async buildAuthResponse(
    userId: string,
    accountId: string,
    email: string,
    role: string,
  ) {
    const accessToken = await this.jwtService.signAsync({
      sub: userId,
      accountId,
      email,
      role,
    });

    const me = await this.me(userId);

    return {
      accessToken,
      user: me,
    };
  }
}
