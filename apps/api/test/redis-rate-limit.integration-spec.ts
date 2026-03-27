/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/**
 * E2E integration test for Redis rate limiting.
 *
 * Spins up a real Redis Docker container, boots a NestJS app with:
 * - Real RedisRateLimitService (connected to the Docker Redis)
 * - Dummy AI service (no real AI calls)
 * - Dummy document service (no real PDF/DOCX parsing)
 * - Mock Supabase (returns a test user with starter_pack plan)
 *
 * Tests the complete HTTP flow: auth → plan guard → rate limit → response.
 */

// Polyfill DOMMatrix — required by pdfjs-dist which is transitively imported
// via DocumentService → pdf-parse. We never actually parse PDFs in this test
// (we inject a dummy document service), but the import chain triggers it.

(globalThis as Record<string, unknown>).DOMMatrix = class DOMMatrix {};

import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import Redis from 'ioredis';
import request from 'supertest';
import type { Server } from 'http';
import { execSync } from 'child_process';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiKeysService } from 'src/api-keys/api-keys.service';
import {
  AI_SERVICE_TOKEN,
  DOCUMENT_SERVICE_TOKEN,
  MAX_FILE_SIZE_BYTES_TOKEN,
  PDF_MIME_TYPE,
  REDIS_CLIENT_TOKEN,
  SUPABASE_CLIENT_TOKEN,
  TEXT_RESOLVER_TOKEN,
  THROTTLE_TTL_MS,
} from 'src/consts';
import { GlobalExceptionFilter } from 'src/filters/http-exception.filter';
import { PlanGuard } from 'src/plan/plan.guard';
import { PlanService } from 'src/plan/plan.service';
import { PlanTier, RATE_LIMITS_PER_MINUTE } from 'src/plan/plan.types';
import { RATE_LIMITER_TOKEN } from 'src/plan/rate-limit.constants';
import { RedisRateLimitService } from 'src/plan/redis-rate-limit.service';
import { UsageRollbackInterceptor } from 'src/plan/usage-rollback.interceptor';
import { HealthController } from 'src/health/health.controller';
import { ResumeController } from 'src/resume/resume.controller';
import { ResumeService } from 'src/resume/resume.service';
import { CustomThrottlerGuard } from 'src/throttler/custom-throttler.guard';
import { RATE_LIMIT_EXCEEDED } from 'src/exceptions';
import type { TextResolver } from 'src/types';

// ---------------------------------------------------------------------------
// Test constants
// ---------------------------------------------------------------------------

const REDIS_CONTAINER_NAME = 'cheetah-redis-rate-limit-e2e';
const REDIS_TEST_PORT = 6399;
const REDIS_TEST_URL = `redis://localhost:${REDIS_TEST_PORT}`;

const VALID_USER_ID = 'rate-limit-e2e-user-uuid';
const VALID_USER_EMAIL = 'ratelimit-e2e@example.com';
const VALID_JWT = 'valid-jwt-token';
const USAGE_LOG_ID = 'usage-log-uuid-rate-limit-e2e';
const TEST_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const TEST_FILE_FIELD_NAME = 'resume';

// Set very high to avoid IP throttle interference — we're testing per-user Redis rate limiting
const TEST_THROTTLE_LIMIT = 10_000;

const DUMMY_PARSE_RESULT = {
  name: 'Jane Doe',
  email: 'jane@example.com',
  experience: [],
  skills: [],
};

// Use starter_pack tier — has the smallest rate limit (10 req/min)
const TEST_PLAN_TIER = PlanTier.STARTER_PACK;
const TEST_RATE_LIMIT = RATE_LIMITS_PER_MINUTE[TEST_PLAN_TIER]; // 10

// ---------------------------------------------------------------------------
// Docker helpers — start/stop a disposable Redis container
// ---------------------------------------------------------------------------

function startRedisContainer(): void {
  try {
    execSync(
      `docker run -d --name ${REDIS_CONTAINER_NAME} -p ${REDIS_TEST_PORT}:6379 redis:7-alpine`,
      { stdio: 'pipe' },
    );
  } catch {
    // Container may already exist from a prior failed run — just restart it
    execSync(`docker start ${REDIS_CONTAINER_NAME}`, { stdio: 'pipe' });
  }
}

function stopRedisContainer(): void {
  try {
    execSync(`docker rm -f ${REDIS_CONTAINER_NAME}`, { stdio: 'pipe' });
  } catch {
    // Ignore — container may not exist
  }
}

