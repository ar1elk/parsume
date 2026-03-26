import { HttpException, HttpStatus } from '@nestjs/common';
import {
  STARTER_PACK_LIMIT,
  STARTER_LIMIT,
  PRO_LIMIT,
  BUSINESS_LIMIT,
  UNPAID_LIMIT,
} from './rate-limit.test-constants';
import { rateLimitExceededMessage } from './rate-limit.utils';
import { RedisRateLimitService } from './redis-rate-limit.service';

interface MockRedis {
  eval: jest.Mock;
}

describe('RedisRateLimitService', () => {
  let service: RedisRateLimitService;
  let mockRedis: MockRedis;

  beforeEach(() => {
    mockRedis = {
      eval: jest.fn(),
    };

    service = new RedisRateLimitService(mockRedis as unknown as never);
  });

  it('should allow requests when Lua script returns count below limit', async () => {
    mockRedis.eval.mockResolvedValue(5);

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
    mockRedis.eval.mockResolvedValue(limit);

    await expect(service.checkRateLimit('user-1', limit)).rejects.toThrow(
      new HttpException(
        rateLimitExceededMessage(limit),
        HttpStatus.TOO_MANY_REQUESTS,
      ),
    );
  });

  it('should allow request when Redis throws (fail-open)', async () => {
    mockRedis.eval.mockRejectedValue(new Error('Connection refused'));

    await expect(
      service.checkRateLimit('user-1', STARTER_PACK_LIMIT),
    ).resolves.toBeUndefined();
  });

  it('should skip rate limiting when limit is 0 even with Redis', async () => {
    await expect(
      service.checkRateLimit('unpaid-user', UNPAID_LIMIT),
    ).resolves.toBeUndefined();

    expect(mockRedis.eval).not.toHaveBeenCalled();
  });
});
