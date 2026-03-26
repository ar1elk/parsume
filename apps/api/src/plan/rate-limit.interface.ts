export interface RateLimiter {
  checkRateLimit(userId: string, limit: number): Promise<void>;
}