function waitForRedis(url: string, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const tryConnect = () => {
      const client = new Redis(url, {
        maxRetriesPerRequest: 1,
        lazyConnect: true,
        connectTimeout: 1000,
      });
      client
        .connect()
        .then(() => client.ping())
        .then(() => {
          void client.quit();
          resolve();
        })
        .catch(() => {
          void client.quit().catch(() => {});
          if (Date.now() > deadline) {
            reject(new Error(`Redis not ready after ${timeoutMs}ms`));
          } else {
            setTimeout(tryConnect, 200);
          }
        });
    };
    tryConnect();
  });
}

// ---------------------------------------------------------------------------
// Mock factories — dummy services that bypass AI and PDF parsing
// ---------------------------------------------------------------------------

function createMockSupabaseClient() {
  const getUserFn = jest.fn().mockResolvedValue({
    data: { user: { id: VALID_USER_ID, email: VALID_USER_EMAIL } },
    error: null,
  });

  const rpcFn = jest
    .fn()
    .mockResolvedValue({ data: USAGE_LOG_ID, error: null });

  const selectChain = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({
      data: {
        user_id: VALID_USER_ID,
        plan_tier: TEST_PLAN_TIER,
        requests_per_month: 0,
        total_requests: 50,
      },
      error: null,
    }),
  };

  return {
    auth: { getUser: getUserFn },
    rpc: rpcFn,
    from: jest.fn().mockReturnValue(selectChain),
  };
}

function createDummyAIService() {
  return {
    completeJSON: jest.fn().mockResolvedValue(DUMMY_PARSE_RESULT),
  };
}

function createDummyDocumentService() {
  return {
    extractText: jest.fn().mockResolvedValue('Jane Doe\nSenior Engineer'),
  };
}

function createDummyTextResolver(): TextResolver {
  return {
    [PDF_MIME_TYPE]: jest.fn().mockResolvedValue('Jane Doe\nSenior Engineer'),
  };
}

function createMockApiKeysService() {
  return {
    validateKey: jest.fn().mockResolvedValue(null),
    generateKey: jest.fn(),
    listKeys: jest.fn(),
    revokeKey: jest.fn(),
  };
}

// ---------------------------------------------------------------------------
// App builder — real Redis, everything else mocked/dummy
// ---------------------------------------------------------------------------

