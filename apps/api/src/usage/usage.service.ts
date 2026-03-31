import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { PlanService } from 'src/plan/plan.service';
import { OVERAGE_COST_PER_REQUEST, PlanTier } from 'src/plan/plan.types';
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
    const tier = plan.plan_tier as PlanTier;
    const isStarterPack = plan.total_requests !== null;

    let requestsUsed: number;

    if (isStarterPack) {
      // Count all-time usage for starter pack (one-time purchase)
      const { count, error } = await this.supabase
        .from('usage_logs')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (error) {
        throw new InternalServerErrorException(USAGE_QUERY_FAILED);
      }
      requestsUsed = count ?? 0;
    } else {
      // Count current period usage for subscription tiers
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
    const overageCostPerRequest = OVERAGE_COST_PER_REQUEST[tier] ?? null;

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
    };
  }
}
