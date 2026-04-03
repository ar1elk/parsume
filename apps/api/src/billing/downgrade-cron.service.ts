import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BillingService } from './billing.service';

@Injectable()
export class DowngradeCronService {
  private readonly logger = new Logger(DowngradeCronService.name);

  constructor(private readonly billingService: BillingService) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handlePendingDowngrades(): Promise<void> {
    this.logger.log('Processing pending downgrades...');

    const processed = await this.billingService.processPendingDowngrades();

    this.logger.log(`Processed ${processed} pending downgrade(s)`);
  }
}
