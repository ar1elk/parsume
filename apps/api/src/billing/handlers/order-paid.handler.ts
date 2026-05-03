import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { TypedSupabaseClient } from 'src/types/database.types';
import { POLAR_PRODUCT_IDS_TOKEN, SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { PlanTier, PLAN_LIMITS } from 'src/plan/plan.types';
import {
  METADATA_PLAN_TIER,
  WEBHOOK_HANDLER_FAILED,
  WEBHOOK_MISSING_EXTERNAL_ID,
} from '../billing.constants';
import type { PolarProductIds } from '../billing.types';
import type { PolarOrder } from '../webhook.types';

const STARTER_PACK_BILLING_REASON = 'purchase';

@Injectable()
export class OrderPaidHandler {
  private readonly logger = new Logger(OrderPaidHandler.name);

  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: TypedSupabaseClient,
    @Inject(POLAR_PRODUCT_IDS_TOKEN)
    private readonly productIds: PolarProductIds,
  ) {}

  async handle(order: PolarOrder): Promise<void> {
    const userId = order.customer.externalId;
    if (!userId) {
      throw new InternalServerErrorException(WEBHOOK_MISSING_EXTERNAL_ID);
    }

    // Subscription orders (initial + renewals) are handled by the
    // subscription.* events; only handle one-time purchases here.
    if (order.billingReason !== STARTER_PACK_BILLING_REASON) {
      this.logger.debug(
        { userId, billingReason: order.billingReason },
        'order.paid for subscription — handled by subscription.* events',
      );
      return;
    }

    // Defense-in-depth: cross-check that the metadata tier matches the
    // actual product purchased. Prevents a misconfigured checkout (or
    // tampered metadata, however unlikely with signed events) from granting
    // a tier the user did not pay for.
    const metaPlanTier = this.readPlanTier(order);
    if (metaPlanTier !== PlanTier.STARTER_PACK) {
      this.logger.debug(
        { userId, metaPlanTier },
        'order.paid one-time purchase but metadata is not starter pack — skipping',
      );
      return;
    }
    if (order.productId !== this.productIds[PlanTier.STARTER_PACK]) {
      this.logger.warn(
        { userId, orderProductId: order.productId },
        'order.paid metadata claims starter pack but product_id does not match — refusing to upgrade',
      );
      return;
    }

    await this.upgradeToStarterPack(userId);
    // NOTE: No auto-generation of an API key. ApiKeysService.generateKey
    // returns the raw key only once — we cannot persist it server-side, so
    // the user creates their own key from the dashboard after returning
    // from checkout (the dashboard now shows the api-key list because
    // plan_tier !== UNPAID).
  }

  private readPlanTier(order: PolarOrder): string | undefined {
    const tier = order.metadata[METADATA_PLAN_TIER];
    return typeof tier === 'string' ? tier : undefined;
  }

  private async upgradeToStarterPack(userId: string): Promise<void> {
    const limits = PLAN_LIMITS[PlanTier.STARTER_PACK];
    const { error } = await this.supabase
      .from('user_plans')
      .update({
        plan_tier: PlanTier.STARTER_PACK,
        requests_per_month: limits.requestsPerMonth,
        total_requests: limits.totalRequests,
        subscription_status: 'active',
      })
      .eq('user_id', userId);

    if (error) {
      this.logger.error(
        { err: error.message, userId },
        'Failed to upgrade user to starter pack',
      );
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }
  }
}
