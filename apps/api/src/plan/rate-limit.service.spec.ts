import { HttpException, HttpStatus } from '@nestjs/common';
import { RateLimitService } from './rate-limit.service';
import { PlanTier, RATE_LIMITS_PER_MINUTE } from './plan.types';
import { RATE_LIMIT_EXCEEDED } from 'src/exceptions';

describe('RateLimitService', () => {
  let service: RateLimitService;

  beforeEach(() => {
    service = new RateLimitService();
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('should allow requests within the limit', () => {
    const limit = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER_PACK];

    for (let i = 0; i < limit; i++) {
      expect(() =>
        service.checkRateLimit('user-1', PlanTier.STARTER_PACK),
      ).not.toThrow();
    }
  });

  it('should block the request that exceeds the limit', () => {
    const limit = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER_PACK];

    for (let i = 0; i < limit; i++) {
      service.checkRateLimit('user-1', PlanTier.STARTER_PACK);
    }

    expect(() =>
      service.checkRateLimit('user-1', PlanTier.STARTER_PACK),
    ).toThrow(
      new HttpException(
        `${RATE_LIMIT_EXCEEDED}. Maximum ${limit} requests per minute for your plan.`,
        HttpStatus.TOO_MANY_REQUESTS,
      ),
    );
  });

  it('should track users independently', () => {
    const limit = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER_PACK];

    for (let i = 0; i < limit; i++) {
      service.checkRateLimit('user-1', PlanTier.STARTER_PACK);
    }

    // user-2 should not be affected by user-1's usage
    expect(() =>
      service.checkRateLimit('user-2', PlanTier.STARTER_PACK),
    ).not.toThrow();
  });

  it('should enforce different limits per tier', () => {
    const starterPackLimit = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER_PACK];
    const starterLimit = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER];

    // Fill starter_pack limit
    for (let i = 0; i < starterPackLimit; i++) {
      service.checkRateLimit('sp-user', PlanTier.STARTER_PACK);
    }

    // starter_pack user blocked
    expect(() =>
      service.checkRateLimit('sp-user', PlanTier.STARTER_PACK),
    ).toThrow();

    // starter user can still make requests (higher limit)
    for (let i = 0; i < starterLimit; i++) {
      expect(() =>
        service.checkRateLimit('starter-user', PlanTier.STARTER),
      ).not.toThrow();
    }

    // starter user now blocked
    expect(() =>
      service.checkRateLimit('starter-user', PlanTier.STARTER),
    ).toThrow();
  });

  it('should skip rate limiting for unpaid users', () => {
    // Unpaid users have limit 0, should not throw
    for (let i = 0; i < 100; i++) {
      expect(() =>
        service.checkRateLimit('unpaid-user', PlanTier.UNPAID),
      ).not.toThrow();
    }
  });
});
