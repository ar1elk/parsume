import {
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from 'src/types/database.types';
import { SUPABASE_CLIENT_TOKEN, SUPABASE_NOT_FOUND_CODE } from 'src/consts';
import {
  PLAN_LOOKUP_FAILED,
  REQUEST_LIMIT_REACHED,
  USAGE_QUERY_FAILED,
  USAGE_ROLLBACK_FAILED,
} from 'src/exceptions';
import type { UserPlanRow } from './plan.types';
import { PLAN_LIMITS, PlanTier } from './plan.types';

const PURCHASE_REQUIRED =
  'Purchase a plan to access the API. Get started with the $5 Starter Pack.';
const STARTER_PACK_EXHAUSTED =
  'You have used all 50 starter pack requests. Upgrade to a subscription to continue.';

@Injectable()
export class PlanService {
  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient<Database>,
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

    return result.data;
  }

  private async createDefaultPlan(userId: string): Promise<UserPlanRow> {
    const defaults = PLAN_LIMITS[PlanTier.UNPAID];

    const { data, error } = await this.supabase
      .from('user_plans')
      .insert({
        user_id: userId,
        plan_tier: PlanTier.UNPAID as string,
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

      if (plan.plan_tier === (PlanTier.UNPAID as string)) {
        throw new ForbiddenException(PURCHASE_REQUIRED);
      }

      if (plan.plan_tier === (PlanTier.STARTER_PACK as string)) {
        throw new ForbiddenException(STARTER_PACK_EXHAUSTED);
      }

      // Subscription tiers should never reach here (RPC allows overage)
      throw new ForbiddenException(
        `${REQUEST_LIMIT_REACHED}. Limit: ${plan.requests_per_month} requests/month (${plan.plan_tier} plan)`,
      );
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
  }
}
