import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from 'src/auth/auth.types';
import { IS_PUBLIC_KEY } from 'src/auth/public.decorator';
import { SKIP_PLAN_CHECK_KEY } from 'src/auth/skip-plan-check.decorator';
import { PlanService } from './plan.service';
import { RATE_LIMITS_PER_MINUTE, PlanTier } from './plan.types';
import { RateLimitService } from './rate-limit.service';

@Injectable()
export class PlanGuard implements CanActivate {
  constructor(
    private readonly planService: PlanService,
    private readonly rateLimitService: RateLimitService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];

    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      targets,
    );
    if (isPublic) return true;

    const skipPlanCheck = this.reflector.getAllAndOverride<boolean>(
      SKIP_PLAN_CHECK_KEY,
      targets,
    );
    if (skipPlanCheck) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = request.user.id;
    const endpoint = `${request.method} ${request.path}`;

    // Check per-tier rate limit before logging usage
    const plan = await this.planService.getUserPlan(userId);
    const rateLimit = RATE_LIMITS_PER_MINUTE[plan.plan_tier as PlanTier] ?? 0;
    await this.rateLimitService.checkRateLimit(userId, rateLimit);

    request.usageLogId = await this.planService.checkAndLogUsage(
      userId,
      endpoint,
    );

    return true;
  }
}
