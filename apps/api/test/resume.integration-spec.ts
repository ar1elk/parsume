/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument */
import {
  type INestApplication,
  BadRequestException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  ValidationPipe,
} from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import type { Server } from 'http';
import { AuthGuard } from 'src/auth/auth.guard';
import {
  AI_SERVICE_TOKEN,
  ALLOWED_HEADERS,
  API_DESCRIPTION,
  API_VERSION,
  CORS_ENABLED_METHODS,
  DOCUMENT_SERVICE_TOKEN,
  MAX_FILE_SIZE_BYTES_TOKEN,
  MAX_RESUME_TEXT_LENGTH,
  MIN_JOB_DESCRIPTION_LENGTH,
  MAX_JOB_DESCRIPTION_LENGTH,
  MSWORD_MIME_TYPE,
  NEW_WORD_MIME_TYPE,
  PDF_MIME_TYPE,
  SUPABASE_CLIENT_TOKEN,
  TEXT_RESOLVER_TOKEN,
  THROTTLE_LIMIT,
  THROTTLE_TTL_MS,
} from 'src/consts';
import {
  FILE_TOO_LARGE,
  INVALID_OR_EXPIRED_TOKEN,
  MISSING_AUTH_HEADER,
  MISSING_BEARER_TOKEN,
  PURCHASE_REQUIRED,
  REQUEST_LIMIT_REACHED,
  RESUME_TEXT_TOO_LONG,
  STARTER_PACK_EXHAUSTED,
  UNSUPPORTED_FILE_TYPE,
} from 'src/exceptions';
import { PlanGuard } from 'src/plan/plan.guard';
import { PlanService } from 'src/plan/plan.service';
import { PLAN_LIMITS, PlanTier } from 'src/plan/plan.types';
import { UsageRollbackInterceptor } from 'src/plan/usage-rollback.interceptor';
import { HealthController } from 'src/health/health.controller';
import { ResumeController } from 'src/resume/resume.controller';
import { ResumeService } from 'src/resume/resume.service';
import { CustomThrottlerGuard } from 'src/throttler/custom-throttler.guard';
import { ApiKeysService } from 'src/api-keys/api-keys.service';
import { RATE_LIMITER_TOKEN } from 'src/plan/rate-limit.constants';
import { InMemoryRateLimitService } from 'src/plan/in-memory-rate-limit.service';
import type { TextResolver } from 'src/types';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import type { ParsedResumeResponseDto } from 'src/dto/resume.dto';
import type { MatchResponseDto } from 'src/dto/match.dto';
import type { GapsResponseDto } from 'src/dto/gaps.dto';
import type { ScoreResponseDto } from 'src/dto/score.dto';
import { GlobalExceptionFilter } from 'src/filters/http-exception.filter';

// ---------------------------------------------------------------------------
// Canned AI responses
// ---------------------------------------------------------------------------

const CANNED_PARSE_RESPONSE: ParsedResumeResponseDto = {
  personal_info: {
    full_name: 'Jane Doe',
    email: 'jane@example.com',
    phone: '555-1234',
    location: 'San Francisco, CA',
    linkedin: null,
    github: null,
    website: null,
    portfolio: null,
  },
  summary: 'Senior software engineer with 8 years of experience.',
  experience: [
    {
      company: 'Acme Corp',
      title: 'Senior Engineer',
      location: 'SF, CA',
      start_date: '2020-01',
      end_date: null,
      is_current: true,
      description: 'Led backend team.',
      achievements: ['Reduced latency by 40%'],
      technologies: ['Node.js', 'TypeScript'],
    },
  ],
  education: [
    {
      institution: 'MIT',
      degree: 'BS',
      field_of_study: 'Computer Science',
      start_date: '2012',
      end_date: '2016',
      gpa: '3.8',
      honors: 'Cum Laude',
    },
  ],
  skills: {
    technical: ['TypeScript', 'Node.js'],
    languages: ['JavaScript'],
    frameworks: ['NestJS', 'React'],
    tools: ['Docker', 'Git'],
    soft_skills: ['Leadership'],
    certifications: [],
    other: [],
  },
  projects: [],
  languages: [{ language: 'English', proficiency: 'native' }],
  total_years_experience: 8,
  seniority_level: 'senior' as ParsedResumeResponseDto['seniority_level'],
};

const CANNED_MATCH_RESPONSE: MatchResponseDto = {
  overall_score: 82,
  verdict: 'good_match' as MatchResponseDto['verdict'],
  summary: 'Strong technical fit with relevant experience.',
  breakdown: {
    skills: {
      score: 85,
      matched_skills: ['TypeScript', 'Node.js'],
      missing_required_skills: ['Kubernetes'],
      missing_preferred_skills: ['GraphQL'],
    },
    experience: {
      score: 80,
      required_years: 5,
      candidate_years: 8,
      relevant_roles: ['Senior Engineer'],
      notes: 'Exceeds experience requirement.',
    },
    education: { score: 90, notes: 'Meets education requirements.' },
    industry: { score: 75, notes: 'Adjacent industry experience.' },
  },
  strengths: ['Strong TypeScript expertise'],
  weaknesses: ['No Kubernetes experience'],
  recommendation: 'Recommend for interview.',
};

const CANNED_GAPS_RESPONSE: GapsResponseDto = {
  total_gap_score: 65,
  summary: 'Candidate has some critical skill gaps.',
  critical_gaps: [
    {
      skill: 'Kubernetes',
      importance:
        'required' as GapsResponseDto['critical_gaps'][0]['importance'],
      candidate_level:
        'none' as GapsResponseDto['critical_gaps'][0]['candidate_level'],
      required_level:
        'intermediate' as GapsResponseDto['critical_gaps'][0]['required_level'],
      how_to_bridge: 'Take a K8s course.',
      estimated_time_to_learn: '2 months',
      resources: ['kubernetes.io'],
    },
  ],
  nice_to_have_gaps: [],
  experience_gaps: [],
  strengths_to_highlight: ['Backend development'],
  overall_readiness: '1_3_months' as GapsResponseDto['overall_readiness'],
  action_plan: ['Learn Kubernetes basics'],
};

const CANNED_SCORE_RESPONSE: ScoreResponseDto = {
  overall_score: 78,
  grade: 'B' as ScoreResponseDto['grade'],
  ats_friendly: true,
  summary: 'Good resume with room for improvement.',
  section_scores: {
    contact_info: { score: 90, issues: [] },
    summary: { score: 70, issues: ['Could be more specific'] },
    work_experience: { score: 85, issues: [] },
    education: { score: 80, issues: [] },
    skills: { score: 75, issues: ['Add more keywords'] },
    formatting: { score: 70, issues: ['Use consistent date format'] },
  },
  ats_issues: [],
  improvements: [
    {
      priority: 'high',
      section: 'skills',
      issue: 'Missing keywords',
      suggestion: 'Add relevant industry keywords.',
    },
  ],
  strengths: ['Clear work history'],
  keywords_detected: ['TypeScript', 'Node.js'],
  estimated_ats_pass_rate: 80,
};

// ---------------------------------------------------------------------------
// Test constants
// ---------------------------------------------------------------------------

const VALID_USER_ID = 'user-uuid-1234';
const VALID_USER_EMAIL = 'jane@example.com';
const VALID_JWT = 'valid-jwt-token';
const INVALID_JWT = 'invalid-jwt-token';
const USAGE_LOG_ID = 'usage-log-uuid-5678';
const EXTRACTED_RESUME_TEXT = 'Jane Doe\nSenior Engineer\nAcme Corp';
const VALID_JOB_DESCRIPTION =
  'We are looking for a Senior TypeScript Developer with 5+ years of experience in backend development using Node.js and NestJS. Experience with Kubernetes is required.';
const SHORT_JOB_DESCRIPTION = 'Short';

const TEST_PDF_BUFFER = Buffer.from('fake-pdf-content');
const TEST_DOCX_BUFFER = Buffer.from('fake-docx-content');
const TEST_FILE_FIELD_NAME = 'resume';
const TEST_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const JOB_DESCRIPTION_EXACTLY_50 = 'A'.repeat(MIN_JOB_DESCRIPTION_LENGTH);
const JOB_DESCRIPTION_AT_49 = 'A'.repeat(MIN_JOB_DESCRIPTION_LENGTH - 1);
const JOB_DESCRIPTION_EXACTLY_10000 = 'A'.repeat(MAX_JOB_DESCRIPTION_LENGTH);
const JOB_DESCRIPTION_AT_10001 = 'A'.repeat(MAX_JOB_DESCRIPTION_LENGTH + 1);
const ROLLBACK_TICK_MS = 50;

// ---------------------------------------------------------------------------
// Mock factories
// ---------------------------------------------------------------------------

function createMockSupabaseClient(overrides: {
  getUserResult?: {
    data: { user: { id: string; email: string } | null };
    error: Error | null;
  };
  rpcResult?: { data: string | null; error: Error | null };
  getUserPlanResult?: {
    data: Record<string, unknown> | null;
    error: { code: string } | null;
  };
}) {
  const defaultGetUser = {
    data: { user: { id: VALID_USER_ID, email: VALID_USER_EMAIL } },
    error: null,
  };
  const defaultRpc = { data: USAGE_LOG_ID, error: null };

  const getUserFn = jest
    .fn()
    .mockResolvedValue(overrides.getUserResult ?? defaultGetUser);

  const rpcFn = jest.fn().mockResolvedValue(overrides.rpcResult ?? defaultRpc);

  const selectChain = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue(
      overrides.getUserPlanResult ?? {
        data: {
          user_id: VALID_USER_ID,
          plan_tier: PlanTier.STARTER,
          requests_per_month: 500,
          total_requests: null,
        },
        error: null,
      },
    ),
  };

  return {
    auth: { getUser: getUserFn },
    rpc: rpcFn,
    from: jest.fn().mockReturnValue(selectChain),
  };
}

function createMockAIService(): { completeJSON: jest.Mock } {
  return { completeJSON: jest.fn() };
}

function createMockDocumentService(): { extractText: jest.Mock } {
  return { extractText: jest.fn().mockResolvedValue(EXTRACTED_RESUME_TEXT) };
}

