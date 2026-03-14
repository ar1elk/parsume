import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, tap } from 'rxjs';
import type { AuthenticatedRequest } from 'src/auth/auth.types';
import { IS_PUBLIC_KEY } from 'src/auth/public.decorator';
import { PlanService } from './plan.service';

@Injectable()
export class UsageRollbackInterceptor implements NestInterceptor {
  private readonly logger = new Logger(UsageRollbackInterceptor.name);

  constructor(
    private readonly planService: PlanService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return next.handle();

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    return next.handle().pipe(
      tap({
        error: () => {
          const logId = request.usageLogId;
          if (!logId) return;

          this.planService
            .rollbackUsage(logId, request.user.id)
            .catch((err) => {
              this.logger.error(
                `Failed to rollback usage log ${logId} for user ${request.user.id}: ${err}`,
              );
            });
        },
      }),
    );
  }
}
