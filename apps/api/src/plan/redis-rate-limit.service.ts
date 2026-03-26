import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT_TOKEN } from 'src/consts';
import { RATE_LIMIT_EXCEEDED } from 'src/exceptions';
import type { RateLimiter } from './rate-limit.interface';
import {
  RATE_LIMIT_WINDOW_MS,
  REDIS_RATE_LIMIT_KEY_PREFIX,
  REDIS_RATE_LIMIT_KEY_TTL_SECONDS,
} from './rate-limit.constants';

@Injectable()
export class RedisRateLimitService implements RateLimiter {
  private readonly logger = new Logger(RedisRateLimitService.name);

  constructor(
    @Inject(REDIS_CLIENT_TOKEN)
    private readonly redis: Redis,
  ) {}

  /**
   * Redis sliding window using sorted sets.
   * Each request adds a timestamped member. Old members are pruned.
   * ZCARD gives the current count within the window.
   */
  async checkRateLimit(userId: string, limit: number): Promise<void> {
    if (limit === 0) return;

    const key = `${REDIS_RATE_LIMIT_KEY_PREFIX}${userId}`;
    const now = Date.now();
    const windowStart = now - RATE_LIMIT_WINDOW_MS;

    const pipeline = this.redis.multi();
    pipeline.zremrangebyscore(key, 0, windowStart);
    pipeline.zcard(key);
    pipeline.zadd(key, now, `${now}:${Math.random()}`);
    pipeline.expire(key, REDIS_RATE_LIMIT_KEY_TTL_SECONDS);

    const results = await pipeline.exec();
    if (!results) {
      this.logger.error(
        'Redis pipeline returned null — allowing request (fail-open)',
      );
      return;
    }

    const count = results[1][1] as number;

    if (count >= limit) {
      void this.redis.zremrangebyscore(key, now, now + 1);
      throw new HttpException(
        `${RATE_LIMIT_EXCEEDED}. Maximum ${limit} requests per minute for your plan.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
