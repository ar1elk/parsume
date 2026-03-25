import {
  HttpException,
  HttpStatus,
  Injectable,
  OnModuleDestroy,
} from '@nestjs/common';
import { RATE_LIMIT_EXCEEDED } from 'src/exceptions';
import { RATE_LIMITS_PER_MINUTE, PlanTier } from './plan.types';

const WINDOW_MS = 60_000;
const CLEANUP_INTERVAL_MS = 300_000; // 5 minutes

interface RateLimitEntry {
  timestamps: number[];
}

@Injectable()
export class RateLimitService implements OnModuleDestroy {
  // TODO: Replace in-memory Map with Redis for multi-instance scalability.
  // In-memory store loses state on restart and doesn't share across instances.
  // Use Redis ZRANGEBYSCORE with sliding window for distributed rate limiting.
  private readonly store = new Map<string, RateLimitEntry>();
  private readonly cleanupInterval: NodeJS.Timeout;

  constructor() {
    this.cleanupInterval = setInterval(
      () => this.cleanup(),
      CLEANUP_INTERVAL_MS,
    );
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupInterval);
  }

  checkRateLimit(userId: string, planTier: string): void {
    const limit = RATE_LIMITS_PER_MINUTE[planTier as PlanTier] ?? 0;
    if (limit === 0) return; // unpaid users are blocked elsewhere

    const now = Date.now();
    const entry = this.store.get(userId) ?? { timestamps: [] };

    // Remove timestamps outside the window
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

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      entry.timestamps = entry.timestamps.filter((t) => now - t < WINDOW_MS);
      if (entry.timestamps.length === 0) {
        this.store.delete(key);
      }
    }
  }
}
