import { Body, Controller, Post } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { SupabaseUser } from 'src/auth/auth.types';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import { User } from 'src/auth/user.decorator';
import { BillingService } from './billing.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { WalletTopUpDto } from './dto/wallet-top-up.dto';
import type {
  CheckoutSessionResponse,
  PortalSessionResponse,
} from './billing.types';

@ApiExcludeController()
@SkipPlanCheck()
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('checkout')
  createCheckout(
    @User() user: SupabaseUser,
    @Body() dto: CreateCheckoutDto,
  ): Promise<CheckoutSessionResponse> {
    return this.billingService.createCheckoutSession(
      user.id,
      user.email ?? '',
      dto.planTier,
    );
  }

  @Post('portal')
  createPortal(@User() user: SupabaseUser): Promise<PortalSessionResponse> {
    return this.billingService.createPortalSession(user.id);
  }

  @Post('wallet/top-up')
  walletTopUp(@Body() dto: WalletTopUpDto): never {
    return this.billingService.createWalletTopUpSession(dto.requestCount);
  }
}
