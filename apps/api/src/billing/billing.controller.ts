import { Body, Controller, Post } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { User } from 'src/auth/user.decorator';
import type { SupabaseUser } from 'src/auth/auth.types';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import { BillingService } from './billing.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';

@ApiExcludeController()
@SkipPlanCheck()
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('checkout')
  async createCheckout(
    @User() user: SupabaseUser,
    @Body() dto: CreateCheckoutDto,
  ) {
    return this.billingService.createCheckoutSession(
      user.id,
      user.email,
      dto.planTier,
    );
  }

  @Post('portal')
  async createPortal(@User() user: SupabaseUser) {
    return this.billingService.createPortalSession(user.id);
  }
}
