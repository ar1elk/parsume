import { randomUUID } from 'crypto';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import type Redis from 'ioredis';
import type { RateLimiter } from './rate-limit.interface';
import {
  RATE_LIMIT_WINDOW_MS,
  REDIS_RATE_LIMIT_KEY_PREFIX,
  REDIS_RATE_LIMIT_KEY_TTL_SECONDS,
} from './rate-limit.constants';
import { rateLimitExceededMessage } from './rate-limit.utils';

/**
 * Lua script for atomic sliding window rate limiting.
 * Prunes old entries, checks the count, and only adds the new entry
 * if the limit has not been reached. Returns the current count.
 *
 * KEYS[1] = rate_limit:{userId}
 * ARGV[1] = windowStart (oldest allowed timestamp)
 * ARGV[2] = now (current timestamp, used as score)
 * ARGV[3] = member (unique identifier for this request)
 * ARGV[4] = limit (max requests per window)
 * ARGV[5] = ttl (key expiry in seconds)
 *
 * Returns: count after pruning (before adding). If count < limit, the member is added.
 */
const SLIDING_WINDOW_LUA = `
  redis.call('ZREMRANGEBYSCORE', KEYS[1], 0, ARGV[1])
  local count = redis.call('ZCARD', KEYS[1])
  if count < tonumber(ARGV[4]) then
    redis.call('ZADD', KEYS[1], ARGV[2], ARGV[3])
  end
  redis.call('EXPIRE', KEYS[1], ARGV[5])
  return count
`;

@Injectable()
export class RedisRateLimitService implements RateLimiter {
  private readonly logger = new Logger(RedisRateLimitService.name);

  constructor(private readonly redis: Redis) {}

  /**
   * Redis sliding window using sorted sets + Lua script.
   * The Lua script runs atomically: prune → count → conditionally add → set TTL.
   * If the count is at or above the limit, the member is NOT added.
   */
  async checkRateLimit(userId: string, limit: number): Promise<void> {
    if (limit === 0) return;

    const key = `${REDIS_RATE_LIMIT_KEY_PREFIX}${userId}`;
    const now = Date.now();
    const windowStart = now - RATE_LIMIT_WINDOW_MS;
    const member = `${now}:${randomUUID()}`;

    let count: number;
    try {
      count = (await this.redis.eval(
        SLIDING_WINDOW_LUA,
        1,
        key,
        windowStart,
        now,
        member,
        limit,
        REDIS_RATE_LIMIT_KEY_TTL_SECONDS,
      )) as number;
    } catch (err) {
      this.logger.error(
        'Redis rate limit check failed — allowing request (fail-open)',
        err,
      );
      return;
    }

    if (count >= limit) {
      throw new HttpException(
        rateLimitExceededMessage(limit),
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
