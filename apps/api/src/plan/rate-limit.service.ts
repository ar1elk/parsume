import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT_TOKEN } from 'src/consts';
import { RATE_LIMIT_EXCEEDED } from 'src/exceptions';
import { RATE_LIMITS_PER_MINUTE, PlanTier } from './plan.types';

const WINDOW_MS = 60_000;
const CLEANUP_INTERVAL_MS = 300_000; // 5 minutes
const REDIS_KEY_PREFIX = 'rate_limit:';
const REDIS_KEY_TTL_SECONDS = 120; // 2 minutes — enough to cover the window + buffer

interface RateLimitEntry {
  timestamps: number[];
}

@Injectable()
export class RateLimitService implements OnModuleDestroy {
  private readonly logger = new Logger(RateLimitService.name);

  // In-memory fallback when Redis is not configured
  private readonly store = new Map<string, RateLimitEntry>();
  private readonly cleanupInterval: NodeJS.Timeout;

  constructor(
    @Optional()
    @Inject(REDIS_CLIENT_TOKEN)
    private readonly redis: Redis | null,
  ) {
    if (this.redis) {
      this.logger.log('Using Redis for rate limiting');
    } else {
      this.logger.warn(
        'REDIS_URL not configured — using in-memory rate limiting (not suitable for multi-instance)',
      );
    }

    this.cleanupInterval = setInterval(
      () => this.cleanupMemory(),
      CLEANUP_INTERVAL_MS,
    );
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupInterval);
  }

  async checkRateLimit(userId: string, planTier: string): Promise<void> {
    const limit = RATE_LIMITS_PER_MINUTE[planTier as PlanTier] ?? 0;
    if (limit === 0) return;

    if (this.redis) {
      await this.checkWithRedis(userId, limit);
    } else {
      this.checkWithMemory(userId, limit);
    }
  }

  /**
   * Redis sliding window using sorted sets.
   * Each request adds a timestamped member. Old members are pruned.
   * ZCARD gives the current count within the window.
   */
  private async checkWithRedis(userId: string, limit: number): Promise<void> {
    const key = `${REDIS_KEY_PREFIX}${userId}`;
    const now = Date.now();
    const windowStart = now - WINDOW_MS;

    const pipeline = this.redis!.multi();
    // Remove entries outside the window
    pipeline.zremrangebyscore(key, 0, windowStart);
    // Count entries in the window
    pipeline.zcard(key);
    // Add current request (use timestamp as score, unique member with random suffix)
    pipeline.zadd(key, now, `${now}:${Math.random()}`);
    // Set TTL so keys auto-expire
    pipeline.expire(key, REDIS_KEY_TTL_SECONDS);

    const results = await pipeline.exec();
    if (!results) {
      // Pipeline failed — fall through (allow request rather than block incorrectly)
      return;
    }

    // results[1] is the ZCARD result: [error, count]
    const count = results[1][1] as number;

    if (count >= limit) {
      // Remove the member we just added since the request is rejected
      void this.redis!.zremrangebyscore(key, now, now + 1);
      throw new HttpException(
        `${RATE_LIMIT_EXCEEDED}. Maximum ${limit} requests per minute for your plan.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private checkWithMemory(userId: string, limit: number): void {
    const now = Date.now();
    const entry = this.store.get(userId) ?? { timestamps: [] };

    entry.timestamps = entry.timestamps.filter((t) => now - t < WINDOW_MS);

    if (entry.timestamps.length >= limit) {
      throw new HttpException(
        `${RATE_LIMIT_EXCEEDED}. Maximum ${limit} requests per minute for your plan.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    entry.timestamps.push(now);
    this.store.set(userId, entry);
  }

  private cleanupMemory(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      entry.timestamps = entry.timestamps.filter((t) => now - t < WINDOW_MS);
      if (entry.timestamps.length === 0) {
        this.store.delete(key);
      }
    }
  }
}
