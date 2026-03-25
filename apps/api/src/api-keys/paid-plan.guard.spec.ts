import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PlanService } from 'src/plan/plan.service';
import { PlanTier } from 'src/plan/plan.types';
import { PURCHASE_REQUIRED_FOR_API_KEY } from './api-keys.constants';
import { PaidPlanGuard } from './paid-plan.guard';

const MOCK_USER_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

describe('PaidPlanGuard', () => {
  let guard: PaidPlanGuard;
  let mockPlanService: { getUserPlan: jest.Mock };

  beforeEach(() => {
    mockPlanService = { getUserPlan: jest.fn() };
    guard = new PaidPlanGuard(mockPlanService as unknown as PlanService);
  });

  function createContext(userId = MOCK_USER_ID): ExecutionContext {
    const request = { user: { id: userId } };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  }

  it('should allow access for starter_pack users', async () => {
    mockPlanService.getUserPlan.mockResolvedValue({
      plan_tier: PlanTier.STARTER_PACK,
    });

    const result = await guard.canActivate(createContext());

    expect(result).toBe(true);
    expect(mockPlanService.getUserPlan).toHaveBeenCalledWith(MOCK_USER_ID);
  });

  it('should allow access for starter users', async () => {
    mockPlanService.getUserPlan.mockResolvedValue({
      plan_tier: PlanTier.STARTER,
    });

    expect(await guard.canActivate(createContext())).toBe(true);
  });

  it('should allow access for pro users', async () => {
    mockPlanService.getUserPlan.mockResolvedValue({
      plan_tier: PlanTier.PRO,
    });

    expect(await guard.canActivate(createContext())).toBe(true);
  });

  it('should allow access for business users', async () => {
    mockPlanService.getUserPlan.mockResolvedValue({
      plan_tier: PlanTier.BUSINESS,
    });

    expect(await guard.canActivate(createContext())).toBe(true);
  });

  it('should throw ForbiddenException for unpaid users', async () => {
    mockPlanService.getUserPlan.mockResolvedValue({
      plan_tier: PlanTier.UNPAID,
    });

    await expect(guard.canActivate(createContext())).rejects.toThrow(
      ForbiddenException,
    );
    await expect(guard.canActivate(createContext())).rejects.toThrow(
      PURCHASE_REQUIRED_FOR_API_KEY,
    );
  });
});
