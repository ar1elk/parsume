import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { TypedSupabaseClient } from 'src/types/database.types';
import { POLAR_PRODUCT_IDS_TOKEN, SUPABASE_CLIENT_TOKEN } from 'src/consts';
import {
  OVERAGE_COST_PER_REQUEST,
  PlanTier,
  PLAN_LIMITS,
} from 'src/plan/plan.types';
import { WEBHOOK_HANDLER_FAILED } from '../billing.constants';
import type { PolarProductIds } from '../billing.types';
import type { PolarSubscription } from '../webhook.types';
import { revokeAllApiKeys } from './lifecycle.helpers';

@Injectable()
export class SubscriptionHandler {
  private readonly logger = new Logger(SubscriptionHandler.name);

  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: TypedSupabaseClient,
    @Inject(POLAR_PRODUCT_IDS_TOKEN)
    private readonly productIds: PolarProductIds,
  ) {}

  async upsert(subscription: PolarSubscription): Promise<void> {
    const userId = subscription.customer.externalId;
    if (!userId) {
      this.logger.warn(
        { subId: subscription.id },
        'Subscription event missing external_id',
      );
      return;
    }

    const tier = this.tierForProduct(subscription.productId);
    if (!tier) {
      this.logger.warn(
        { userId, productId: subscription.productId },
        'Subscription event for unknown product — ignoring',
      );
      return;
    }

    const limits = PLAN_LIMITS[tier];
    const { error } = await this.supabase
      .from('user_plans')
      .update({
        plan_tier: tier,
        requests_per_month: limits.requestsPerMonth,
        total_requests: limits.totalRequests,
        overage_cost_per_request: OVERAGE_COST_PER_REQUEST[tier],
        subscription_status: subscription.status,
        polar_subscription_id: subscription.id,
        polar_customer_id: subscription.customerId,
        current_period_start: subscription.currentPeriodStart.toISOString(),
        current_period_end: subscription.currentPeriodEnd.toISOString(),
      })
      .eq('user_id', userId);

    if (error) {
      this.logger.error(
        { err: error.message, userId, tier, subId: subscription.id },
        'Failed to upsert subscription state',
      );
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }
  }

  async revoke(subscription: PolarSubscription): Promise<void> {
    const userId = subscription.customer.externalId;
    if (!userId) {
      this.logger.warn(
        { subId: subscription.id },
        'subscription.revoked missing external_id',
      );
      return;
    }

    const limits = PLAN_LIMITS[PlanTier.UNPAID];
    const { error: planError } = await this.supabase
      .from('user_plans')
      .update({
        plan_tier: PlanTier.UNPAID,
        requests_per_month: limits.requestsPerMonth,
        total_requests: limits.totalRequests,
        overage_cost_per_request: OVERAGE_COST_PER_REQUEST[PlanTier.UNPAID],
        subscription_status: subscription.status,
        polar_subscription_id: null,
      })
      .eq('user_id', userId);

    if (planError) {
      this.logger.error(
        { err: planError.message, userId, subId: subscription.id },
        'Failed to downgrade revoked user to unpaid',
      );
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }

    // Revoke API keys so a previously-issued key can't be reused after access
    // is removed (defense beyond the quota=0 gate in PlanGuard).
    const { error: keyError } = await revokeAllApiKeys(this.supabase, userId);
    if (keyError) {
      this.logger.error(
        { err: keyError.message, userId, subId: subscription.id },
        'Failed to revoke API keys after subscription revocation',
      );
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }
  }

  private tierForProduct(productId: string): PlanTier | null {
    if (productId === this.productIds[PlanTier.STARTER])
      return PlanTier.STARTER;
    if (productId === this.productIds[PlanTier.PRO]) return PlanTier.PRO;
    if (productId === this.productIds[PlanTier.BUSINESS])
      return PlanTier.BUSINESS;
    return null;
  }
}
