export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_CLEANUP_INTERVAL_MS = 300_000; // 5 minutes
export const REDIS_RATE_LIMIT_KEY_PREFIX = 'rate_limit:';
export const REDIS_RATE_LIMIT_KEY_TTL_SECONDS = 120; // 2 minutes — covers window + buffer
export const REDIS_MAX_RETRIES_PER_REQUEST = 3;

export const RATE_LIMITER_TOKEN = 'RATE_LIMITER';
