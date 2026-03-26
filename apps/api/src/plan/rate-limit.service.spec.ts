import { HttpException, HttpStatus } from '@nestjs/common';
import { RateLimitService } from './rate-limit.service';
import { RATE_LIMITS_PER_MINUTE, PlanTier } from './plan.types';
import { RATE_LIMIT_EXCEEDED } from 'src/exceptions';

const STARTER_PACK_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER_PACK];
const STARTER_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.STARTER];
const UNPAID_LIMIT = RATE_LIMITS_PER_MINUTE[PlanTier.UNPAID];

describe('RateLimitService (in-memory fallback)', () => {
  let service: RateLimitService;

  beforeEach(() => {
    service = new RateLimitService(null);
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

  it('should enforce different limits per tier', async () => {
    for (let i = 0; i < STARTER_PACK_LIMIT; i++) {
      await service.checkRateLimit('sp-user', STARTER_PACK_LIMIT);
    }

    await expect(
      service.checkRateLimit('sp-user', STARTER_PACK_LIMIT),
    ).rejects.toThrow();

    for (let i = 0; i < STARTER_LIMIT; i++) {
      await expect(
        service.checkRateLimit('starter-user', STARTER_LIMIT),
      ).resolves.toBeUndefined();
    }

    await expect(
      service.checkRateLimit('starter-user', STARTER_LIMIT),
    ).rejects.toThrow();
  });

  it('should skip rate limiting when limit is 0', async () => {
    for (let i = 0; i < 100; i++) {
      await expect(
        service.checkRateLimit('unpaid-user', UNPAID_LIMIT),
      ).resolves.toBeUndefined();
    }
  });
});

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

describe('RateLimitService (Redis)', () => {
  let service: RateLimitService;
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

    service = new RateLimitService(mockRedis as unknown as never);
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('should allow requests when Redis count is below limit', async () => {
    mockPipeline.exec.mockResolvedValue([
      [null, 0], // zremrangebyscore
      [null, 5], // zcard — 5 requests, under limit of 10
      [null, 1], // zadd
      [null, 1], // expire
    ]);

    await expect(
      service.checkRateLimit('user-1', STARTER_PACK_LIMIT),
    ).resolves.toBeUndefined();
  });

  it('should block when Redis count reaches the limit', async () => {
    mockPipeline.exec.mockResolvedValue([
      [null, 0], // zremrangebyscore
      [null, STARTER_PACK_LIMIT], // zcard — at limit
      [null, 1], // zadd
      [null, 1], // expire
    ]);

    await expect(
      service.checkRateLimit('user-1', STARTER_PACK_LIMIT),
    ).rejects.toThrow(
      new HttpException(
        `${RATE_LIMIT_EXCEEDED}. Maximum ${STARTER_PACK_LIMIT} requests per minute for your plan.`,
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
