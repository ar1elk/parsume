import {
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CLIENT_TOKEN, SUPABASE_NOT_FOUND_CODE } from 'src/consts';
import {
  PLAN_LOOKUP_FAILED,
  REQUEST_LIMIT_REACHED,
  USAGE_QUERY_FAILED,
  USAGE_ROLLBACK_FAILED,
} from 'src/exceptions';
import type { UserPlan } from './plan.types';
import { PLAN_LIMITS, PlanTier } from './plan.types';

@Injectable()
export class PlanService {
  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient,
  ) {}

  async getUserPlan(userId: string): Promise<UserPlan> {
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

    return result.data as UserPlan;
  }

  private async createDefaultPlan(userId: string): Promise<UserPlan> {
    const defaults = PLAN_LIMITS[PlanTier.FREE];
    const newPlan: UserPlan = {
      user_id: userId,
      plan_tier: PlanTier.FREE,
      requests_per_month: defaults.requestsPerMonth,
      total_requests: defaults.totalRequests,
    };

    const { error } = await this.supabase.from('user_plans').insert(newPlan);

    if (error) {
      throw new InternalServerErrorException(PLAN_LOOKUP_FAILED);
    }

    return newPlan;
  }

  async checkAndLogUsage(userId: string, endpoint: string): Promise<string> {
    const result = await this.supabase.rpc('check_and_log_usage', {
      p_user_id: userId,
      p_endpoint: endpoint,
    });
    const logId = result.data as string | null;
    const error = result.error;

    if (error) {
      throw new InternalServerErrorException(USAGE_QUERY_FAILED);
    }

    if (logId === null) {
      const plan = await this.getUserPlan(userId);
      if (plan.total_requests !== null) {
        throw new ForbiddenException(
          `${REQUEST_LIMIT_REACHED}. You have used all ${plan.total_requests} trial requests. Please upgrade your plan.`,
        );
      }
      throw new ForbiddenException(
        `${REQUEST_LIMIT_REACHED}. Limit: ${plan.requests_per_month} requests/month (${plan.plan_tier} plan)`,
      );
    }

    return logId;
  }

  async rollbackUsage(logId: string): Promise<void> {
    const { error } = await this.supabase.rpc('rollback_usage', {
      p_log_id: logId,
    });

    if (error) {
      throw new InternalServerErrorException(USAGE_ROLLBACK_FAILED);
    }
  }
}
