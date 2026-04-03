import { Body, Controller, Post } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from 'src/auth/public.decorator';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import { BillingService } from './billing.service';
import type { GrowWebhookPayload } from './grow.types';

@ApiExcludeController()
@SkipPlanCheck()
@Controller('billing/webhook')
export class WebhookController {
  constructor(private readonly billingService: BillingService) {}

  @Public()
  @Post('grow')
  async handleGrowWebhook(
    @Body() payload: GrowWebhookPayload,
  ): Promise<{ received: boolean }> {
    await this.billingService.handleWebhook(payload);
    return { received: true };
  }
}
