import {
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
  Post,
  Req,
  UnauthorizedException,
  type RawBodyRequest,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import {
  validateEvent,
  WebhookVerificationError,
} from '@polar-sh/sdk/webhooks';
import type { Request } from 'express';
import { Public } from 'src/auth/public.decorator';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import { POLAR_WEBHOOK_SECRET_TOKEN } from '../consts';
import { WEBHOOK_INVALID_SIGNATURE } from './billing.constants';
import { WebhookService } from './webhook.service';
import type { PolarWebhookEvent } from './webhook.types';

// Polar can fire several events for the same purchase within a few seconds
// (subscription.created + .active + order.paid) plus retries. Bursts come
// from a small set of egress IPs, so the IP-keyed throttler would 429
// legitimate deliveries. Signature verification is the auth here.
@ApiExcludeController()
@SkipThrottle()
@SkipPlanCheck()
@Public()
@Controller('billing/webhook')
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(
    @Inject(POLAR_WEBHOOK_SECRET_TOKEN)
    private readonly webhookSecret: string,
    private readonly webhookService: WebhookService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Req() req: RawBodyRequest<Request>): Promise<void> {
    const rawBody = req.rawBody;
    if (!rawBody) {
      throw new UnauthorizedException(WEBHOOK_INVALID_SIGNATURE);
    }

    // express.headers values are typed as string|string[]|undefined;
    // Polar's validateEvent expects a flat string map.
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') headers[k] = v;
    }

    let event: PolarWebhookEvent;
    try {
      event = validateEvent(rawBody, headers, this.webhookSecret);
    } catch (err) {
      if (err instanceof WebhookVerificationError) {
        this.logger.warn(
          { err: err.message },
          'Polar webhook signature failed',
        );
        throw new UnauthorizedException(WEBHOOK_INVALID_SIGNATURE);
      }
      throw err;
    }

    const webhookId = headers['webhook-id'];
    await this.webhookService.handle(event, webhookId);
    this.logger.debug({ webhookId, type: event.type }, 'Polar webhook handled');
  }
}
