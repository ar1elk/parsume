import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from 'src/auth/auth.types';
import { IS_PUBLIC_KEY } from 'src/auth/public.decorator';
import { PlanService } from './plan.service';

@Injectable()
export class PlanGuard implements CanActivate {
  constructor(
    private readonly planService: PlanService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = request.user.id;
    const endpoint = `${request.method} ${request.path}`;

    request.usageLogId = await this.planService.checkAndLogUsage(
      userId,
      endpoint,
    );

    return true;
  }
}
