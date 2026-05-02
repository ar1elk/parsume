import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { TypedSupabaseClient } from 'src/types/database.types';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { PlanTier, PLAN_LIMITS } from 'src/plan/plan.types';
import {
  METADATA_PLAN_TIER,
  WEBHOOK_HANDLER_FAILED,
  WEBHOOK_MISSING_EXTERNAL_ID,
} from '../billing.constants';
import type { PolarOrder } from '../webhook.types';
import { revokeAllApiKeys } from './lifecycle.helpers';

@Injectable()
export class OrderRefundedHandler {
  private readonly logger = new Logger(OrderRefundedHandler.name);

  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: TypedSupabaseClient,
  ) {}

  async handle(order: PolarOrder): Promise<void> {
    const userId = order.customer.externalId;
    if (!userId) {
      throw new InternalServerErrorException(WEBHOOK_MISSING_EXTERNAL_ID);
    }

    const planTier = this.readPlanTier(order);
    // Only handle starter pack refunds here — subscription refunds are
    // surfaced by subscription.revoked which is the access-cutoff trigger.
    if (planTier !== PlanTier.STARTER_PACK) {
      this.logger.debug(
        { userId, planTier },
        'Refund for non-starter-pack order — handled by subscription events',
      );
      return;
    }

    await this.revokeStarterPack(userId);

    const { error } = await revokeAllApiKeys(this.supabase, userId);
    if (error) {
      this.logger.error(
        { err: error.message, userId },
        'Failed to revoke API keys after refund',
      );
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }
  }

  private readPlanTier(order: PolarOrder): string | undefined {
    const tier = order.metadata[METADATA_PLAN_TIER];
    return typeof tier === 'string' ? tier : undefined;
  }

  private async revokeStarterPack(userId: string): Promise<void> {
    const limits = PLAN_LIMITS[PlanTier.UNPAID];
    const { error } = await this.supabase
      .from('user_plans')
      .update({
        plan_tier: PlanTier.UNPAID,
        requests_per_month: limits.requestsPerMonth,
        total_requests: limits.totalRequests,
        subscription_status: 'refunded',
      })
      .eq('user_id', userId);

    if (error) {
      this.logger.error(
        { err: error.message, userId },
        'Failed to downgrade refunded user to unpaid',
      );
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }
  }
}
