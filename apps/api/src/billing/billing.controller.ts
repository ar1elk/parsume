import { Body, Controller, Post } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import { BillingService } from './billing.service';
import { WalletTopUpDto } from './dto/wallet-top-up.dto';

@ApiExcludeController()
@SkipPlanCheck()
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('wallet/top-up')
  walletTopUp(@Body() dto: WalletTopUpDto): never {
    return this.billingService.createWalletTopUpSession(dto.requestCount);
  }
}
