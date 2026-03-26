export interface RateLimiter {
  checkRateLimit(userId: string, limit: number): Promise<void>;
}

export const RATE_LIMITER_TOKEN = 'RATE_LIMITER';
