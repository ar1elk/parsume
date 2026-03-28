import { RATE_LIMIT_EXCEEDED } from 'src/exceptions';

export function rateLimitExceededMessage(limit: number): string {
  return `${RATE_LIMIT_EXCEEDED}. Maximum ${limit} requests per minute for your plan.`;
}
