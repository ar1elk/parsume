import { Controller } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

/**
 * Placeholder webhook controller.
 * Payment processor has not been decided yet — no webhook endpoints exposed.
 */
@ApiExcludeController()
@Controller('billing/webhook')
export class StripeWebhookController {}
