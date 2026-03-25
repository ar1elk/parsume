import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthenticatedRequest } from 'src/auth/auth.types';
import { PlanService } from 'src/plan/plan.service';
import { PlanTier } from 'src/plan/plan.types';
import { PURCHASE_REQUIRED_FOR_API_KEY } from './api-keys.constants';

@Injectable()
export class PaidPlanGuard implements CanActivate {
  constructor(private readonly planService: PlanService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const plan = await this.planService.getUserPlan(request.user.id);

    if ((plan.plan_tier as PlanTier) === PlanTier.UNPAID) {
      throw new ForbiddenException(PURCHASE_REQUIRED_FOR_API_KEY);
    }

    return true;
  }
}
