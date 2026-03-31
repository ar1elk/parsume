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
  PURCHASE_REQUIRED,
  REQUEST_LIMIT_REACHED,
  STARTER_PACK_EXHAUSTED,
  USAGE_QUERY_FAILED,
  USAGE_ROLLBACK_FAILED,
  WALLET_INSUFFICIENT,
} from 'src/exceptions';
import type { UserPlanRow } from './plan.types';
import { OVERAGE_COST_PER_REQUEST, PLAN_LIMITS, PlanTier } from './plan.types';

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
      const overageCost =
        OVERAGE_COST_PER_REQUEST[plan.plan_tier as PlanTier] ?? null;
      if (overageCost !== null) {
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
  }
}
