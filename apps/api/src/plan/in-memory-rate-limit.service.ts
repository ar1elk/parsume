import {
  HttpException,
  HttpStatus,
  Injectable,
  OnModuleDestroy,
} from '@nestjs/common';
import { RATE_LIMIT_EXCEEDED } from 'src/exceptions';
import type { RateLimiter } from './rate-limit.interface';
import {
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_CLEANUP_INTERVAL_MS,
} from './rate-limit.constants';

interface RateLimitEntry {
  timestamps: number[];
}

@Injectable()
export class InMemoryRateLimitService implements RateLimiter, OnModuleDestroy {
  private readonly store = new Map<string, RateLimitEntry>();
  private readonly cleanupInterval: NodeJS.Timeout;

  constructor() {
    this.cleanupInterval = setInterval(
      () => this.cleanup(),
      RATE_LIMIT_CLEANUP_INTERVAL_MS,
    );
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupInterval);
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async checkRateLimit(userId: string, limit: number): Promise<void> {
    if (limit === 0) return;

    const now = Date.now();
    const entry = this.store.get(userId) ?? { timestamps: [] };

    entry.timestamps = entry.timestamps.filter(
      (t) => now - t < RATE_LIMIT_WINDOW_MS,
    );

    if (entry.timestamps.length >= limit) {
      throw new HttpException(
        `${RATE_LIMIT_EXCEEDED}. Maximum ${limit} requests per minute for your plan.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    entry.timestamps.push(now);
    this.store.set(userId, entry);
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      entry.timestamps = entry.timestamps.filter(
        (t) => now - t < RATE_LIMIT_WINDOW_MS,
      );
      if (entry.timestamps.length === 0) {
        this.store.delete(key);
      }
    }
  }
}
