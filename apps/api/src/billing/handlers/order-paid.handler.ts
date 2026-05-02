import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { TypedSupabaseClient } from 'src/types/database.types';
import { errorMessage } from 'src/helpers';
import type { PolarOrder } from '../webhook.types';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { ApiKeysService } from 'src/api-keys/api-keys.service';
import { PlanTier, PLAN_LIMITS } from 'src/plan/plan.types';
import {
  DEFAULT_API_KEY_NAME,
  METADATA_PLAN_TIER,
  WEBHOOK_HANDLER_FAILED,
  WEBHOOK_MISSING_EXTERNAL_ID,
} from '../billing.constants';

const STARTER_PACK_BILLING_REASON = 'purchase';

@Injectable()
export class OrderPaidHandler {
  private readonly logger = new Logger(OrderPaidHandler.name);

  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: TypedSupabaseClient,
    private readonly apiKeysService: ApiKeysService,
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

    const planTier = this.readPlanTier(order);
    if (planTier !== PlanTier.STARTER_PACK) {
      this.logger.debug(
        { userId, planTier },
        'order.paid one-time purchase but not starter pack — skipping',
      );
      return;
    }

    await this.upgradeToStarterPack(userId);
    await this.ensureDefaultApiKey(userId);
  }

  private readPlanTier(order: PolarOrder): string | null {
    const tier = order.metadata[METADATA_PLAN_TIER];
    return typeof tier === 'string' ? tier : null;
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
        { err: error, userId },
        'Failed to upgrade user to starter pack',
      );
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }
  }

  private async ensureDefaultApiKey(userId: string): Promise<void> {
    const { count, error } = await this.supabase
      .from('api_keys')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('revoked_at', null);

    if (error) {
      this.logger.error(
        { err: error, userId },
        'Failed to check existing API keys',
      );
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }

    if ((count ?? 0) > 0) return;

    try {
      await this.apiKeysService.generateKey(userId, DEFAULT_API_KEY_NAME);
    } catch (err) {
      this.logger.error(
        { err: errorMessage(err), userId },
        'Failed to auto-generate default API key after starter pack purchase',
      );
      // Don't throw — user can manually create one from the dashboard.
    }
  }
}
