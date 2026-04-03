import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { JwtOnlyGuard } from 'src/auth/jwt-only.guard';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import type { AuthenticatedRequest } from 'src/auth/auth.types';
import { BillingService } from './billing.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { RequestDowngradeDto } from './dto/request-downgrade.dto';
import { WalletTopUpDto } from './dto/wallet-top-up.dto';

@ApiExcludeController()
@SkipPlanCheck()
@UseGuards(JwtOnlyGuard)
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('checkout')
  async checkout(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateCheckoutDto,
  ): Promise<{ url: string }> {
    return this.billingService.createCheckoutSession(
      req.user.id,
      req.user.email ?? '',
      dto.planTier,
    );
  }

  @Post('cancel')
  async cancel(@Req() req: AuthenticatedRequest): Promise<{ message: string }> {
    await this.billingService.cancelSubscription(req.user.id);
    return { message: 'Subscription canceled' };
  }

  @Post('downgrade')
  async downgrade(
    @Req() req: AuthenticatedRequest,
    @Body() dto: RequestDowngradeDto,
  ): Promise<{ message: string }> {
    await this.billingService.requestDowngrade(req.user.id, dto.targetTier);
    return { message: 'Downgrade requested' };
  }

  @Post('wallet/top-up')
  async walletTopUp(
    @Req() req: AuthenticatedRequest,
    @Body() dto: WalletTopUpDto,
  ): Promise<{ url: string }> {
    return this.billingService.createWalletTopUpSession(
      req.user.id,
      req.user.email ?? '',
      dto.requestCount,
    );
  }
}
