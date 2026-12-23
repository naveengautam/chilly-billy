import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async send(options: {
    accountId?: string;
    toEmail: string;
    subject: string;
    template: string;
    payload?: Record<string, unknown>;
  }) {
    const resendKey = this.config.get<string>('RESEND_API_KEY');
    const from =
      this.config.get<string>('EMAIL_FROM') ?? 'billing@chillybilly.local';

    let status = 'logged';
    let provider = 'console';

    if (resendKey && !resendKey.includes('xxx')) {
      provider = 'resend';
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from,
            to: [options.toEmail],
            subject: options.subject,
            text: JSON.stringify(options.payload ?? {}, null, 2),
          }),
        });
        status = response.ok ? 'sent' : 'failed';
      } catch (error) {
        status = 'failed';
        this.logger.error(`Resend email failed: ${String(error)}`);
      }
    } else {
      this.logger.log(
        `[mail:${options.template}] to=${options.toEmail} subject=${options.subject}`,
      );
    }

    return this.prisma.emailLog.create({
      data: {
        accountId: options.accountId,
        toEmail: options.toEmail,
        subject: options.subject,
        template: options.template,
        payload: options.payload as Prisma.InputJsonValue | undefined,
        status,
        provider,
      },
    });
  }
}
