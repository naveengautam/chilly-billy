import {
  Body,
  Controller,
  Headers,
  Post,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { Public } from '../auth/public.decorator';
import { BillingService } from './billing.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';

@ApiTags('Billing')
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @ApiBearerAuth('bearer')
  @Post('checkout')
  @ApiOperation({ summary: 'Create Stripe or mock checkout session for an invoice' })
  createCheckout(@Body() dto: CreateCheckoutDto) {
    return this.billingService.createCheckoutSession(dto);
  }

  @Public()
  @Post('webhooks/stripe')
  @ApiOperation({
    summary: 'Stripe webhook receiver',
    description:
      'Public endpoint for Stripe events (checkout.session.completed, invoice.payment_failed).',
  })
  @ApiHeader({
    name: 'stripe-signature',
    required: false,
    description: 'Stripe signature header when webhook secrets are configured',
  })
  handleStripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature?: string,
  ) {
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}));
    return this.billingService.handleStripeWebhook(rawBody, signature);
  }
}
