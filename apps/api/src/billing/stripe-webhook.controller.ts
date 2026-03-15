import {
  BadRequestException,
  Controller,
  Headers,
  Inject,
  Post,
  RawBody,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type Stripe from 'stripe';
import { Public } from 'src/auth/public.decorator';
import {
  STRIPE_CLIENT_TOKEN,
  WEBHOOK_SIGNATURE_INVALID,
} from './billing.constants';
import { BillingService } from './billing.service';

@ApiExcludeController()
@Controller('billing')
export class StripeWebhookController {
  constructor(
    @Inject(STRIPE_CLIENT_TOKEN)
    private readonly stripe: Stripe | null,
    private readonly billingService: BillingService,
  ) {}

  @Post('webhook')
  @Public()
  async handleWebhook(
    @RawBody() rawBody: Buffer,
    @Headers('stripe-signature') signature: string,
  ) {
    if (!this.stripe) {
      throw new BadRequestException('Stripe is not configured');
    }

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new BadRequestException('Webhook secret not configured');
    }

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret,
      );
    } catch {
      throw new BadRequestException(WEBHOOK_SIGNATURE_INVALID);
    }

    await this.billingService.handleWebhookEvent(event);
    return { received: true };
  }
}
