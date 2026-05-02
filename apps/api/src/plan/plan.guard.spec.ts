import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PlanGuard } from './plan.guard';
import { PlanService } from './plan.service';
import type { RateLimiter } from './rate-limit.interface';
import { STARTER_LIMIT } from './rate-limit.test-constants';

const MOCK_LOG_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('PlanGuard', () => {
  let guard: PlanGuard;
  let mockPlanService: {
    checkAndLogUsage: jest.Mock;
    getUserPlan: jest.Mock;
  };
  let mockRateLimitService: {
    checkRateLimit: jest.MockedFunction<RateLimiter['checkRateLimit']>;
  };
  let reflector: Reflector;

  beforeEach(() => {
    mockPlanService = {
      checkAndLogUsage: jest.fn().mockResolvedValue(MOCK_LOG_ID),
      getUserPlan: jest.fn().mockResolvedValue({ plan_tier: 'starter' }),
    };
    mockRateLimitService = {
      checkRateLimit: jest.fn(),
    };
    reflector = new Reflector();
    guard = new PlanGuard(
      mockPlanService as unknown as PlanService,
      mockRateLimitService,
      reflector,
    );
  });

  function createContext(
    isPublic: boolean,
    userId = 'user-123',
  ): { context: ExecutionContext; request: Record<string, unknown> } {
    const request = {
      user: { id: userId },
      method: 'POST',
      path: '/resume/parse',
    };
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(isPublic);
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => jest.fn(),
      getClass: () => jest.fn(),
    } as unknown as ExecutionContext;
    return { context, request };
  }

  it('should skip for public routes', async () => {
    const { context } = createContext(true);
    expect(await guard.canActivate(context)).toBe(true);
    expect(mockPlanService.checkAndLogUsage).not.toHaveBeenCalled();
  });

  it('should check and log usage for protected routes', async () => {
    const { context } = createContext(false);
    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(mockRateLimitService.checkRateLimit).toHaveBeenCalledWith(
      'user-123',
      STARTER_LIMIT,
    );
    expect(mockPlanService.checkAndLogUsage).toHaveBeenCalledWith(
      'user-123',
      'POST /resume/parse',
    );
  });

  it('should store usage log ID on the request', async () => {
    const { context, request } = createContext(false);
    await guard.canActivate(context);

    expect(request.usageLogId).toBe(MOCK_LOG_ID);
  });
});