async function buildApp(
  redis: Redis,
): Promise<{ app: INestApplication; server: Server }> {
  const moduleRef = await Test.createTestingModule({
    imports: [
      ThrottlerModule.forRoot({
        throttlers: [{ ttl: THROTTLE_TTL_MS, limit: TEST_THROTTLE_LIMIT }],
      }),
    ],
    controllers: [ResumeController, HealthController],
    providers: [
      ResumeService,
      PlanService,
      { provide: SUPABASE_CLIENT_TOKEN, useValue: createMockSupabaseClient() },
      { provide: AI_SERVICE_TOKEN, useValue: createDummyAIService() },
      {
        provide: DOCUMENT_SERVICE_TOKEN,
        useValue: createDummyDocumentService(),
      },
      {
        provide: MAX_FILE_SIZE_BYTES_TOKEN,
        useValue: TEST_MAX_FILE_SIZE_BYTES,
      },
      { provide: TEXT_RESOLVER_TOKEN, useValue: createDummyTextResolver() },
      { provide: ApiKeysService, useValue: createMockApiKeysService() },
      { provide: REDIS_CLIENT_TOKEN, useValue: redis },
      {
        provide: RATE_LIMITER_TOKEN,
        useFactory: (redisClient: Redis) =>
          new RedisRateLimitService(redisClient),
        inject: [REDIS_CLIENT_TOKEN],
      },
      { provide: APP_GUARD, useClass: CustomThrottlerGuard },
      { provide: APP_GUARD, useClass: AuthGuard },
      { provide: APP_GUARD, useClass: PlanGuard },
      { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
    ],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.init();

  return { app, server: app.getHttpServer() as Server };
}

// ===========================================================================
// Redis Rate Limiting — Full E2E Integration Tests
// ===========================================================================

describe('Redis Rate Limiting (E2E with Docker Redis)', () => {
  let redis: Redis;
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    // Clean up any leftover container, then start fresh
    stopRedisContainer();
    startRedisContainer();
    await waitForRedis(REDIS_TEST_URL, 15_000);

    // Connect Redis client for the app
    redis = new Redis(REDIS_TEST_URL, { maxRetriesPerRequest: 3 });
    await redis.ping();

    // Build NestJS app with real Redis rate limiting
    const built = await buildApp(redis);
    app = built.app;
    server = built.server;
  }, 30_000);

  afterEach(async () => {
    // Clear all rate limit keys between tests
    const keys = await redis.keys('rate_limit:*');
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  });

  afterAll(async () => {
    await app?.close();
    await redis?.quit();
    stopRedisContainer();
  }, 15_000);

  // -------------------------------------------------------------------------
  // Helper: authenticated POST /resume/parse with a fake PDF
  // -------------------------------------------------------------------------

  function postParse() {
    return request(server)
      .post('/resume/parse')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, Buffer.from('fake-pdf'), {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      });
  }

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------

  it('should allow a single request and return 200', async () => {
    const res = await postParse();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject(DUMMY_PARSE_RESULT);
  });

  it(`should allow exactly ${TEST_RATE_LIMIT} requests in the window`, async () => {
    for (let i = 0; i < TEST_RATE_LIMIT; i++) {
      const res = await postParse();
      expect(res.status).toBe(200);
    }
  });

  it('should return 429 when rate limit is exceeded', async () => {
    // Fill the rate limit window
    for (let i = 0; i < TEST_RATE_LIMIT; i++) {
      await postParse();
    }

    // The next request should be blocked
    const res = await postParse();
    expect(res.status).toBe(429);
    expect(res.body.message).toContain(RATE_LIMIT_EXCEEDED);
    expect(res.body.message).toContain(`${TEST_RATE_LIMIT}`);
  });

  it('should not count rejected requests in the sorted set', async () => {
    // Fill the rate limit
    for (let i = 0; i < TEST_RATE_LIMIT; i++) {
      await postParse();
    }

    // Fire extra requests that should all be rejected
    const extraRequests = 3;
    for (let i = 0; i < extraRequests; i++) {
      const res = await postParse();
      expect(res.status).toBe(429);
    }

    // Only TEST_RATE_LIMIT entries should be in the sorted set
    const count = await redis.zcard(`rate_limit:${VALID_USER_ID}`);
    expect(count).toBe(TEST_RATE_LIMIT);
  });

  it('should set TTL on the rate limit key', async () => {
    await postParse();

    const ttl = await redis.ttl(`rate_limit:${VALID_USER_ID}`);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(120);
  });

  it('should use rate_limit:{userId} key format', async () => {
    await postParse();

    const keys = await redis.keys('rate_limit:*');
    expect(keys).toContain(`rate_limit:${VALID_USER_ID}`);
  });

  it('should store entries as timestamp:uuid scored by timestamp', async () => {
    const before = Date.now();
    await postParse();
    const after = Date.now();

    const members = await redis.zrange(
      `rate_limit:${VALID_USER_ID}`,
      0,
      -1,
      'WITHSCORES',
    );
    expect(members.length).toBe(2); // [member, score]

    const score = Number(members[1]);
    expect(score).toBeGreaterThanOrEqual(before);
    expect(score).toBeLessThanOrEqual(after);

    // Member format: "timestamp:uuid"
    expect(members[0]).toMatch(/^\d+:[0-9a-f-]{36}$/);
  });

  it('should return proper error response format on 429', async () => {
    for (let i = 0; i < TEST_RATE_LIMIT; i++) {
      await postParse();
    }

    const res = await postParse();
    expect(res.status).toBe(429);
    expect(res.body).toMatchObject({
      statusCode: 429,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      message: expect.stringContaining(RATE_LIMIT_EXCEEDED),
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      timestamp: expect.any(String),
    });
  });

  it('should allow requests again after the rate limit key is cleared', async () => {
    // Fill the rate limit
    for (let i = 0; i < TEST_RATE_LIMIT; i++) {
      await postParse();
    }

    // Confirm blocked
    const blocked = await postParse();
    expect(blocked.status).toBe(429);

    // Simulate window expiry by deleting the key
    await redis.del(`rate_limit:${VALID_USER_ID}`);

    // Should be allowed again
    const allowed = await postParse();
    expect(allowed.status).toBe(200);
    expect(allowed.body).toMatchObject(DUMMY_PARSE_RESULT);
  });

  it('should not create rate limit keys for unauthenticated requests', async () => {
    // Request without auth header
    const res = await request(server)
      .post('/resume/parse')
      .attach(TEST_FILE_FIELD_NAME, Buffer.from('fake-pdf'), {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      });

    expect(res.status).toBe(401);

    // No rate limit keys should exist
    const keys = await redis.keys('rate_limit:*');
    expect(keys.length).toBe(0);
  });

  it('should not rate limit public endpoints (health check)', async () => {
    // Health endpoint is public — should never hit rate limiter
    const res = await request(server).get('/health');
    expect(res.status).toBe(200);

    // No rate limit keys should exist
    const keys = await redis.keys('rate_limit:*');
    expect(keys.length).toBe(0);
  });
});