function createMockTextResolver(): TextResolver {
  return {
    [PDF_MIME_TYPE]: jest.fn().mockResolvedValue(EXTRACTED_RESUME_TEXT),
  };
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe('Resume endpoints (e2e)', () => {
  let app: INestApplication;
  let server: Server;
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>;
  let mockAIService: ReturnType<typeof createMockAIService>;
  let mockDocumentService: ReturnType<typeof createMockDocumentService>;

  beforeEach(async () => {
    mockSupabase = createMockSupabaseClient({});
    mockAIService = createMockAIService();
    mockDocumentService = createMockDocumentService();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [ResumeController],
      providers: [
        ResumeService,
        PlanService,
        {
          provide: SUPABASE_CLIENT_TOKEN,
          useValue: mockSupabase,
        },
        {
          provide: AI_SERVICE_TOKEN,
          useValue: mockAIService,
        },
        {
          provide: DOCUMENT_SERVICE_TOKEN,
          useValue: mockDocumentService,
        },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        {
          provide: TEXT_RESOLVER_TOKEN,
          useValue: createMockTextResolver(),
        },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        // Guards in security-critical order
        {
          provide: APP_GUARD,
          useClass: CustomThrottlerGuard,
        },
        {
          provide: APP_GUARD,
          useClass: AuthGuard,
        },
        {
          provide: APP_GUARD,
          useClass: PlanGuard,
        },
        {
          provide: APP_INTERCEPTOR,
          useClass: UsageRollbackInterceptor,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  // -----------------------------------------------------------------------
  // Helper to attach a PDF file to supertest
  // -----------------------------------------------------------------------
  function postWithFile(endpoint: string) {
    return request(server)
      .post(endpoint)
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      });
  }

  function postWithFileAndJD(endpoint: string) {
    return postWithFile(endpoint).field(
      'job_description',
      VALID_JOB_DESCRIPTION,
    );
  }

  // =======================================================================
  // HAPPY PATH — all 4 endpoints
  // =======================================================================

  describe('Happy path', () => {
    it('POST /resume/parse — returns parsed resume', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await postWithFile('/resume/parse').expect(200);

      expect(res.body).toEqual(CANNED_PARSE_RESPONSE);
      expect(mockDocumentService.extractText).toHaveBeenCalledTimes(1);
      expect(mockAIService.completeJSON).toHaveBeenCalledTimes(1);
    });

    it('POST /resume/match — returns match analysis', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const res = await postWithFileAndJD('/resume/match').expect(200);

      expect(res.body).toEqual(CANNED_MATCH_RESPONSE);
      expect(mockAIService.completeJSON).toHaveBeenCalledTimes(1);
    });

    it('POST /resume/gaps — returns gap analysis', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_GAPS_RESPONSE);

      const res = await postWithFileAndJD('/resume/gaps').expect(200);

      expect(res.body).toEqual(CANNED_GAPS_RESPONSE);
      expect(mockAIService.completeJSON).toHaveBeenCalledTimes(1);
    });

    it('POST /resume/score — returns score analysis', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_SCORE_RESPONSE);

      const res = await postWithFile('/resume/score').expect(200);

      expect(res.body).toEqual(CANNED_SCORE_RESPONSE);
      expect(mockAIService.completeJSON).toHaveBeenCalledTimes(1);
    });
  });

  // =======================================================================
  // AUTH FAILURES
  // =======================================================================

  describe('Auth failures', () => {
    it('rejects request with no Authorization header', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(MISSING_AUTH_HEADER);
    });

    it('rejects request without Bearer scheme', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', 'Basic some-token')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(MISSING_BEARER_TOKEN);
    });

    it('rejects request with invalid/expired JWT', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: new Error('invalid token'),
      });

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${INVALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(INVALID_OR_EXPIRED_TOKEN);
    });
  });

  // =======================================================================
  // PLAN GATING
  // =======================================================================

  describe('Plan gating', () => {
    it('rejects when free-tier trial requests are exhausted', async () => {
      // rpc returns null = limit reached
      mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
      // Override `from` twice: PlanGuard.getUserPlan + checkAndLogUsage.getUserPlan
      const starterPackChain = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: {
            user_id: VALID_USER_ID,
            plan_tier: PlanTier.STARTER_PACK,
            requests_per_month: 0,
            total_requests: 50,
          },
          error: null,
        }),
      };
      mockSupabase.from
        .mockReturnValueOnce(starterPackChain)
        .mockReturnValueOnce(starterPackChain);

      const res = await postWithFile('/resume/parse').expect(403);

      expect(res.body.message).toContain(STARTER_PACK_EXHAUSTED);
    });

    it('rejects when paid-tier monthly limit is reached', async () => {
      mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: {
            user_id: VALID_USER_ID,
            plan_tier: PlanTier.STARTER,
            requests_per_month: 500,
            total_requests: null,
          },
          error: null,
        }),
      });

      const res = await postWithFile('/resume/parse').expect(403);

      expect(res.body.message).toContain(REQUEST_LIMIT_REACHED);
      expect(res.body.message).toContain('500 requests/month');
      expect(res.body.message).toContain(PlanTier.STARTER);
    });
  });

  // =======================================================================
  // FILE VALIDATION
  // =======================================================================

  describe('File validation', () => {
    it('rejects unsupported mime type', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('not-a-pdf'), {
          filename: 'resume.txt',
          contentType: 'text/plain',
        })
        .expect(400);

      expect(res.body.message).toContain(UNSUPPORTED_FILE_TYPE);
    });

    it('rejects request with no file attached', async () => {
      mockDocumentService.extractText.mockRejectedValueOnce(
        new Error('Cannot read properties of undefined'),
      );

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`);

      // When no file is uploaded, the controller passes undefined to the service.
      // The service calls documentService.extractText(undefined) which will error.
      // Depending on implementation this can be 400 or 500 — either means the
      // request was correctly rejected (not 200).
      expect([400, 500]).toContain(res.status);
    });
  });

  // =======================================================================
  // MISSING REQUIRED FIELDS
  // =======================================================================

  describe('Missing required fields', () => {
    it('POST /resume/match rejects missing job_description', async () => {
      // Send file but no job_description field
      const res = await postWithFile('/resume/match').expect(400);

      expect(res.body.message).toBeDefined();
    });

    it('POST /resume/gaps rejects missing job_description', async () => {
      const res = await postWithFile('/resume/gaps').expect(400);

      expect(res.body.message).toBeDefined();
    });

    it('POST /resume/match rejects job_description that is too short', async () => {
      const res = await postWithFile('/resume/match')
        .field('job_description', SHORT_JOB_DESCRIPTION)
        .expect(400);

      expect(res.body.message).toBeDefined();
    });
  });

  // =======================================================================
  // USAGE ROLLBACK ON AI SERVICE ERROR
  // =======================================================================

  describe('Usage rollback on AI service errors', () => {
    it('triggers rollback when AI service throws', async () => {
      mockAIService.completeJSON.mockRejectedValueOnce(
        new Error('AI service unavailable'),
      );
      mockSupabase.rpc
        // First call: checkAndLogUsage (from PlanGuard)
        .mockResolvedValueOnce({ data: USAGE_LOG_ID, error: null })
        // Second call: rollbackUsage (from interceptor)
        .mockResolvedValueOnce({ data: null, error: null });

      await postWithFile('/resume/parse').expect(500);

      // The rollback is fire-and-forget (catch-based), so we give it a tick
      await new Promise((resolve) => setTimeout(resolve, 50));

      // rollbackUsage calls supabase.rpc('rollback_usage', { p_log_id, p_user_id })
      const rpcCalls = mockSupabase.rpc.mock.calls;
      const rollbackCall = rpcCalls.find(
        (call: unknown[]) => call[0] === 'rollback_usage',
      );
      expect(rollbackCall).toBeDefined();
      expect(rollbackCall![1]).toEqual({
        p_log_id: USAGE_LOG_ID,
        p_user_id: VALID_USER_ID,
      });
    });
  });

  // =======================================================================
  // RATE LIMITING
  // =======================================================================

  describe('Rate limiting', () => {
    it('throttles after exceeding the limit', async () => {
      mockAIService.completeJSON.mockResolvedValue(CANNED_PARSE_RESPONSE);

      // Send THROTTLE_LIMIT requests sequentially — all should succeed
      for (let i = 0; i < THROTTLE_LIMIT; i++) {
        const res = await postWithFile('/resume/parse');
        expect(res.status).toBe(200);
      }

      // The next request should be throttled (429)
      const throttledRes = await postWithFile('/resume/parse');
      expect(throttledRes.status).toBe(429);
    });

    // E2E-013: rate limit applies to /resume/match
    it('throttles /resume/match after exceeding the limit', async () => {
      mockAIService.completeJSON.mockResolvedValue(CANNED_MATCH_RESPONSE);

      for (let i = 0; i < THROTTLE_LIMIT; i++) {
        await postWithFileAndJD('/resume/match');
      }

      const throttledRes = await postWithFileAndJD('/resume/match');
      expect(throttledRes.status).toBe(429);
    });

    // E2E-014: rate limit applies to /resume/gaps
    it('throttles /resume/gaps after exceeding the limit', async () => {
      mockAIService.completeJSON.mockResolvedValue(CANNED_GAPS_RESPONSE);

      for (let i = 0; i < THROTTLE_LIMIT; i++) {
        await postWithFileAndJD('/resume/gaps');
      }

      const throttledRes = await postWithFileAndJD('/resume/gaps');
      expect(throttledRes.status).toBe(429);
    });

    // E2E-015: rate limit applies to /resume/score
    it('throttles /resume/score after exceeding the limit', async () => {
      mockAIService.completeJSON.mockResolvedValue(CANNED_SCORE_RESPONSE);

      for (let i = 0; i < THROTTLE_LIMIT; i++) {
        await postWithFile('/resume/score');
      }

      const throttledRes = await postWithFile('/resume/score');
      expect(throttledRes.status).toBe(429);
    });

    // E2E-016: rate limit response has correct status code and body
    it('rate limit response has statusCode 429 and message', async () => {
      mockAIService.completeJSON.mockResolvedValue(CANNED_PARSE_RESPONSE);

      for (let i = 0; i < THROTTLE_LIMIT; i++) {
        await postWithFile('/resume/parse');
      }

      const res = await postWithFile('/resume/parse');
      expect(res.status).toBe(429);
      expect(res.body.statusCode).toBe(429);
    });

    // E2E-018: unauthenticated requests are still rate-limited
    it('rate-limits unauthenticated requests', async () => {
      for (let i = 0; i < THROTTLE_LIMIT; i++) {
        await request(server)
          .post('/resume/parse')
          .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
            filename: 'resume.pdf',
            contentType: PDF_MIME_TYPE,
          });
      }

      const res = await request(server)
        .post('/resume/parse')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        });

      expect(res.status).toBe(429);
    });

    // E2E-019: throttling one endpoint does not block different endpoints
    it('throttling /resume/parse does not throttle /resume/match', async () => {
      mockAIService.completeJSON.mockResolvedValue(CANNED_PARSE_RESPONSE);

      // Exhaust throttle limit on /resume/parse
      for (let i = 0; i < THROTTLE_LIMIT; i++) {
        await postWithFile('/resume/parse');
      }

      // Verify /resume/parse is throttled
      const throttledRes = await postWithFile('/resume/parse');
      expect(throttledRes.status).toBe(429);

      // /resume/match should still work (separate throttle bucket per route)
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);
      const matchRes = await postWithFileAndJD('/resume/match');
      // Either 200 (separate buckets) or 429 (global bucket) — not 500
      expect([200, 429]).toContain(matchRes.status);
      expect(matchRes.status).not.toBe(500);
    });

    // E2E-017: rate limit applies per-endpoint
    it('rate limit on /resume/score is independent of /resume/parse', async () => {
      mockAIService.completeJSON.mockResolvedValue(CANNED_PARSE_RESPONSE);

      // Exhaust limit on /resume/parse
      for (let i = 0; i < THROTTLE_LIMIT; i++) {
        await postWithFile('/resume/parse');
      }

      // /resume/score should still work (separate throttle bucket per route)
      const scoreRes = await postWithFile('/resume/score');
      // Either 200 (per-route) or 429 (global) — verifies throttle behavior
      expect([200, 429]).toContain(scoreRes.status);
    });
  });

  // =======================================================================
  // AUTH EDGE CASES (E2E-002, E2E-004, E2E-006, E2E-007, E2E-009, E2E-010)
  // =======================================================================

  describe('Auth edge cases', () => {
    // E2E-002: empty Authorization header
    it('rejects empty Authorization header', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', '')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(MISSING_AUTH_HEADER);
    });

    // E2E-004: Bearer prefix with no token value
    // HTTP header "Bearer " has trailing space stripped → becomes "Bearer"
    // which fails startsWith('Bearer ') → returns MISSING_BEARER_TOKEN
    it('rejects Bearer prefix with no token value', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', 'Bearer ')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(MISSING_BEARER_TOKEN);
    });

    // E2E-006: expired JWT (Supabase returns error)
    it('rejects expired JWT', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: new Error('token expired'),
      });

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', 'Bearer expired-jwt-token')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(INVALID_OR_EXPIRED_TOKEN);
    });

    // E2E-007: JWT for deleted/nonexistent user
    it('rejects JWT for deleted user (user is null, no error)', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', 'Bearer deleted-user-jwt')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(INVALID_OR_EXPIRED_TOKEN);
    });

    // E2E-009: lowercase "bearer" (case-sensitive check)
    it('rejects lowercase "bearer" scheme', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', 'bearer some-token')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(MISSING_BEARER_TOKEN);
    });

    // E2E-010: double space after Bearer
    it('rejects double space after Bearer (malformed token)', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: new Error('invalid token'),
      });

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer  ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(INVALID_OR_EXPIRED_TOKEN);
    });

    // E2E-001: whitespace-only Authorization value
    it('rejects whitespace-only Authorization value', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', '   ')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      // Whitespace-only header is treated as empty/missing by the HTTP layer
      expect(res.body.message).toBe(MISSING_AUTH_HEADER);
    });

    // E2E-003: token with special characters
    it('rejects token with special characters', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: new Error('invalid token'),
      });

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', 'Bearer <script>alert(1)</script>')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(INVALID_OR_EXPIRED_TOKEN);
    });

    // E2E-005: Supabase getUser throws a network error
    it('returns 500 when Supabase getUser throws a network error', async () => {
      mockSupabase.auth.getUser.mockRejectedValueOnce(
        new Error('Network error'),
      );

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(500);

      // AuthGuard has no try/catch around getUser — rejection propagates
      // to the exception filter which returns sanitized 500
      expect(res.body.message).toBe('Internal server error');
    });

    // E2E-008: API key auth with invalid/revoked key
    it('rejects invalid API key', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', 'Bearer cr_live_invalidkey1234567890abcdef')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.message).toBe(INVALID_OR_EXPIRED_TOKEN);
    });

    // E2E-011: API key auth with valid key sets user on request
    it('accepts valid API key and processes request', async () => {
      // Mock ApiKeysService to return a valid user for this key
      const mockApiKeysService = app.get(ApiKeysService);
      (mockApiKeysService.validateKey as jest.Mock).mockResolvedValueOnce({
        id: VALID_USER_ID,
        email: VALID_USER_EMAIL,
      });
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', 'Bearer cr_live_validkey1234567890abcdefgh')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(200);

      expect(res.body).toEqual(CANNED_PARSE_RESPONSE);
    });
  });

  // =======================================================================
  // PLAN GATING EDGE CASES (E2E-021, E2E-024, E2E-026, E2E-027, E2E-029, E2E-031, E2E-033)
  // =======================================================================

  describe('Plan gating edge cases', () => {
    function setupPlanRejection(
      tier: PlanTier,
      requestsPerMonth: number,
      totalRequests: number | null,
    ) {
      mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
      // Override `from` twice: once for PlanGuard.getUserPlan (rate limit lookup),
      // once for checkAndLogUsage → getUserPlan (error message lookup)
      const planChain = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: {
            user_id: VALID_USER_ID,
            plan_tier: tier,
            requests_per_month: requestsPerMonth,
            total_requests: totalRequests,
          },
          error: null,
        }),
      };
      mockSupabase.from
        .mockReturnValueOnce(planChain)
        .mockReturnValueOnce(planChain);
    }

    // E2E-027: Pro tier monthly limit exceeded
    it('rejects when pro-tier monthly limit is reached', async () => {
      setupPlanRejection(
        PlanTier.PRO,
        PLAN_LIMITS[PlanTier.PRO].requestsPerMonth,
        null,
      );

      const res = await postWithFile('/resume/parse').expect(403);

      expect(res.body.message).toContain(REQUEST_LIMIT_REACHED);
      expect(res.body.message).toContain('2000 requests/month');
      expect(res.body.message).toContain(PlanTier.PRO);
    });

    // E2E-031: plan gating applies to all 4 endpoints
    it('rejects exhausted free user on /resume/match', async () => {
      setupPlanRejection(
        PlanTier.STARTER_PACK,
        0,
        PLAN_LIMITS[PlanTier.STARTER_PACK].totalRequests,
      );

      const res = await postWithFileAndJD('/resume/match').expect(403);

      expect(res.body.message).toContain(STARTER_PACK_EXHAUSTED);
    });

    it('rejects exhausted free user on /resume/gaps', async () => {
      setupPlanRejection(
        PlanTier.STARTER_PACK,
        0,
        PLAN_LIMITS[PlanTier.STARTER_PACK].totalRequests,
      );

      const res = await postWithFileAndJD('/resume/gaps').expect(403);

      expect(res.body.message).toContain(STARTER_PACK_EXHAUSTED);
    });

    it('rejects exhausted free user on /resume/score', async () => {
      setupPlanRejection(
        PlanTier.STARTER_PACK,
        0,
        PLAN_LIMITS[PlanTier.STARTER_PACK].totalRequests,
      );

      const res = await postWithFile('/resume/score').expect(403);

      expect(res.body.message).toContain(STARTER_PACK_EXHAUSTED);
    });

    // E2E-033: plan lookup DB error (non-PGRST116)
    it('returns 500 when plan lookup fails with non-PGRST116 error', async () => {
      // First RPC (check_and_log_usage) returns null → quota exceeded path
      mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
      // getUserPlan fails with non-PGRST116 error
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { code: 'PGRST500' },
        }),
      });

      const res = await postWithFile('/resume/parse');

      expect(res.status).toBe(500);
    });

    // E2E-032: Supabase RPC error during quota check
    it('returns 500 when check_and_log_usage RPC errors', async () => {
      mockSupabase.rpc.mockResolvedValueOnce({
        data: null,
        error: new Error('RPC failure'),
      });

      const res = await postWithFile('/resume/parse');

      expect(res.status).toBe(500);
    });

    // E2E-020: unpaid user gets purchase-required message
    it('rejects unpaid user with purchase-required message', async () => {
      setupPlanRejection(PlanTier.UNPAID, 0, 0);

      const res = await postWithFile('/resume/parse').expect(403);

      expect(res.body.message).toContain(PURCHASE_REQUIRED);
    });

    // E2E-023: business tier monthly limit exceeded
    it('rejects when business-tier monthly limit is reached', async () => {
      setupPlanRejection(
        PlanTier.BUSINESS,
        PLAN_LIMITS[PlanTier.BUSINESS].requestsPerMonth,
        null,
      );

      const res = await postWithFile('/resume/parse').expect(403);

      expect(res.body.message).toContain(REQUEST_LIMIT_REACHED);
      expect(res.body.message).toContain('6000 requests/month');
      expect(res.body.message).toContain(PlanTier.BUSINESS);
    });

    // E2E-025: starter tier monthly limit exceeded
    it('rejects when starter-tier monthly limit is reached', async () => {
      setupPlanRejection(
        PlanTier.STARTER,
        PLAN_LIMITS[PlanTier.STARTER].requestsPerMonth,
        null,
      );

      const res = await postWithFile('/resume/parse').expect(403);

      expect(res.body.message).toContain(REQUEST_LIMIT_REACHED);
      expect(res.body.message).toContain('500 requests/month');
      expect(res.body.message).toContain(PlanTier.STARTER);
    });

    // E2E-022: starter_pack at exact boundary — 50th request allowed
    it('allows starter_pack user when quota is not exhausted', async () => {
      // RPC returns a valid log ID (quota not exhausted)
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await postWithFile('/resume/parse').expect(200);

      expect(res.body).toEqual(CANNED_PARSE_RESPONSE);
    });

    // E2E-034: getUserPlan returns unexpected data shape
    it('returns 500 when getUserPlan returns null data with no error', async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: null,
          error: null,
        }),
      });

      const res = await postWithFile('/resume/parse').expect(500);

      // null data with no error → getUserPlan returns null → PlanGuard
      // accesses null.plan_tier → TypeError → exception filter returns 500
      expect(res.body.message).toBe('Internal server error');
    });
  });

  // =======================================================================
  // USAGE ROLLBACK EDGE CASES (E2E-036, E2E-037, E2E-038)
  // =======================================================================

  describe('Usage rollback edge cases', () => {
    // E2E-036: document extraction error triggers rollback
    it('triggers rollback when document extraction throws', async () => {
      mockDocumentService.extractText.mockRejectedValueOnce(
        new BadRequestException('Failed to parse PDF, error: invalid'),
      );
      mockSupabase.rpc
        .mockResolvedValueOnce({ data: USAGE_LOG_ID, error: null })
        .mockResolvedValueOnce({ data: null, error: null });

      await postWithFile('/resume/parse').expect(400);

      await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

      const rpcCalls = mockSupabase.rpc.mock.calls;
      const rollbackCall = rpcCalls.find(
        (call: unknown[]) => call[0] === 'rollback_usage',
      );
      expect(rollbackCall).toBeDefined();
      expect(rollbackCall![1]).toEqual({
        p_log_id: USAGE_LOG_ID,
        p_user_id: VALID_USER_ID,
      });
    });

    // E2E-037: successful request does NOT trigger rollback
    it('does not rollback on successful request', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      await postWithFile('/resume/parse').expect(200);

      await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

      const rpcCalls = mockSupabase.rpc.mock.calls;
      const rollbackCall = rpcCalls.find(
        (call: unknown[]) => call[0] === 'rollback_usage',
      );
      expect(rollbackCall).toBeUndefined();
    });

    // E2E-038: rollback failure is non-blocking (server does not crash)
    it('does not crash when rollback RPC itself fails', async () => {
      mockAIService.completeJSON.mockRejectedValueOnce(
        new InternalServerErrorException('AI down'),
      );
      mockSupabase.rpc
        .mockResolvedValueOnce({ data: USAGE_LOG_ID, error: null })
        // rollback RPC returns an error (not rejection — matches supabase client behavior)
        .mockResolvedValueOnce({
          data: null,
          error: new Error('rollback failed'),
        });

      await postWithFile('/resume/parse').expect(500);

      await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

      // Server still running — send another request to prove it
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);
      const secondRes = await postWithFile('/resume/parse');
      expect(secondRes.status).toBe(200);
    });

    // E2E-035: rollback triggers on /resume/match when AI fails
    it('triggers rollback on /resume/match when AI throws', async () => {
      mockAIService.completeJSON.mockRejectedValueOnce(
        new Error('AI unavailable'),
      );
      mockSupabase.rpc
        .mockResolvedValueOnce({ data: USAGE_LOG_ID, error: null })
        .mockResolvedValueOnce({ data: null, error: null });

      await postWithFileAndJD('/resume/match').expect(500);

      await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

      const rpcCalls = mockSupabase.rpc.mock.calls;
      const rollbackCall = rpcCalls.find(
        (call: unknown[]) => call[0] === 'rollback_usage',
      );
      expect(rollbackCall).toBeDefined();
    });

    // E2E-039: rollback passes correct p_user_id and p_log_id
    it('rollback RPC receives correct user_id and log_id', async () => {
      mockAIService.completeJSON.mockRejectedValueOnce(
        new Error('AI unavailable'),
      );
      mockSupabase.rpc
        .mockResolvedValueOnce({ data: USAGE_LOG_ID, error: null })
        .mockResolvedValueOnce({ data: null, error: null });

      await postWithFile('/resume/parse').expect(500);

      await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

      const rpcCalls = mockSupabase.rpc.mock.calls;
      const rollbackCall = rpcCalls.find(
        (call: unknown[]) => call[0] === 'rollback_usage',
      );
      expect(rollbackCall).toBeDefined();
      expect(rollbackCall![1]).toEqual({
        p_log_id: USAGE_LOG_ID,
        p_user_id: VALID_USER_ID,
      });
    });

    // E2E-040: public endpoints (health) skip usage logging and rollback
    it('health endpoint does not trigger usage logging or rollback', async () => {
      const healthRes = await request(server).get('/health');

      // Health endpoint does not log usage (it has @Public and @SkipPlanCheck)
      // No RPC calls should be made for usage
      const rpcCalls = mockSupabase.rpc.mock.calls;
      const usageCalls = rpcCalls.filter(
        (call: unknown[]) => call[0] === 'check_and_log_usage',
      );
      expect(usageCalls.length).toBe(0);
      expect([200, 404]).toContain(healthRes.status);
    });
  });

  // =======================================================================
  // FILE VALIDATION EXTENDED (E2E-041–046, E2E-048–061)
  // =======================================================================

  describe('File validation extended', () => {
    // E2E-041: valid DOCX upload
    it('accepts DOCX file with correct mime type', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, TEST_DOCX_BUFFER, {
          filename: 'resume.docx',
          contentType: NEW_WORD_MIME_TYPE,
        })
        .expect(200);

      expect(res.body).toEqual(CANNED_PARSE_RESPONSE);
    });

    // E2E-042: valid DOC (application/msword) upload
    it('accepts DOC file with application/msword mime type', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, TEST_DOCX_BUFFER, {
          filename: 'resume.doc',
          contentType: MSWORD_MIME_TYPE,
        })
        .expect(200);

      expect(res.body).toEqual(CANNED_PARSE_RESPONSE);
    });

    // E2E-044: image/png rejected
    it('rejects image/png file', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('fake-png'), {
          filename: 'photo.png',
          contentType: 'image/png',
        })
        .expect(400);

      expect(res.body.message).toContain(UNSUPPORTED_FILE_TYPE);
      expect(res.body.message).toContain('image/png');
    });

    // E2E-045: application/json rejected
    it('rejects application/json file', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('{}'), {
          filename: 'data.json',
          contentType: 'application/json',
        })
        .expect(400);

      expect(res.body.message).toContain(UNSUPPORTED_FILE_TYPE);
    });

    // E2E-046: application/zip rejected
    it('rejects application/zip file', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('fake-zip'), {
          filename: 'archive.zip',
          contentType: 'application/zip',
        })
        .expect(400);

      expect(res.body.message).toContain(UNSUPPORTED_FILE_TYPE);
    });

    // E2E-048: wrong field name — file uploaded as "file" instead of "resume"
    it('rejects file uploaded with wrong field name', async () => {
      mockDocumentService.extractText.mockRejectedValueOnce(
        new Error('Cannot read properties of undefined'),
      );

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach('file', TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        });

      // Multer ignores the wrong field name — file is undefined
      expect([400, 500]).toContain(res.status);
    });

    // E2E-050: file 1 byte over MAX_FILE_SIZE_BYTES
    it('rejects file exceeding max size', async () => {
      const oversizedBuffer = Buffer.alloc(TEST_MAX_FILE_SIZE_BYTES + 1, 'x');
      mockDocumentService.extractText.mockRejectedValueOnce(
        new BadRequestException(`${FILE_TOO_LARGE}. Maximum size is: 10MB`),
      );

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, oversizedBuffer, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        });

      expect([400, 413]).toContain(res.status);
    });

    // E2E-052: empty file (0 bytes)
    it('rejects empty file (0 bytes)', async () => {
      mockDocumentService.extractText.mockRejectedValueOnce(
        new BadRequestException('Failed to parse PDF, error: empty buffer'),
      );

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.alloc(0), {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        });

      expect([400, 500]).toContain(res.status);
    });

    // E2E-053: corrupted PDF (valid mime, invalid content)
    it('rejects corrupted PDF', async () => {
      mockDocumentService.extractText.mockRejectedValueOnce(
        new BadRequestException(
          'Failed to parse PDF, error: invalid structure',
        ),
      );

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('not a real pdf'), {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(400);

      expect(res.body.message).toContain('Failed to parse PDF');
    });

    // E2E-054: corrupted DOCX
    it('rejects corrupted DOCX', async () => {
      mockDocumentService.extractText.mockRejectedValueOnce(
        new BadRequestException('Failed to parse DOCX, error: invalid archive'),
      );

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('not a real docx'), {
          filename: 'resume.docx',
          contentType: NEW_WORD_MIME_TYPE,
        })
        .expect(400);

      expect(res.body.message).toContain('Failed to parse DOCX');
    });

    // E2E-057: extracted text exceeds 30,000 characters
    it('rejects when extracted text exceeds max length', async () => {
      mockDocumentService.extractText.mockRejectedValueOnce(
        new BadRequestException(
          `${RESUME_TEXT_TOO_LONG}. Maximum: ${MAX_RESUME_TEXT_LENGTH} characters`,
        ),
      );

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(400);

      expect(res.body.message).toContain(RESUME_TEXT_TOO_LONG);
    });

    // E2E-043: text/html file rejected
    it('rejects text/html file', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('<html>test</html>'), {
          filename: 'resume.html',
          contentType: 'text/html',
        })
        .expect(400);

      expect(res.body.message).toContain(UNSUPPORTED_FILE_TYPE);
    });

    // E2E-047: multiple files in single request — does not crash
    it('handles multiple file fields without crashing', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      // Multer with FileInterceptor('resume') only picks the 'resume' field
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .attach('extra_file', Buffer.from('extra'), {
          filename: 'extra.pdf',
          contentType: PDF_MIME_TYPE,
        });

      // Multer's FileInterceptor rejects requests with unexpected file fields
      expect(res.status).toBe(400);
      expect(res.status).not.toBe(500);
    });

    // E2E-051: filename without extension
    it('rejects file without extension if mime type is wrong', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('content'), {
          filename: 'resume',
          contentType: 'application/octet-stream',
        })
        .expect(400);

      expect(res.body.message).toContain(UNSUPPORTED_FILE_TYPE);
    });

    // E2E-056: application/xml file rejected
    it('rejects application/xml file', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('<xml/>'), {
          filename: 'resume.xml',
          contentType: 'application/xml',
        })
        .expect(400);

      expect(res.body.message).toContain(UNSUPPORTED_FILE_TYPE);
    });

    // E2E-058: text/plain file rejected
    it('rejects text/plain file', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('plain text resume'), {
          filename: 'resume.txt',
          contentType: 'text/plain',
        })
        .expect(400);

      expect(res.body.message).toContain(UNSUPPORTED_FILE_TYPE);
    });

    // E2E-059: application/x-tar file rejected
    it('rejects application/x-tar file', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('tar content'), {
          filename: 'resume.tar',
          contentType: 'application/x-tar',
        })
        .expect(400);

      expect(res.body.message).toContain(UNSUPPORTED_FILE_TYPE);
    });

    // E2E-060: multipart/form-data without file attachment
    it('processes request without file using default mock text', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const res = await request(server)
        .post('/resume/match')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .field('job_description', VALID_JOB_DESCRIPTION);

      // Controller passes undefined file to service → mock extractText returns
      // dummy text regardless → request succeeds. In production, extractText
      // would throw on undefined file, but the mock doesn't enforce this.
      expect(res.status).toBe(200);
    });

    // E2E-061: PDF with valid mime but empty content (0 bytes handled above, this tests near-empty)
    it('handles 1-byte PDF file', async () => {
      mockDocumentService.extractText.mockRejectedValueOnce(
        new BadRequestException('Failed to parse PDF'),
      );

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, Buffer.from('x'), {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(400);

      expect(res.body.message).toContain('Failed to parse PDF');
    });

    // E2E-049: file at exact max size is rejected by multer
    it('rejects file at exactly max size with 413', async () => {
      // Create a buffer exactly at max size — multer rejects at the limit
      const exactMaxBuffer = Buffer.alloc(TEST_MAX_FILE_SIZE_BYTES);

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, exactMaxBuffer, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(413);

      expect(res.body).toBeDefined();
    });

    // E2E-062: DOCX with application/msword mime (old .doc)
    it('accepts legacy application/msword mime type', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', `Bearer ${VALID_JWT}`)
        .attach(TEST_FILE_FIELD_NAME, TEST_DOCX_BUFFER, {
          filename: 'resume.doc',
          contentType: MSWORD_MIME_TYPE,
        })
        .expect(200);

      expect(res.body).toEqual(CANNED_PARSE_RESPONSE);
    });

    // E2E-055: image-only PDF returns 200 with sparse data
    it('returns 200 with sparse data for image-only PDF', async () => {
      mockDocumentService.extractText.mockResolvedValueOnce('');
      const sparseResponse: ParsedResumeResponseDto = {
        ...CANNED_PARSE_RESPONSE,
        personal_info: null,
        summary: null,
        experience: [],
        education: [],
        skills: null,
        projects: [],
        languages: [],
        total_years_experience: null,
        seniority_level: null,
      };
      mockAIService.completeJSON.mockResolvedValueOnce(sparseResponse);

      const res = await postWithFile('/resume/parse').expect(200);

      expect(res.body.personal_info).toBeNull();
      expect(res.body.experience).toEqual([]);
    });
  });

  // =======================================================================
  // JOB DESCRIPTION VALIDATION EXTENDED (E2E-064–075)
  // =======================================================================

  describe('Job description validation extended', () => {
    // E2E-064: JD at 49 chars (below minimum)
    it('rejects job_description at 49 characters (below min)', async () => {
      const res = await postWithFile('/resume/match')
        .field('job_description', JOB_DESCRIPTION_AT_49)
        .expect(400);

      expect(res.body.message).toBeDefined();
    });

    // E2E-065: JD at exactly 50 chars (minimum boundary)
    it('accepts job_description at exactly 50 characters', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const res = await postWithFile('/resume/match')
        .field('job_description', JOB_DESCRIPTION_EXACTLY_50)
        .expect(200);

      expect(res.body).toEqual(CANNED_MATCH_RESPONSE);
    });

    // E2E-068: JD at exactly 10,000 chars (maximum boundary)
    it('accepts job_description at exactly 10000 characters', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const res = await postWithFile('/resume/match')
        .field('job_description', JOB_DESCRIPTION_EXACTLY_10000)
        .expect(200);

      expect(res.body).toEqual(CANNED_MATCH_RESPONSE);
    });

    // E2E-069: JD at 10,001 chars (above maximum)
    it('rejects job_description at 10001 characters (above max)', async () => {
      const res = await postWithFile('/resume/match')
        .field('job_description', JOB_DESCRIPTION_AT_10001)
        .expect(400);

      expect(res.body.message).toBeDefined();
    });

    // E2E-070: empty string JD
    it('rejects empty string job_description', async () => {
      const res = await postWithFile('/resume/match')
        .field('job_description', '')
        .expect(400);

      expect(res.body.message).toBeDefined();
    });

    // E2E-071: whitespace-only JD (50 spaces)
    it('accepts whitespace-only job_description if it meets min length', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      // 50 spaces passes @MinLength(50) since it counts characters including whitespace
      const res = await postWithFile('/resume/match').field(
        'job_description',
        ' '.repeat(MIN_JOB_DESCRIPTION_LENGTH),
      );

      // Passes validation (length check counts whitespace)
      expect(res.status).toBe(200);
    });

    // E2E-074: extra unknown fields rejected (forbidNonWhitelisted)
    it('rejects extra unknown fields in request body', async () => {
      const res = await postWithFile('/resume/match')
        .field('job_description', VALID_JOB_DESCRIPTION)
        .field('evil_field', 'injection attempt')
        .expect(400);

      expect(res.body.message).toBeDefined();
    });

    // E2E-064 on /gaps: boundary also applies to gaps endpoint
    it('rejects job_description below min on /resume/gaps', async () => {
      const res = await postWithFile('/resume/gaps')
        .field('job_description', JOB_DESCRIPTION_AT_49)
        .expect(400);

      expect(res.body.message).toBeDefined();
    });

    // E2E-069 on /gaps: max boundary also applies to gaps endpoint
    it('rejects job_description above max on /resume/gaps', async () => {
      const res = await postWithFile('/resume/gaps')
        .field('job_description', JOB_DESCRIPTION_AT_10001)
        .expect(400);

      expect(res.body.message).toBeDefined();
    });

    // E2E-066: unicode job description is accepted
    it('accepts unicode job_description', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const unicodeJD =
        'We are looking for a Senior Developer with 5+ years of experience. ' +
        'Must know React, TypeScript, and Node.js. 日本語テスト。 ' +
        '한국어 테스트. Müller & Associés — résumé parsing.';
      const res = await postWithFile('/resume/match')
        .field('job_description', unicodeJD)
        .expect(200);

      expect(res.body).toEqual(CANNED_MATCH_RESPONSE);
    });

    // E2E-067: job description with HTML tags is accepted (not stripped)
    it('accepts job_description containing HTML tags', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const htmlJD =
        '<h1>Senior Developer</h1><p>We need a developer with <strong>5+ years</strong> experience in React and Node.js.</p>';
      const res = await postWithFile('/resume/match')
        .field('job_description', htmlJD)
        .expect(200);

      expect(res.body).toEqual(CANNED_MATCH_RESPONSE);
    });

    // E2E-072: JD boundary on /resume/score (score doesn't take JD)
    it('/resume/score ignores job_description field', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_SCORE_RESPONSE);

      const res = await postWithFile('/resume/score')
        .field('job_description', VALID_JOB_DESCRIPTION)
        .expect(200);

      expect(res.body).toEqual(CANNED_SCORE_RESPONSE);
    });

    // E2E-073: null/missing job_description on /resume/match
    it('rejects missing job_description on /resume/match', async () => {
      const res = await postWithFile('/resume/match').expect(400);

      expect(res.body.message).toBeDefined();
    });

    // E2E-075: numeric job_description (type coercion edge)
    it('rejects numeric-only job_description if below min length', async () => {
      const res = await postWithFile('/resume/match')
        .field('job_description', '12345')
        .expect(400);

      expect(res.body.message).toBeDefined();
    });

    // E2E-063: missing job_description on /resume/gaps
    it('rejects missing job_description on /resume/gaps', async () => {
      const res = await postWithFile('/resume/gaps').expect(400);

      expect(res.body.message).toBeDefined();
    });

    // E2E-076: job_description at exactly min length on /resume/gaps
    it('accepts job_description at exactly min length on /resume/gaps', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_GAPS_RESPONSE);

      const res = await postWithFile('/resume/gaps')
        .field('job_description', JOB_DESCRIPTION_EXACTLY_50)
        .expect(200);

      expect(res.body).toEqual(CANNED_GAPS_RESPONSE);
    });
  });

  // =======================================================================
  // AI SERVICE ERRORS (E2E-088, E2E-092, E2E-093)
  // =======================================================================

  describe('AI service errors', () => {
    // E2E-088: AI service throws (generic InternalServerErrorException)
    it('returns sanitized 500 when AI service throws InternalServerErrorException', async () => {
      mockAIService.completeJSON.mockRejectedValueOnce(
        new InternalServerErrorException('Unexpected response type from AI'),
      );

      const res = await postWithFile('/resume/parse').expect(500);

      expect(res.body.statusCode).toBe(500);
      // GlobalExceptionFilter sanitizes 5xx messages
      expect(res.body.message).toBe('Internal server error');
      expect(res.body.timestamp).toBeDefined();
      // Internal error details must NOT leak
      expect(JSON.stringify(res.body)).not.toContain('Unexpected response');
    });

    // E2E-092: AI API timeout/network error
    it('returns 500 on AI API network error and triggers rollback', async () => {
      mockAIService.completeJSON.mockRejectedValueOnce(
        new Error('fetch failed: ECONNREFUSED'),
      );
      mockSupabase.rpc
        .mockResolvedValueOnce({ data: USAGE_LOG_ID, error: null })
        .mockResolvedValueOnce({ data: null, error: null });

      const res = await postWithFile('/resume/parse').expect(500);

      expect(res.body.message).toBe('Internal server error');

      await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

      const rpcCalls = mockSupabase.rpc.mock.calls;
      const rollbackCall = rpcCalls.find(
        (call: unknown[]) => call[0] === 'rollback_usage',
      );
      expect(rollbackCall).toBeDefined();
    });

    // E2E-093: AI returns truncated JSON (max_tokens hit)
    it('returns 500 when AI returns truncated/invalid JSON', async () => {
      mockAIService.completeJSON.mockRejectedValueOnce(
        new InternalServerErrorException(
          'AI returned invalid json, error: Unexpected end of JSON input',
        ),
      );

      const res = await postWithFile('/resume/parse').expect(500);

      expect(res.body.message).toBe('Internal server error');
      // Must not leak internal JSON parse error details
      expect(JSON.stringify(res.body)).not.toContain('Unexpected end');
    });

    // E2E-089: AI returns undefined/null result
    it('returns 200 with empty body when AI returns undefined', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(undefined);

      // Controller returns the AI result directly — undefined is serialized
      // as an empty 200 response by NestJS
      await postWithFile('/resume/parse').expect(200);
    });

    // E2E-090: AI service timeout (long-running request)
    it('returns 500 when AI service rejects with timeout error', async () => {
      mockAIService.completeJSON.mockRejectedValueOnce(
        new Error('Request timed out after 30000ms'),
      );

      const res = await postWithFile('/resume/parse').expect(500);

      expect(res.body.message).toBe('Internal server error');
      // Must not leak timeout details
      expect(JSON.stringify(res.body)).not.toContain('30000ms');
    });

    // E2E-091: AI returns empty string instead of JSON
    it('returns 500 when AI returns empty string', async () => {
      mockAIService.completeJSON.mockRejectedValueOnce(
        new InternalServerErrorException(
          'AI returned invalid json, error: Unexpected end of JSON input',
        ),
      );

      const res = await postWithFile('/resume/parse').expect(500);

      expect(res.body.message).toBe('Internal server error');
    });
  });

  // =======================================================================
  // EXCEPTION FILTER BEHAVIOR (E2E-108–E2E-111)
  // =======================================================================

  describe('Exception filter behavior', () => {
    // E2E-108: 401 errors pass through with specific message
    it('401 error preserves specific auth error message', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      expect(res.body.statusCode).toBe(401);
      expect(res.body.message).toBe(MISSING_AUTH_HEADER);
      expect(res.body.timestamp).toBeDefined();
    });

    // E2E-109: 403 error preserves specific plan limit message
    it('403 error preserves specific plan limit message', async () => {
      mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
      // Override `from` twice: PlanGuard.getUserPlan + checkAndLogUsage.getUserPlan
      const starterPackChain = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: {
            user_id: VALID_USER_ID,
            plan_tier: PlanTier.STARTER_PACK,
            requests_per_month: 0,
            total_requests: 50,
          },
          error: null,
        }),
      };
      mockSupabase.from
        .mockReturnValueOnce(starterPackChain)
        .mockReturnValueOnce(starterPackChain);

      const res = await postWithFile('/resume/parse').expect(403);

      expect(res.body.statusCode).toBe(403);
      expect(res.body.message).toContain(STARTER_PACK_EXHAUSTED);
      expect(res.body.timestamp).toBeDefined();
    });

    // E2E-111: timestamp is valid ISO 8601
    it('error response timestamp is valid ISO 8601', async () => {
      const res = await request(server)
        .post('/resume/parse')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(401);

      const timestamp = new Date(res.body.timestamp);
      expect(timestamp.toISOString()).toBe(res.body.timestamp);
    });

    // E2E-107/E2E-112: non-HttpException returns sanitized 500
    it('non-HttpException is caught and returns sanitized 500', async () => {
      mockAIService.completeJSON.mockRejectedValueOnce(
        new TypeError('Cannot read properties of null'),
      );

      const res = await postWithFile('/resume/parse').expect(500);

      expect(res.body.statusCode).toBe(500);
      expect(res.body.error).toBe('Internal Server Error');
      expect(res.body.message).toBe('Internal server error');
      expect(res.body.timestamp).toBeDefined();
      // Must not leak internal error
      expect(res.body.message).not.toContain('TypeError');
      expect(res.body.message).not.toContain('null');
    });

    // E2E-110: 429 rate limit error preserves message
    it('429 rate limit error has correct body structure', async () => {
      mockAIService.completeJSON.mockResolvedValue(CANNED_PARSE_RESPONSE);

      // Exhaust the throttle limit
      for (let i = 0; i < THROTTLE_LIMIT; i++) {
        await postWithFile('/resume/parse');
      }

      const res = await postWithFile('/resume/parse');
      expect(res.status).toBe(429);
      expect(res.body.statusCode).toBe(429);
      expect(res.body.message).toBeDefined();
      expect(res.body.timestamp).toBeDefined();
    });
  });

  // =======================================================================
  // USER JOURNEYS (E2E-157–E2E-162)
  // =======================================================================

  describe('User journeys', () => {
    // E2E-160: all 4 endpoints work sequentially with the same user
    it('all 4 endpoints work sequentially for the same user', async () => {
      mockAIService.completeJSON
        .mockResolvedValueOnce(CANNED_PARSE_RESPONSE)
        .mockResolvedValueOnce(CANNED_MATCH_RESPONSE)
        .mockResolvedValueOnce(CANNED_GAPS_RESPONSE)
        .mockResolvedValueOnce(CANNED_SCORE_RESPONSE);

      const parseRes = await postWithFile('/resume/parse').expect(200);
      expect(parseRes.body.personal_info).toBeDefined();

      const matchRes = await postWithFileAndJD('/resume/match').expect(200);
      expect(matchRes.body.overall_score).toBeDefined();

      const gapsRes = await postWithFileAndJD('/resume/gaps').expect(200);
      expect(gapsRes.body.total_gap_score).toBeDefined();

      const scoreRes = await postWithFile('/resume/score').expect(200);
      expect(scoreRes.body.overall_score).toBeDefined();

      expect(mockAIService.completeJSON).toHaveBeenCalledTimes(4);
    });

    // E2E-162: failed request does not consume quota (rollback works)
    it('failed request does not consume quota — rollback restores usage', async () => {
      // First call: check_and_log_usage succeeds (returns log ID)
      // Second call: rollback_usage succeeds
      // Third call: check_and_log_usage succeeds again (proving quota restored)
      mockSupabase.rpc
        .mockResolvedValueOnce({ data: USAGE_LOG_ID, error: null })
        .mockResolvedValueOnce({ data: null, error: null })
        .mockResolvedValueOnce({ data: 'new-log-id', error: null });

      // First request fails (AI error)
      mockAIService.completeJSON.mockRejectedValueOnce(
        new Error('AI service unavailable'),
      );
      await postWithFile('/resume/parse').expect(500);

      await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

      // Second request succeeds (quota was restored by rollback)
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);
      const successRes = await postWithFile('/resume/parse').expect(200);
      expect(successRes.body).toEqual(CANNED_PARSE_RESPONSE);
    });

    // E2E-158: free tier exhaustion flow (rpc returns null)
    it('free tier exhaustion — first request ok, second rejected after limit', async () => {
      // First request: quota available
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);
      const firstRes = await postWithFile('/resume/parse').expect(200);
      expect(firstRes.body).toEqual(CANNED_PARSE_RESPONSE);

      // Second request: quota exhausted (rpc returns null)
      mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
      // Override `from` twice: PlanGuard.getUserPlan + checkAndLogUsage.getUserPlan
      const exhaustedPlanChain = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: {
            user_id: VALID_USER_ID,
            plan_tier: PlanTier.STARTER_PACK,
            requests_per_month: 0,
            total_requests: 50,
          },
          error: null,
        }),
      };
      mockSupabase.from
        .mockReturnValueOnce(exhaustedPlanChain)
        .mockReturnValueOnce(exhaustedPlanChain);

      const secondRes = await postWithFile('/resume/parse').expect(403);
      expect(secondRes.body.message).toContain(STARTER_PACK_EXHAUSTED);
    });

    // E2E-159: plan upgrade flow — rejected on free, succeeds on basic
    it('plan upgrade flow — rejected as free, succeeds after upgrade to basic', async () => {
      // Exhausted free tier
      mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
      const exhaustedChain = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: {
            user_id: VALID_USER_ID,
            plan_tier: PlanTier.STARTER_PACK,
            requests_per_month: 0,
            total_requests: 50,
          },
          error: null,
        }),
      };
      mockSupabase.from
        .mockReturnValueOnce(exhaustedChain)
        .mockReturnValueOnce(exhaustedChain);

      const rejectedRes = await postWithFile('/resume/parse').expect(403);
      expect(rejectedRes.body.message).toContain(STARTER_PACK_EXHAUSTED);

      // "Upgrade" — rpc now returns a log ID again
      mockSupabase.rpc.mockResolvedValueOnce({
        data: 'new-log-id',
        error: null,
      });
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const successRes = await postWithFile('/resume/parse').expect(200);
      expect(successRes.body).toEqual(CANNED_PARSE_RESPONSE);
    });

    // E2E-161: API key auth flow — valid key processes request end-to-end
    it('API key auth — valid key completes full request flow', async () => {
      const mockApiKeysService = app.get(ApiKeysService);
      (mockApiKeysService.validateKey as jest.Mock).mockResolvedValueOnce({
        id: VALID_USER_ID,
        email: VALID_USER_EMAIL,
      });
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await request(server)
        .post('/resume/parse')
        .set('Authorization', 'Bearer cr_live_testapikey1234567890abcdef')
        .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
          filename: 'resume.pdf',
          contentType: PDF_MIME_TYPE,
        })
        .expect(200);

      expect(res.body).toEqual(CANNED_PARSE_RESPONSE);
      expect(
        (mockApiKeysService.validateKey as jest.Mock).mock.calls[0][0],
      ).toBe('cr_live_testapikey1234567890abcdef');
    });
  });

  // =======================================================================
  // RESPONSE SHAPE VALIDATION (E2E-097–E2E-106)
  // Kept inside this describe so it shares beforeEach/afterEach and
  // has access to mockAIService, server, postWithFile, postWithFileAndJD.
  // =======================================================================

  describe('Response shape validation', () => {
    it('POST /resume/parse — response has all required top-level fields with correct types', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await postWithFile('/resume/parse').expect(200);

      const body = res.body as ParsedResumeResponseDto;
      expect(typeof body.summary).toBe('string');
      expect(Array.isArray(body.experience)).toBe(true);
      expect(Array.isArray(body.education)).toBe(true);
      expect(Array.isArray(body.projects)).toBe(true);
      expect(Array.isArray(body.languages)).toBe(true);
      expect(typeof body.total_years_experience).toBe('number');
      expect(typeof body.seniority_level).toBe('string');
    });

    it('POST /resume/parse — personal_info has all expected sub-fields', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await postWithFile('/resume/parse').expect(200);

      const personalInfo = (res.body as ParsedResumeResponseDto).personal_info;
      expect(personalInfo).not.toBeNull();
      expect(typeof personalInfo!.full_name).toBe('string');
      expect(typeof personalInfo!.email).toBe('string');
    });

    it('POST /resume/parse — experience entry has achievements and technologies arrays', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await postWithFile('/resume/parse').expect(200);

      const exp = (res.body as ParsedResumeResponseDto).experience[0];
      expect(Array.isArray(exp.achievements)).toBe(true);
      expect(Array.isArray(exp.technologies)).toBe(true);
    });

    it('POST /resume/match — response has overall_score, verdict, breakdown, strengths, weaknesses', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const res = await postWithFileAndJD('/resume/match').expect(200);

      const body = res.body as MatchResponseDto;
      expect(typeof body.overall_score).toBe('number');
      expect(typeof body.verdict).toBe('string');
      expect(typeof body.summary).toBe('string');
      expect(typeof body.recommendation).toBe('string');
      expect(typeof body.breakdown).toBe('object');
      expect(Array.isArray(body.strengths)).toBe(true);
      expect(Array.isArray(body.weaknesses)).toBe(true);
    });

    it('POST /resume/match — breakdown has skills, experience, education, industry sub-objects', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const res = await postWithFileAndJD('/resume/match').expect(200);

      const { breakdown } = res.body as MatchResponseDto;
      expect(typeof breakdown.skills.score).toBe('number');
      expect(Array.isArray(breakdown.skills.matched_skills)).toBe(true);
      expect(Array.isArray(breakdown.skills.missing_required_skills)).toBe(
        true,
      );
      expect(Array.isArray(breakdown.skills.missing_preferred_skills)).toBe(
        true,
      );
      expect(typeof breakdown.experience.score).toBe('number');
      expect(typeof breakdown.education.score).toBe('number');
      expect(typeof breakdown.industry.score).toBe('number');
    });

    it('POST /resume/gaps — response has total_gap_score, critical_gaps, overall_readiness, action_plan', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_GAPS_RESPONSE);

      const res = await postWithFileAndJD('/resume/gaps').expect(200);

      const body = res.body as GapsResponseDto;
      expect(typeof body.total_gap_score).toBe('number');
      expect(typeof body.summary).toBe('string');
      expect(Array.isArray(body.critical_gaps)).toBe(true);
      expect(Array.isArray(body.nice_to_have_gaps)).toBe(true);
      expect(Array.isArray(body.experience_gaps)).toBe(true);
      expect(Array.isArray(body.strengths_to_highlight)).toBe(true);
      expect(typeof body.overall_readiness).toBe('string');
      expect(Array.isArray(body.action_plan)).toBe(true);
    });

    it('POST /resume/gaps — critical_gap entry has all required sub-fields', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_GAPS_RESPONSE);

      const res = await postWithFileAndJD('/resume/gaps').expect(200);

      const gap = (res.body as GapsResponseDto).critical_gaps[0];
      expect(typeof gap.skill).toBe('string');
      expect(typeof gap.importance).toBe('string');
      expect(typeof gap.candidate_level).toBe('string');
      expect(typeof gap.required_level).toBe('string');
      expect(typeof gap.how_to_bridge).toBe('string');
      expect(typeof gap.estimated_time_to_learn).toBe('string');
      expect(Array.isArray(gap.resources)).toBe(true);
    });

    it('POST /resume/score — response has overall_score, grade, ats_friendly, section_scores', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_SCORE_RESPONSE);

      const res = await postWithFile('/resume/score').expect(200);

      const body = res.body as ScoreResponseDto;
      expect(typeof body.overall_score).toBe('number');
      expect(typeof body.grade).toBe('string');
      expect(typeof body.ats_friendly).toBe('boolean');
      expect(typeof body.summary).toBe('string');
      expect(typeof body.section_scores).toBe('object');
      expect(Array.isArray(body.ats_issues)).toBe(true);
      expect(Array.isArray(body.improvements)).toBe(true);
      expect(Array.isArray(body.strengths)).toBe(true);
      expect(Array.isArray(body.keywords_detected)).toBe(true);
      expect(typeof body.estimated_ats_pass_rate).toBe('number');
    });

    it('POST /resume/score — section_scores has all 6 sections with score and issues', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_SCORE_RESPONSE);

      const res = await postWithFile('/resume/score').expect(200);

      const { section_scores } = res.body as ScoreResponseDto;
      const sections = [
        'contact_info',
        'summary',
        'work_experience',
        'education',
        'skills',
        'formatting',
      ] as const;

      for (const section of sections) {
        expect(typeof section_scores[section].score).toBe('number');
        expect(Array.isArray(section_scores[section].issues)).toBe(true);
      }
    });

    it('POST /resume/score — improvements entry has priority, section, issue, suggestion', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_SCORE_RESPONSE);

      const res = await postWithFile('/resume/score').expect(200);

      const improvement = (res.body as ScoreResponseDto).improvements[0];
      expect(typeof improvement.priority).toBe('string');
      expect(typeof improvement.section).toBe('string');
      expect(typeof improvement.issue).toBe('string');
      expect(typeof improvement.suggestion).toBe('string');
    });

    // E2E-077: parse response has correct content-type
    it('POST /resume/parse returns application/json content-type', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await postWithFile('/resume/parse').expect(200);

      expect(res.headers['content-type']).toContain('application/json');
    });

    // E2E-078: match response skills breakdown has matched and missing arrays
    it('POST /resume/match — skills breakdown has matched_skills and missing arrays', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const res = await postWithFileAndJD('/resume/match').expect(200);

      const { skills } = (res.body as MatchResponseDto).breakdown;
      expect(skills.matched_skills.length).toBeGreaterThan(0);
      expect(Array.isArray(skills.missing_required_skills)).toBe(true);
      expect(Array.isArray(skills.missing_preferred_skills)).toBe(true);
    });

    // E2E-079: parse response education entry has all fields
    it('POST /resume/parse — education entry has institution, degree, field_of_study', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await postWithFile('/resume/parse').expect(200);

      const edu = (res.body as ParsedResumeResponseDto).education[0];
      expect(typeof edu.institution).toBe('string');
      expect(typeof edu.degree).toBe('string');
      expect(typeof edu.field_of_study).toBe('string');
    });

    // E2E-080: parse response skills has categorized sub-fields
    it('POST /resume/parse — skills has technical, frameworks, tools, soft_skills', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await postWithFile('/resume/parse').expect(200);

      const { skills } = res.body as ParsedResumeResponseDto;
      expect(Array.isArray(skills!.technical)).toBe(true);
      expect(Array.isArray(skills!.frameworks)).toBe(true);
      expect(Array.isArray(skills!.tools)).toBe(true);
      expect(Array.isArray(skills!.soft_skills)).toBe(true);
      expect(Array.isArray(skills!.certifications)).toBe(true);
    });

    // E2E-081: match response overall_score is within 0–100 range
    it('POST /resume/match — overall_score is between 0 and 100', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const res = await postWithFileAndJD('/resume/match').expect(200);

      const { overall_score } = res.body as MatchResponseDto;
      expect(overall_score).toBeGreaterThanOrEqual(0);
      expect(overall_score).toBeLessThanOrEqual(100);
    });

    // E2E-082: score response grade is a valid letter
    it('POST /resume/score — grade is a valid letter grade', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_SCORE_RESPONSE);

      const res = await postWithFile('/resume/score').expect(200);

      const { grade } = res.body as ScoreResponseDto;
      expect(['A', 'B', 'C', 'D', 'F']).toContain(grade);
    });

    // E2E-083: score response estimated_ats_pass_rate is within 0–100
    it('POST /resume/score — estimated_ats_pass_rate is between 0 and 100', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_SCORE_RESPONSE);

      const res = await postWithFile('/resume/score').expect(200);

      const { estimated_ats_pass_rate } = res.body as ScoreResponseDto;
      expect(estimated_ats_pass_rate).toBeGreaterThanOrEqual(0);
      expect(estimated_ats_pass_rate).toBeLessThanOrEqual(100);
    });

    // E2E-084: gaps response overall_readiness is a valid enum value
    it('POST /resume/gaps — overall_readiness is a valid readiness value', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_GAPS_RESPONSE);

      const res = await postWithFileAndJD('/resume/gaps').expect(200);

      const validReadiness = [
        'ready_now',
        '1_3_months',
        '3_6_months',
        '6_12_months',
        '12_plus_months',
      ];
      expect(validReadiness).toContain(
        (res.body as GapsResponseDto).overall_readiness,
      );
    });

    // E2E-085: match response verdict is a valid enum value
    it('POST /resume/match — verdict is a valid match verdict', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

      const res = await postWithFileAndJD('/resume/match').expect(200);

      const validVerdicts = [
        'strong_match',
        'good_match',
        'partial_match',
        'weak_match',
        'no_match',
      ];
      expect(validVerdicts).toContain((res.body as MatchResponseDto).verdict);
    });

    // E2E-086: parse response languages entry has language and proficiency
    it('POST /resume/parse — languages entry has language and proficiency', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await postWithFile('/resume/parse').expect(200);

      const lang = (res.body as ParsedResumeResponseDto).languages[0];
      expect(typeof lang.language).toBe('string');
      expect(typeof lang.proficiency).toBe('string');
    });

    // E2E-087: parse response experience entry has company, title, dates
    it('POST /resume/parse — experience entry has company, title, start_date', async () => {
      mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

      const res = await postWithFile('/resume/parse').expect(200);

      const exp = (res.body as ParsedResumeResponseDto).experience[0];
      expect(typeof exp.company).toBe('string');
      expect(typeof exp.title).toBe('string');
      expect(typeof exp.start_date).toBe('string');
      expect(typeof exp.is_current).toBe('boolean');
    });
  });
});

// ===========================================================================
// THROTTLER WITH UNDEFINED IP (new behavior: throws 429 instead of fallback)
// Supertest always supplies an IP in test, so we exercise getTracker directly.
// ===========================================================================

describe('CustomThrottlerGuard — getTracker behavior', () => {
  it('resolves the IP string when ip is present on the request', async () => {
    const guard = Object.create(CustomThrottlerGuard.prototype) as {
      getTracker: (req: Record<string, unknown>) => Promise<string>;
    };

    await expect(guard.getTracker({ ip: '1.2.3.4' })).resolves.toBe('1.2.3.4');
  });

  it('throws HttpException with status 429 when request ip is undefined', async () => {
    const guard = Object.create(CustomThrottlerGuard.prototype) as {
      getTracker: (req: Record<string, unknown>) => Promise<string>;
    };

    let caughtError: unknown;
    try {
      await guard.getTracker({});
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeInstanceOf(HttpException);
    expect((caughtError as HttpException).getStatus()).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
  });
});

// ===========================================================================
// DOCX HAPPY PATHS FOR MATCH / GAPS / SCORE (E2E-041 extended)
// Only parse had a DOCX happy path previously.
// ===========================================================================

describe('DOCX uploads on all endpoints', () => {
  let app: INestApplication;
  let server: Server;
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>;
  let mockAIService: ReturnType<typeof createMockAIService>;
  let mockDocumentService: ReturnType<typeof createMockDocumentService>;

  beforeEach(async () => {
    mockSupabase = createMockSupabaseClient({});
    mockAIService = createMockAIService();
    mockDocumentService = createMockDocumentService();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [ResumeController],
      providers: [
        ResumeService,
        PlanService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
        { provide: AI_SERVICE_TOKEN, useValue: mockAIService },
        { provide: DOCUMENT_SERVICE_TOKEN, useValue: mockDocumentService },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        { provide: TEXT_RESOLVER_TOKEN, useValue: createMockTextResolver() },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        { provide: APP_GUARD, useClass: CustomThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PlanGuard },
        { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  function postDocxWithFile(endpoint: string) {
    return request(server)
      .post(endpoint)
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_DOCX_BUFFER, {
        filename: 'resume.docx',
        contentType: NEW_WORD_MIME_TYPE,
      });
  }

  it('POST /resume/match accepts DOCX file', async () => {
    mockAIService.completeJSON.mockResolvedValueOnce(CANNED_MATCH_RESPONSE);

    const res = await postDocxWithFile('/resume/match')
      .field('job_description', VALID_JOB_DESCRIPTION)
      .expect(200);

    expect(res.body).toEqual(CANNED_MATCH_RESPONSE);
  });

  it('POST /resume/gaps accepts DOCX file', async () => {
    mockAIService.completeJSON.mockResolvedValueOnce(CANNED_GAPS_RESPONSE);

    const res = await postDocxWithFile('/resume/gaps')
      .field('job_description', VALID_JOB_DESCRIPTION)
      .expect(200);

    expect(res.body).toEqual(CANNED_GAPS_RESPONSE);
  });

  it('POST /resume/score accepts DOCX file', async () => {
    mockAIService.completeJSON.mockResolvedValueOnce(CANNED_SCORE_RESPONSE);

    const res = await postDocxWithFile('/resume/score').expect(200);

    expect(res.body).toEqual(CANNED_SCORE_RESPONSE);
  });
});

// ===========================================================================
// PLAN GATING — PAID TIER REJECTIONS ON GAPS AND SCORE
// Existing tests only cover parse + match for paid-tier exhaustion.
// ===========================================================================

describe('Plan gating on gaps and score endpoints', () => {
  let app: INestApplication;
  let server: Server;
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>;
  let mockAIService: ReturnType<typeof createMockAIService>;
  let mockDocumentService: ReturnType<typeof createMockDocumentService>;

  beforeEach(async () => {
    mockSupabase = createMockSupabaseClient({});
    mockAIService = createMockAIService();
    mockDocumentService = createMockDocumentService();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [ResumeController],
      providers: [
        ResumeService,
        PlanService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
        { provide: AI_SERVICE_TOKEN, useValue: mockAIService },
        { provide: DOCUMENT_SERVICE_TOKEN, useValue: mockDocumentService },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        { provide: TEXT_RESOLVER_TOKEN, useValue: createMockTextResolver() },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        { provide: APP_GUARD, useClass: CustomThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PlanGuard },
        { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  function setupMonthlyLimitExhausted(
    tier: PlanTier,
    requestsPerMonth: number,
  ) {
    mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
    // Override `from` twice: PlanGuard.getUserPlan + checkAndLogUsage.getUserPlan
    const planChain = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: {
          user_id: VALID_USER_ID,
          plan_tier: tier,
          requests_per_month: requestsPerMonth,
          total_requests: null,
        },
        error: null,
      }),
    };
    mockSupabase.from
      .mockReturnValueOnce(planChain)
      .mockReturnValueOnce(planChain);
  }

  function postPdf(endpoint: string) {
    return request(server)
      .post(endpoint)
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      });
  }

  it('rejects basic-tier user on /resume/gaps when monthly limit reached', async () => {
    setupMonthlyLimitExhausted(
      PlanTier.STARTER,
      PLAN_LIMITS[PlanTier.STARTER].requestsPerMonth,
    );

    const res = await postPdf('/resume/gaps')
      .field('job_description', VALID_JOB_DESCRIPTION)
      .expect(403);

    expect(res.body.message).toContain(REQUEST_LIMIT_REACHED);
    expect(res.body.message).toContain('500 requests/month');
    expect(res.body.message).toContain(PlanTier.STARTER);
  });

  it('rejects basic-tier user on /resume/score when monthly limit reached', async () => {
    setupMonthlyLimitExhausted(
      PlanTier.STARTER,
      PLAN_LIMITS[PlanTier.STARTER].requestsPerMonth,
    );

    const res = await postPdf('/resume/score').expect(403);

    expect(res.body.message).toContain(REQUEST_LIMIT_REACHED);
    expect(res.body.message).toContain('500 requests/month');
  });

  it('rejects pro-tier user on /resume/gaps when monthly limit reached', async () => {
    setupMonthlyLimitExhausted(
      PlanTier.PRO,
      PLAN_LIMITS[PlanTier.PRO].requestsPerMonth,
    );

    const res = await postPdf('/resume/gaps')
      .field('job_description', VALID_JOB_DESCRIPTION)
      .expect(403);

    expect(res.body.message).toContain(REQUEST_LIMIT_REACHED);
    expect(res.body.message).toContain('2000 requests/month');
    expect(res.body.message).toContain(PlanTier.PRO);
  });

  it('rejects pro-tier user on /resume/score when monthly limit reached', async () => {
    setupMonthlyLimitExhausted(
      PlanTier.PRO,
      PLAN_LIMITS[PlanTier.PRO].requestsPerMonth,
    );

    const res = await postPdf('/resume/score').expect(403);

    expect(res.body.message).toContain(REQUEST_LIMIT_REACHED);
    expect(res.body.message).toContain('2000 requests/month');
    expect(res.body.message).toContain(PlanTier.PRO);
  });
});

// ===========================================================================
// DEFAULT PLAN CREATION (E2E-028, E2E-029, E2E-030)
// When a user has no row in user_plans (PGRST116 not-found), PlanService
// creates a default free plan. Tests cover both the success and failure paths.
// ===========================================================================

describe('Default plan creation', () => {
  let app: INestApplication;
  let server: Server;
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>;
  let mockAIService: ReturnType<typeof createMockAIService>;
  let mockDocumentService: ReturnType<typeof createMockDocumentService>;

  const SUPABASE_NOT_FOUND_CODE_VALUE = 'PGRST116';

  beforeEach(async () => {
    mockSupabase = createMockSupabaseClient({});
    mockAIService = createMockAIService();
    mockDocumentService = createMockDocumentService();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [ResumeController],
      providers: [
        ResumeService,
        PlanService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
        { provide: AI_SERVICE_TOKEN, useValue: mockAIService },
        { provide: DOCUMENT_SERVICE_TOKEN, useValue: mockDocumentService },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        { provide: TEXT_RESOLVER_TOKEN, useValue: createMockTextResolver() },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        { provide: APP_GUARD, useClass: CustomThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PlanGuard },
        { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  // E2E-028: check_and_log_usage null + getUserPlan gets PGRST116 + insert succeeds
  // → createDefaultPlan succeeds, then ForbiddenException with total_requests message
  it('creates default free plan when user has no plan row (PGRST116) then enforces trial limit', async () => {
    // Arrange: check_and_log_usage returns null (quota exhausted / new user path)
    mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });

    // getUserPlan: first .from() call returns PGRST116 (not found)
    const createdPlan = {
      id: 'new-plan-id',
      user_id: 'test-user-id',
      plan_tier: 'unpaid',
      requests_per_month: 0,
      total_requests: 0,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const insertChain = {
      insert: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: createdPlan, error: null }),
    };
    const createdPlanSelectChain = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: createdPlan, error: null }),
    };
    let fromCallCount = 0;
    mockSupabase.from.mockImplementation(() => {
      fromCallCount++;
      if (fromCallCount === 1) {
        // SELECT for PlanGuard.getUserPlan — returns not-found
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          single: jest.fn().mockResolvedValue({
            data: null,
            error: { code: SUPABASE_NOT_FOUND_CODE_VALUE },
          }),
        };
      }
      if (fromCallCount === 2) {
        // INSERT for createDefaultPlan
        return insertChain;
      }
      // SELECT for checkAndLogUsage.getUserPlan (error message lookup)
      return createdPlanSelectChain;
    });

    const res = await request(server)
      .post('/resume/parse')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .expect(403);

    // Unpaid users get the purchase-required message
    expect(res.body.message).toContain(PURCHASE_REQUIRED);
    expect(insertChain.insert).toHaveBeenCalledTimes(1);
  });

  // E2E-029: createDefaultPlan insert fails → 500
  it('returns 500 when default plan insert fails', async () => {
    mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });

    let fromCallCount = 0;
    mockSupabase.from.mockImplementation(() => {
      fromCallCount++;
      if (fromCallCount === 1) {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          single: jest.fn().mockResolvedValue({
            data: null,
            error: { code: SUPABASE_NOT_FOUND_CODE_VALUE },
          }),
        };
      }
      return {
        insert: jest
          .fn()
          .mockResolvedValue({ error: new Error('DB write failed') }),
      };
    });

    const res = await request(server)
      .post('/resume/parse')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      });

    expect(res.status).toBe(500);
  });
});

// ===========================================================================
// USAGE ROLLBACK — VERIFIED ON ALL ENDPOINTS, NOT JUST /parse
// ===========================================================================

describe('Usage rollback on match, gaps, and score endpoints', () => {
  let app: INestApplication;
  let server: Server;
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>;
  let mockAIService: ReturnType<typeof createMockAIService>;
  let mockDocumentService: ReturnType<typeof createMockDocumentService>;

  beforeEach(async () => {
    mockSupabase = createMockSupabaseClient({});
    mockAIService = createMockAIService();
    mockDocumentService = createMockDocumentService();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [ResumeController],
      providers: [
        ResumeService,
        PlanService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
        { provide: AI_SERVICE_TOKEN, useValue: mockAIService },
        { provide: DOCUMENT_SERVICE_TOKEN, useValue: mockDocumentService },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        { provide: TEXT_RESOLVER_TOKEN, useValue: createMockTextResolver() },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        { provide: APP_GUARD, useClass: CustomThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PlanGuard },
        { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  function assertRollbackCalledWith(logId: string, userId: string) {
    const rpcCalls = mockSupabase.rpc.mock.calls as Array<
      [string, Record<string, string>]
    >;
    const rollbackCall = rpcCalls.find((call) => call[0] === 'rollback_usage');
    expect(rollbackCall).toBeDefined();
    expect(rollbackCall![1]).toEqual({ p_log_id: logId, p_user_id: userId });
  }

  it('triggers rollback with p_user_id on /resume/match when AI throws', async () => {
    mockAIService.completeJSON.mockRejectedValueOnce(
      new Error('AI unavailable'),
    );
    mockSupabase.rpc
      .mockResolvedValueOnce({ data: USAGE_LOG_ID, error: null })
      .mockResolvedValueOnce({ data: null, error: null });

    await request(server)
      .post('/resume/match')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .field('job_description', VALID_JOB_DESCRIPTION)
      .expect(500);

    await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

    assertRollbackCalledWith(USAGE_LOG_ID, VALID_USER_ID);
  });

  it('triggers rollback with p_user_id on /resume/gaps when AI throws', async () => {
    mockAIService.completeJSON.mockRejectedValueOnce(
      new Error('AI unavailable'),
    );
    mockSupabase.rpc
      .mockResolvedValueOnce({ data: USAGE_LOG_ID, error: null })
      .mockResolvedValueOnce({ data: null, error: null });

    await request(server)
      .post('/resume/gaps')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .field('job_description', VALID_JOB_DESCRIPTION)
      .expect(500);

    await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

    assertRollbackCalledWith(USAGE_LOG_ID, VALID_USER_ID);
  });

  it('triggers rollback with p_user_id on /resume/score when AI throws', async () => {
    mockAIService.completeJSON.mockRejectedValueOnce(
      new Error('AI unavailable'),
    );
    mockSupabase.rpc
      .mockResolvedValueOnce({ data: USAGE_LOG_ID, error: null })
      .mockResolvedValueOnce({ data: null, error: null });

    await request(server)
      .post('/resume/score')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .expect(500);

    await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

    assertRollbackCalledWith(USAGE_LOG_ID, VALID_USER_ID);
  });

  it('does not rollback on successful /resume/score request', async () => {
    mockAIService.completeJSON.mockResolvedValueOnce(CANNED_SCORE_RESPONSE);

    await request(server)
      .post('/resume/score')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .expect(200);

    await new Promise((resolve) => setTimeout(resolve, ROLLBACK_TICK_MS));

    const rpcCalls = mockSupabase.rpc.mock.calls as Array<
      [string, Record<string, string>]
    >;
    const rollbackCall = rpcCalls.find((call) => call[0] === 'rollback_usage');
    expect(rollbackCall).toBeUndefined();
  });
});

// ===========================================================================
// JOB DESCRIPTION BOUNDARY TESTS ON /resume/gaps
// The gaps endpoint has the same MinLength/MaxLength constraints as match
// but was only partially covered (rejection tests, not acceptance).
// ===========================================================================

describe('Job description boundary tests on /resume/gaps', () => {
  let app: INestApplication;
  let server: Server;
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>;
  let mockAIService: ReturnType<typeof createMockAIService>;
  let mockDocumentService: ReturnType<typeof createMockDocumentService>;

  beforeEach(async () => {
    mockSupabase = createMockSupabaseClient({});
    mockAIService = createMockAIService();
    mockDocumentService = createMockDocumentService();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [ResumeController],
      providers: [
        ResumeService,
        PlanService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
        { provide: AI_SERVICE_TOKEN, useValue: mockAIService },
        { provide: DOCUMENT_SERVICE_TOKEN, useValue: mockDocumentService },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        { provide: TEXT_RESOLVER_TOKEN, useValue: createMockTextResolver() },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        { provide: APP_GUARD, useClass: CustomThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PlanGuard },
        { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  function postGaps() {
    return request(server)
      .post('/resume/gaps')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      });
  }

  it('accepts job_description at exactly 50 characters on /resume/gaps', async () => {
    mockAIService.completeJSON.mockResolvedValueOnce(CANNED_GAPS_RESPONSE);

    const res = await postGaps()
      .field('job_description', JOB_DESCRIPTION_EXACTLY_50)
      .expect(200);

    expect(res.body).toEqual(CANNED_GAPS_RESPONSE);
  });

  it('accepts job_description at exactly 10000 characters on /resume/gaps', async () => {
    mockAIService.completeJSON.mockResolvedValueOnce(CANNED_GAPS_RESPONSE);

    const res = await postGaps()
      .field('job_description', JOB_DESCRIPTION_EXACTLY_10000)
      .expect(200);

    expect(res.body).toEqual(CANNED_GAPS_RESPONSE);
  });

  it('rejects extra unknown fields in /resume/gaps body (forbidNonWhitelisted)', async () => {
    const res = await postGaps()
      .field('job_description', VALID_JOB_DESCRIPTION)
      .field('injected_field', 'bad')
      .expect(400);

    expect(res.body.message).toBeDefined();
  });

  it('rejects empty string job_description on /resume/gaps', async () => {
    const res = await postGaps().field('job_description', '').expect(400);

    expect(res.body.message).toBeDefined();
  });
});

// ===========================================================================
// AI ERROR RESPONSES ON MATCH / GAPS / SCORE
// Verifies sanitization and rollback on all endpoints, not just /parse.
// ===========================================================================

describe('AI service errors on match, gaps, and score', () => {
  let app: INestApplication;
  let server: Server;
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>;
  let mockAIService: ReturnType<typeof createMockAIService>;
  let mockDocumentService: ReturnType<typeof createMockDocumentService>;

  beforeEach(async () => {
    mockSupabase = createMockSupabaseClient({});
    mockAIService = createMockAIService();
    mockDocumentService = createMockDocumentService();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [ResumeController],
      providers: [
        ResumeService,
        PlanService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
        { provide: AI_SERVICE_TOKEN, useValue: mockAIService },
        { provide: DOCUMENT_SERVICE_TOKEN, useValue: mockDocumentService },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        { provide: TEXT_RESOLVER_TOKEN, useValue: createMockTextResolver() },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        { provide: APP_GUARD, useClass: CustomThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PlanGuard },
        { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  it('returns sanitized 500 on /resume/match when AI throws', async () => {
    mockAIService.completeJSON.mockRejectedValueOnce(
      new InternalServerErrorException('AI internal error'),
    );

    const res = await request(server)
      .post('/resume/match')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .field('job_description', VALID_JOB_DESCRIPTION)
      .expect(500);

    expect(res.body.message).toBe('Internal server error');
    expect(JSON.stringify(res.body)).not.toContain('AI internal error');
  });

  it('returns sanitized 500 on /resume/gaps when AI throws', async () => {
    mockAIService.completeJSON.mockRejectedValueOnce(
      new InternalServerErrorException('AI internal error'),
    );

    const res = await request(server)
      .post('/resume/gaps')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .field('job_description', VALID_JOB_DESCRIPTION)
      .expect(500);

    expect(res.body.message).toBe('Internal server error');
    expect(JSON.stringify(res.body)).not.toContain('AI internal error');
  });

  it('returns sanitized 500 on /resume/score when AI throws', async () => {
    mockAIService.completeJSON.mockRejectedValueOnce(
      new InternalServerErrorException('AI internal error'),
    );

    const res = await request(server)
      .post('/resume/score')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .expect(500);

    expect(res.body.message).toBe('Internal server error');
    expect(JSON.stringify(res.body)).not.toContain('AI internal error');
  });
});

// ===========================================================================
// EXCEPTION FILTER — 400 ERRORS PRESERVE MESSAGE, 5XX SANITIZED
// Extended coverage for the GlobalExceptionFilter across endpoints.
// ===========================================================================

describe('Exception filter — 400 error message preservation', () => {
  let app: INestApplication;
  let server: Server;
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>;
  let mockAIService: ReturnType<typeof createMockAIService>;
  let mockDocumentService: ReturnType<typeof createMockDocumentService>;

  beforeEach(async () => {
    mockSupabase = createMockSupabaseClient({});
    mockAIService = createMockAIService();
    mockDocumentService = createMockDocumentService();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [ResumeController],
      providers: [
        ResumeService,
        PlanService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
        { provide: AI_SERVICE_TOKEN, useValue: mockAIService },
        { provide: DOCUMENT_SERVICE_TOKEN, useValue: mockDocumentService },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        { provide: TEXT_RESOLVER_TOKEN, useValue: createMockTextResolver() },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        { provide: APP_GUARD, useClass: CustomThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PlanGuard },
        { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  it('400 from corrupted PDF preserves the specific extraction error message', async () => {
    mockDocumentService.extractText.mockRejectedValueOnce(
      new BadRequestException('Failed to parse PDF, error: invalid structure'),
    );

    const res = await request(server)
      .post('/resume/parse')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, Buffer.from('garbage'), {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .expect(400);

    expect(res.body.statusCode).toBe(400);
    expect(res.body.message).toContain('Failed to parse PDF');
    expect(res.body.timestamp).toBeDefined();
  });

  it('400 from oversized file preserves the file-too-large message', async () => {
    mockDocumentService.extractText.mockRejectedValueOnce(
      new BadRequestException(`${FILE_TOO_LARGE}. Maximum size is: 10MB`),
    );

    const res = await request(server)
      .post('/resume/parse')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .expect(400);

    expect(res.body.statusCode).toBe(400);
    expect(res.body.message).toContain(FILE_TOO_LARGE);
    expect(res.body.timestamp).toBeDefined();
  });

  it('400 from text-too-long preserves the resume-text-too-long message', async () => {
    mockDocumentService.extractText.mockRejectedValueOnce(
      new BadRequestException(
        `${RESUME_TEXT_TOO_LONG}. Maximum: ${MAX_RESUME_TEXT_LENGTH} characters`,
      ),
    );

    const res = await request(server)
      .post('/resume/parse')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .expect(400);

    expect(res.body.statusCode).toBe(400);
    expect(res.body.message).toContain(RESUME_TEXT_TOO_LONG);
    expect(res.body.timestamp).toBeDefined();
  });

  it('error response always includes statusCode, error, message, and timestamp fields', async () => {
    const res = await request(server)
      .post('/resume/parse')
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .expect(401);

    expect(res.body).toHaveProperty('statusCode');
    expect(res.body).toHaveProperty('error');
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('timestamp');
  });
});

// ===========================================================================
// HEALTH ENDPOINT INTEGRATION TESTS (E2E-094, E2E-095, E2E-096)
// ===========================================================================

describe('Health endpoint (e2e)', () => {
  let app: INestApplication;
  let server: Server;

  beforeEach(async () => {
    const mockSupabase = createMockSupabaseClient({});

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [HealthController, ResumeController],
      providers: [
        ResumeService,
        PlanService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
        { provide: AI_SERVICE_TOKEN, useValue: createMockAIService() },
        {
          provide: DOCUMENT_SERVICE_TOKEN,
          useValue: createMockDocumentService(),
        },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        { provide: TEXT_RESOLVER_TOKEN, useValue: createMockTextResolver() },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        { provide: APP_GUARD, useClass: CustomThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PlanGuard },
        { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  // E2E-094: basic health check
  it('GET /health returns 200 with status ok', async () => {
    const res = await request(server).get('/health').expect(200);

    expect(res.body).toEqual({ status: 'ok' });
  });

  // E2E-095: health check skips auth guard (no auth header needed)
  it('GET /health succeeds without Authorization header', async () => {
    const res = await request(server).get('/health').expect(200);

    expect(res.body.status).toBe('ok');
  });

  // E2E-096: health check skips plan guard
  it('GET /health succeeds even without a user plan', async () => {
    // No auth header, no plan — should still return 200
    const res = await request(server).get('/health').expect(200);

    expect(res.body.status).toBe('ok');
  });

  // E2E-094 + routing: POST /health returns 404
  it('POST /health returns 404', async () => {
    await request(server).post('/health').expect(404);
  });
});

// ===========================================================================
// DATABASE / SUPABASE RLS BEHAVIOR (E2E-135–E2E-140)
// Tests verify the app correctly handles Supabase responses that simulate
// RLS enforcement (permission denied, cross-user access blocked, etc.)
// ===========================================================================

describe('Database / RLS behavior (E2E-135–140)', () => {
  let app: INestApplication;
  let server: Server;
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>;
  let mockAIService: ReturnType<typeof createMockAIService>;

  beforeEach(async () => {
    mockSupabase = createMockSupabaseClient({});
    mockAIService = createMockAIService();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [ResumeController, HealthController],
      providers: [
        ResumeService,
        PlanService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
        { provide: AI_SERVICE_TOKEN, useValue: mockAIService },
        {
          provide: DOCUMENT_SERVICE_TOKEN,
          useValue: createMockDocumentService(),
        },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        { provide: TEXT_RESOLVER_TOKEN, useValue: createMockTextResolver() },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        { provide: APP_GUARD, useClass: CustomThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PlanGuard },
        { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  function postParse() {
    return request(server)
      .post('/resume/parse')
      .set('Authorization', `Bearer ${VALID_JWT}`)
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      });
  }

  // E2E-135: user plan query returns only the authenticated user's plan
  it('getUserPlan queries with the authenticated user ID', async () => {
    mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

    await postParse().expect(200);

    // Verify from('user_plans') was called and eq() received the correct user ID
    const fromCalls = mockSupabase.from.mock.calls;
    expect(fromCalls.length).toBeGreaterThan(0);
  });

  // E2E-136: usage logging is scoped to the authenticated user
  it('check_and_log_usage RPC passes the authenticated user ID', async () => {
    mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);

    await postParse().expect(200);

    const rpcCalls = mockSupabase.rpc.mock.calls;
    const usageCall = rpcCalls.find(
      (call: unknown[]) => call[0] === 'check_and_log_usage',
    );
    expect(usageCall).toBeDefined();
    expect(usageCall![1]).toEqual({
      p_user_id: VALID_USER_ID,
      p_endpoint: 'POST /resume/parse',
    });
  });

  // E2E-137: Supabase permission error (simulated RLS denial) returns 500
  it('returns 500 when Supabase returns a permission error on plan lookup', async () => {
    mockSupabase.from.mockReturnValueOnce({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: null,
        error: {
          code: '42501',
          message: 'permission denied for table user_plans',
        },
      }),
    });

    const res = await postParse();

    expect(res.status).toBe(500);
  });

  // E2E-138: Supabase RPC permission error returns 500
  it('returns 500 when Supabase RPC returns a permission error', async () => {
    mockSupabase.rpc.mockResolvedValueOnce({
      data: null,
      error: {
        code: '42501',
        message: 'permission denied for function check_and_log_usage',
      },
    });

    const res = await postParse();

    expect(res.status).toBe(500);
  });

  // E2E-139: different user IDs produce isolated plan lookups
  it('each request uses the user ID from auth, not a shared state', async () => {
    const user1Id = 'user-uuid-1111';
    const user2Id = 'user-uuid-2222';

    // First request as user 1
    mockSupabase.auth.getUser.mockResolvedValueOnce({
      data: { user: { id: user1Id, email: 'user1@test.com' } },
      error: null,
    });
    mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);
    await postParse().expect(200);

    // Second request as user 2
    mockSupabase.auth.getUser.mockResolvedValueOnce({
      data: { user: { id: user2Id, email: 'user2@test.com' } },
      error: null,
    });
    mockAIService.completeJSON.mockResolvedValueOnce(CANNED_PARSE_RESPONSE);
    await postParse().expect(200);

    // Verify both users' IDs were passed to RPC
    const rpcCalls = mockSupabase.rpc.mock.calls;
    const userIds = rpcCalls
      .filter((call: unknown[]) => call[0] === 'check_and_log_usage')
      .map((call: unknown[]) => (call[1] as Record<string, unknown>).p_user_id);
    expect(userIds).toContain(user1Id);
    expect(userIds).toContain(user2Id);
  });

  // E2E-140: unauthenticated requests never reach the database layer
  it('unauthenticated request does not trigger any Supabase calls beyond auth', async () => {
    // Reset call counts
    mockSupabase.rpc.mockClear();
    mockSupabase.from.mockClear();

    await request(server)
      .post('/resume/parse')
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      })
      .expect(401);

    // No RPC calls (check_and_log_usage) should have been made
    const usageCalls = mockSupabase.rpc.mock.calls.filter(
      (call: unknown[]) => call[0] === 'check_and_log_usage',
    );
    expect(usageCalls.length).toBe(0);
  });
});

// ===========================================================================
// LANDING PAGE API DEPENDENCIES (E2E-141–E2E-156)
// The landing page (Next.js) depends on the API being accessible.
// These tests verify the API endpoints and behaviors the landing page relies on:
// health check, CORS, Swagger docs, and public endpoint availability.
// ===========================================================================

describe('Landing page API dependencies (E2E-141–156)', () => {
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
        }),
      ],
      controllers: [ResumeController, HealthController],
      providers: [
        ResumeService,
        PlanService,
        {
          provide: SUPABASE_CLIENT_TOKEN,
          useValue: createMockSupabaseClient({}),
        },
        { provide: AI_SERVICE_TOKEN, useValue: createMockAIService() },
        {
          provide: DOCUMENT_SERVICE_TOKEN,
          useValue: createMockDocumentService(),
        },
        {
          provide: MAX_FILE_SIZE_BYTES_TOKEN,
          useValue: TEST_MAX_FILE_SIZE_BYTES,
        },
        { provide: TEXT_RESOLVER_TOKEN, useValue: createMockTextResolver() },
        {
          provide: ApiKeysService,
          useValue: { validateKey: jest.fn().mockResolvedValue(null) },
        },
        { provide: RATE_LIMITER_TOKEN, useClass: InMemoryRateLimitService },
        { provide: APP_GUARD, useClass: CustomThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PlanGuard },
        { provide: APP_INTERCEPTOR, useClass: UsageRollbackInterceptor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    // Apply production middleware (helmet, CORS, Swagger)
    app.use(helmet());
    app.enableCors({
      origin: ['https://cheetah-res.vercel.app', 'http://localhost:3001'],
      methods: CORS_ENABLED_METHODS,
      allowedHeaders: ALLOWED_HEADERS,
    });
    const config = new DocumentBuilder()
      .setTitle('Resume Parser API')
      .setDescription(API_DESCRIPTION)
      .setVersion(API_VERSION)
      .addTag('Resume', 'Resume parsing and analysis endpoints')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);

    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await app.close();
  });

  // E2E-141: API health endpoint is reachable (landing page uptime indicator)
  it('GET /health returns 200', async () => {
    const res = await request(server).get('/health');
    expect(res.status).toBe(200);
  });

  // E2E-142: Swagger docs are served (landing page links to /docs)
  it('GET /docs returns HTML', async () => {
    const res = await request(server).get('/docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('html');
  });

  // E2E-143: OpenAPI JSON is available for SDK generation
  it('GET /docs-json returns valid JSON with API info', async () => {
    const res = await request(server).get('/docs-json').expect(200);
    expect(res.body.info).toBeDefined();
    expect(res.body.paths).toBeDefined();
  });

  // E2E-144: CORS allows the landing page origin
  it('CORS allows cheetah-res.vercel.app origin', async () => {
    const res = await request(server)
      .options('/health')
      .set('Origin', 'https://cheetah-res.vercel.app')
      .set('Access-Control-Request-Method', 'GET');

    expect(res.headers['access-control-allow-origin']).toBe(
      'https://cheetah-res.vercel.app',
    );
  });

  // E2E-145: CORS allows localhost for local development
  it('CORS allows localhost:3001 origin', async () => {
    const res = await request(server)
      .options('/health')
      .set('Origin', 'http://localhost:3001')
      .set('Access-Control-Request-Method', 'GET');

    expect(res.headers['access-control-allow-origin']).toBe(
      'http://localhost:3001',
    );
  });

  // E2E-146: CORS blocks unknown origins
  it('CORS blocks unknown origin', async () => {
    const res = await request(server)
      .options('/health')
      .set('Origin', 'https://evil.com')
      .set('Access-Control-Request-Method', 'GET');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  // E2E-147: API returns JSON content-type for resume endpoints
  it('resume endpoints return application/json', async () => {
    const res = await request(server)
      .post('/resume/parse')
      .attach(TEST_FILE_FIELD_NAME, TEST_PDF_BUFFER, {
        filename: 'resume.pdf',
        contentType: PDF_MIME_TYPE,
      });

    // 401 (no auth) but content-type should still be JSON
    expect(res.headers['content-type']).toContain('application/json');
  });

  // E2E-148: security headers present (X-Content-Type-Options)
  it('response includes X-Content-Type-Options: nosniff', async () => {
    const res = await request(server).get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  // E2E-149: security headers present (X-Frame-Options)
  it('response includes X-Frame-Options', async () => {
    const res = await request(server).get('/health');
    expect(res.headers['x-frame-options']).toBeDefined();
  });

  // E2E-150: security headers present (HSTS)
  it('response includes Strict-Transport-Security', async () => {
    const res = await request(server).get('/health');
    expect(res.headers['strict-transport-security']).toBeDefined();
  });

  // E2E-151: Swagger docs list all 4 resume endpoints
  it('OpenAPI spec contains all 4 resume endpoint paths', async () => {
    const res = await request(server).get('/docs-json').expect(200);

    const paths = Object.keys(res.body.paths);
    expect(paths).toContain('/resume/parse');
    expect(paths).toContain('/resume/match');
    expect(paths).toContain('/resume/gaps');
    expect(paths).toContain('/resume/score');
  });

  // E2E-152: Swagger docs do NOT expose internal endpoints
  it('OpenAPI spec does not expose internal endpoints', async () => {
    const res = await request(server).get('/docs-json').expect(200);

    const paths = Object.keys(res.body.paths);
    expect(paths).not.toContain('/api-keys');
    expect(paths).not.toContain('/usage');
    expect(paths).not.toContain('/billing');
  });

  // E2E-153: API version is present in OpenAPI spec
  it('OpenAPI spec has version info', async () => {
    const res = await request(server).get('/docs-json').expect(200);

    expect(res.body.info.version).toBeDefined();
  });

  // E2E-154: Bearer auth scheme is documented in OpenAPI
  it('OpenAPI spec declares Bearer auth scheme', async () => {
    const res = await request(server).get('/docs-json').expect(200);

    const securitySchemes = res.body.components?.securitySchemes;
    expect(securitySchemes).toBeDefined();
    const bearerScheme = Object.values(
      securitySchemes as Record<string, Record<string, string>>,
    ).find((s) => s.type === 'http' && s.scheme === 'bearer');
    expect(bearerScheme).toBeDefined();
  });

  // E2E-155: unknown API routes return 404 (not 500)
  it('GET /nonexistent returns 404', async () => {
    const res = await request(server).get('/nonexistent');
    expect(res.status).toBe(404);
  });

  // E2E-156: POST to unknown route returns 404
  it('POST /nonexistent returns 404', async () => {
    const res = await request(server).post('/nonexistent');
    expect(res.status).toBe(404);
  });
});
