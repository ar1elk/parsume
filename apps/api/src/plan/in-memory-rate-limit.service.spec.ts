import { HttpException, HttpStatus } from '@nestjs/common';
import { InMemoryRateLimitService } from './in-memory-rate-limit.service';
import { RATE_LIMITS_PER_MINUTE, PlanTier } from './plan.types';
import { RATE_LIMIT_EXCEEDED } from 'src/exceptions';

const STARTER_PACK_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER_PACK];
const STARTER_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER];
const PRO_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.PRO];
const BUSINESS_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.BUSINESS];
const UNPAID_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.UNPAID];

describe('InMemoryRateLimitService', () => {
  let service: InMemoryRateLimitService;

  beforeEach(() => {
    service = new InMemoryRateLimitService();
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('should allow requests within the limit', async () => {
    for (let i = 0; i < STARTER_PACK_LIMIT; i++) {
      await expect(
        service.checkRateLimit('user-1', STARTER_PACK_LIMIT),
      ).resolves.toBeUndefined();
    }
  });

  it('should block the request that exceeds the limit', async () => {
    for (let i = 0; i < STARTER_PACK_LIMIT; i++) {
      await service.checkRateLimit('user-1', STARTER_PACK_LIMIT);
    }

    await expect(
      service.checkRateLimit('user-1', STARTER_PACK_LIMIT),
    ).rejects.toThrow(
      new HttpException(
        `${RATE_LIMIT_EXCEEDED}. Maximum ${STARTER_PACK_LIMIT} requests per minute for your plan.`,
        HttpStatus.TOO_MANY_REQUESTS,
      ),
    );
  });

  it('should track users independently', async () => {
    for (let i = 0; i < STARTER_PACK_LIMIT; i++) {
      await service.checkRateLimit('user-1', STARTER_PACK_LIMIT);
    }

    await expect(
      service.checkRateLimit('user-2', STARTER_PACK_LIMIT),
    ).resolves.toBeUndefined();
  });

  it.each([
    ['starter_pack', STARTER_PACK_LIMIT],
    ['starter', STARTER_LIMIT],
    ['pro', PRO_LIMIT],
    ['business', BUSINESS_LIMIT],
  ])('should block at exactly the %s tier limit (%i/min)', async (_, limit) => {
    for (let i = 0; i < limit; i++) {
      await service.checkRateLimit(`user-${_}`, limit);
    }

    await expect(service.checkRateLimit(`user-${_}`, limit)).rejects.toThrow(
      HttpException,
    );
  });

  it('should skip rate limiting when limit is 0', async () => {
    for (let i = 0; i < 100; i++) {
      await expect(
        service.checkRateLimit('unpaid-user', UNPAID_LIMIT),
      ).resolves.toBeUndefined();
    }
  });
});
