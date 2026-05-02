import {
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { TypedSupabaseClient } from 'src/types/database.types';
import { SUPABASE_CLIENT_TOKEN, SUPABASE_NOT_FOUND_CODE } from 'src/consts';
import {
  PLAN_LOOKUP_FAILED,
  PURCHASE_REQUIRED,
  REQUEST_LIMIT_REACHED,
  STARTER_PACK_EXHAUSTED,
  USAGE_QUERY_FAILED,
  USAGE_ROLLBACK_FAILED,
  WALLET_INSUFFICIENT,
} from 'src/exceptions';
import type { UserPlanRow } from './plan.types';
import { PLAN_LIMITS, PlanTier } from './plan.types';

const USAGE_ROLLBACK_CHANNEL = 'usage_rollback';
const USAGE_ROLLBACK_EVENT = 'usage_rollback';

/**
 * Subscription statuses where the user has paid for the current period and
 * should retain access. Anything else combined with a period_end in the past
 * is treated as effectively UNPAID — defense against missed/late
 * subscription.revoked webhooks.
 */
const ACTIVE_SUBSCRIPTION_STATUSES = new Set(['active', 'trialing']);

@Injectable()
export class PlanService {
  private readonly logger = new Logger(PlanService.name);

  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: TypedSupabaseClient,
  ) {}

  async getUserPlan(userId: string): Promise<UserPlanRow> {
    const result = await this.supabase
      .from('user_plans')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (result.error && result.error.code === SUPABASE_NOT_FOUND_CODE) {
      return this.createDefaultPlan(userId);
    }

    if (result.error) {
      throw new InternalServerErrorException(PLAN_LOOKUP_FAILED);
    }

    return this.applyEffectiveTier(result.data);
  }

  /**
   * If the subscription is past its current_period_end and not in an active
   * status (e.g. Polar's `subscription.revoked` is missed/delayed), treat the
   * plan as UNPAID for the purposes of quota gating. The DB row is left as-is;
   * the next webhook will persist the downgrade.
   */
  private applyEffectiveTier(plan: UserPlanRow): UserPlanRow {
    if ((plan.plan_tier as PlanTier) === PlanTier.UNPAID) return plan;
    if (ACTIVE_SUBSCRIPTION_STATUSES.has(plan.subscription_status)) return plan;
    if (!plan.current_period_end) return plan;

    const periodEndMs = Date.parse(plan.current_period_end);
    if (Number.isNaN(periodEndMs) || periodEndMs > Date.now()) return plan;

    this.logger.warn(
      `User ${plan.user_id} period_end (${plan.current_period_end}) past with status='${plan.subscription_status}' — treating as UNPAID`,
    );
    const unpaidLimits = PLAN_LIMITS[PlanTier.UNPAID];
    return {
      ...plan,
      plan_tier: PlanTier.UNPAID,
      requests_per_month: unpaidLimits.requestsPerMonth,
      total_requests: unpaidLimits.totalRequests,
    };
  }

  private async createDefaultPlan(userId: string): Promise<UserPlanRow> {
    const defaults = PLAN_LIMITS[PlanTier.UNPAID];

    const { data, error } = await this.supabase
      .from('user_plans')
      .insert({
        user_id: userId,
        plan_tier: PlanTier.UNPAID,
        requests_per_month: defaults.requestsPerMonth,
        total_requests: defaults.totalRequests,
      })
      .select()
      .single();

    if (error) {
      throw new InternalServerErrorException(PLAN_LOOKUP_FAILED);
    }

    return data;
  }

  async checkAndLogUsage(userId: string, endpoint: string): Promise<string> {
    const result = await this.supabase.rpc('check_and_log_usage', {
      p_user_id: userId,
      p_endpoint: endpoint,
    });
    const logId = result.data;
    const error = result.error;

    if (error) {
      throw new InternalServerErrorException(USAGE_QUERY_FAILED);
    }

    if (logId === null) {
      const plan = await this.getUserPlan(userId);

      if ((plan.plan_tier as PlanTier) === PlanTier.UNPAID) {
        throw new ForbiddenException(PURCHASE_REQUIRED);
      }

      if ((plan.plan_tier as PlanTier) === PlanTier.STARTER_PACK) {
        throw new ForbiddenException(STARTER_PACK_EXHAUSTED);
      }

      // Subscription tier: quota exceeded and wallet insufficient
      if (plan.overage_cost_per_request !== null) {
        throw new ForbiddenException(WALLET_INSUFFICIENT);
      }

      throw new ForbiddenException(REQUEST_LIMIT_REACHED);
    }

    return logId;
  }

  async rollbackUsage(logId: string, userId: string): Promise<void> {
    const { error } = await this.supabase.rpc('rollback_usage', {
      p_log_id: logId,
      p_user_id: userId,
    });

    if (error) {
      throw new InternalServerErrorException(USAGE_ROLLBACK_FAILED);
    }

    try {
      await this.broadcastUsageRollback(userId, logId);
    } catch (err) {
      this.logger.warn(`Failed to broadcast usage rollback for ${userId}`, err);
    }
  }

  private async broadcastUsageRollback(
    userId: string,
    logId: string,
  ): Promise<void> {
    const channelName = `${USAGE_ROLLBACK_CHANNEL}:${userId}`;
    const channel = this.supabase.channel(channelName);

    await new Promise<void>((resolve, reject) => {
      channel.subscribe((status: string) => {
        if (status === 'SUBSCRIBED') resolve();
        else if (status === 'CHANNEL_ERROR') reject(new Error('channel error'));
      });
    });

    await channel.send({
      type: 'broadcast',
      event: USAGE_ROLLBACK_EVENT,
      payload: { logId },
    });

    await this.supabase.removeChannel(channel);
  }
}
