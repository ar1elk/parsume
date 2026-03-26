import { HttpException, HttpStatus } from '@nestjs/common';
import { RedisRateLimitService } from './redis-rate-limit.service';
import { RATE_LIMITS_PER_MINUTE, PlanTier } from './plan.types';
import { RATE_LIMIT_EXCEEDED } from 'src/exceptions';

const STARTER_PACK_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER_PACK];
const STARTER_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER];
const PRO_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.PRO];
const BUSINESS_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.BUSINESS];
const UNPAID_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.UNPAID];

interface MockPipeline {
  zremrangebyscore: jest.Mock;
  zcard: jest.Mock;
  zadd: jest.Mock;
  expire: jest.Mock;
  exec: jest.Mock;
}

interface MockRedis {
  multi: jest.Mock;
  zremrangebyscore: jest.Mock;
}

describe('RedisRateLimitService', () => {
  let service: RedisRateLimitService;
  let mockRedis: MockRedis;
  let mockPipeline: MockPipeline;

  beforeEach(() => {
    mockPipeline = {
      zremrangebyscore: jest.fn().mockReturnThis(),
      zcard: jest.fn().mockReturnThis(),
      zadd: jest.fn().mockReturnThis(),
      expire: jest.fn().mockReturnThis(),
      exec: jest.fn(),
    };

    mockRedis = {
      multi: jest.fn().mockReturnValue(mockPipeline),
      zremrangebyscore: jest.fn(),
    };

    service = new RedisRateLimitService(mockRedis as unknown as never);
  });

  it('should allow requests when Redis count is below limit', async () => {
    mockPipeline.exec.mockResolvedValue([
      [null, 0],
      [null, 5],
      [null, 1],
      [null, 1],
    ]);

    await expect(
      service.checkRateLimit('user-1', STARTER_PACK_LIMIT),
    ).resolves.toBeUndefined();
  });

  it.each([
    ['starter_pack', STARTER_PACK_LIMIT],
    ['starter', STARTER_LIMIT],
    ['pro', PRO_LIMIT],
    ['business', BUSINESS_LIMIT],
  ])('should block at exactly the %s tier limit (%i/min)', async (_, limit) => {
    mockPipeline.exec.mockResolvedValue([
      [null, 0],
      [null, limit],
      [null, 1],
      [null, 1],
    ]);

    await expect(service.checkRateLimit('user-1', limit)).rejects.toThrow(
      new HttpException(
        `${RATE_LIMIT_EXCEEDED}. Maximum ${limit} requests per minute for your plan.`,
        HttpStatus.TOO_MANY_REQUESTS,
      ),
    );
  });

  it('should allow request when Redis pipeline fails (fail-open)', async () => {
    mockPipeline.exec.mockResolvedValue(null);

    await expect(
      service.checkRateLimit('user-1', STARTER_PACK_LIMIT),
    ).resolves.toBeUndefined();
  });

  it('should skip rate limiting when limit is 0 even with Redis', async () => {
    await expect(
      service.checkRateLimit('unpaid-user', UNPAID_LIMIT),
    ).resolves.toBeUndefined();

    expect(mockRedis.multi).not.toHaveBeenCalled();
  });
});
