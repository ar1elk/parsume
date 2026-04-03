import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { PlanService } from 'src/plan/plan.service';
import type { Database } from 'src/types/database.types';
import { USAGE_QUERY_FAILED } from './usage.constants';
import type { UsageResponse } from './usage.types';

@Injectable()
export class UsageService {
  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient<Database>,
    private readonly planService: PlanService,
  ) {}

  async getUsage(userId: string): Promise<UsageResponse> {
    const plan = await this.planService.getUserPlan(userId);
    const isStarterPack = plan.total_requests !== null;

    let requestsUsed: number;

    if (isStarterPack) {
      const { count, error } = await this.supabase
        .from('usage_logs')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (error) {
        throw new InternalServerErrorException(USAGE_QUERY_FAILED);
      }
      requestsUsed = count ?? 0;
    } else {
      const now = new Date();
      const monthStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        1,
      ).toISOString();

      const { count, error } = await this.supabase
        .from('usage_logs')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', monthStart);

      if (error) {
        throw new InternalServerErrorException(USAGE_QUERY_FAILED);
      }
      requestsUsed = count ?? 0;
    }

    const requestsLimit = isStarterPack
      ? (plan.total_requests ?? 0)
      : plan.requests_per_month;

    const overageCount = Math.max(requestsUsed - requestsLimit, 0);

    // Read overage cost from the plan row (single source of truth with SQL RPC)
    const overageCostPerRequest = plan.overage_cost_per_request
      ? Number(plan.overage_cost_per_request)
      : null;

    const now = new Date();
    const periodStart = isStarterPack
      ? null
      : (plan.current_period_start ??
        new Date(now.getFullYear(), now.getMonth(), 1).toISOString());
    const periodEnd = isStarterPack
      ? null
      : (plan.current_period_end ??
        new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString());

    return {
      plan: plan.plan_tier,
      requestsUsed,
      requestsLimit,
      isStarterPack,
      periodStart,
      periodEnd,
      overageCount,
      overageCostPerRequest,
      walletBalance: Number(plan.wallet_balance),
      subscriptionStatus: plan.subscription_status,
      pendingPlanTier: plan.pending_plan_tier ?? null,
    };
  }
}
