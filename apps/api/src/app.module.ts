import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { createClient } from '@supabase/supabase-js';
import Redis from 'ioredis';
import type { Database } from './types/database.types';
import { LoggerModule } from 'nestjs-pino';
import type { AIService } from './ai/ai.service';
import { AnthropicModel } from './anthropic-models';
import { AuthGuard } from './auth/auth.guard';
import { ClaudeService } from './claude/claude.service';
import {
  AI_SERVICE_TOKEN,
  DOCUMENT_SERVICE_TOKEN,
  MAX_FILE_SIZE_BYTES_TOKEN,
  MSWORD_MIME_TYPE,
  NEW_WORD_MIME_TYPE,
  PDF_MIME_TYPE,
  POLAR_WEBHOOK_SECRET_TOKEN,
  REDIS_CLIENT_TOKEN,
  SUPABASE_CLIENT_TOKEN,
  SUPABASE_SCHEMA,
  TEXT_RESOLVER_TOKEN,
  THROTTLE_LIMIT,
  THROTTLE_TTL_MS,
} from './consts';
import { validate } from './config/env.validation';
import { DocumentService } from './document/document.service';
import { GeminiModel } from './gemini-models';
import { GeminiService } from './gemini/gemini.service';
import { HealthController } from './health/health.controller';
import { getMaxFileSizeBytes } from './helpers';
import { PlanGuard } from './plan/plan.guard';
import {
  RATE_LIMITER_TOKEN,
  REDIS_MAX_RETRIES_PER_REQUEST,
} from './plan/rate-limit.constants';
import { RedisRateLimitService } from './plan/redis-rate-limit.service';
import { PlanService } from './plan/plan.service';
import { UsageRollbackInterceptor } from './plan/usage-rollback.interceptor';
import { CustomThrottlerGuard } from './throttler/custom-throttler.guard';
import { AccountController } from './account/account.controller';
import { AccountService } from './account/account.service';
import { ApiKeysController } from './api-keys/api-keys.controller';
import { ApiKeysService } from './api-keys/api-keys.service';
import { BillingController } from './billing/billing.controller';
import { BillingService } from './billing/billing.service';
import { OrderPaidHandler } from './billing/handlers/order-paid.handler';
import { OrderRefundedHandler } from './billing/handlers/order-refunded.handler';
import { SubscriptionHandler } from './billing/handlers/subscription.handler';
import { polarClientProvider } from './billing/polar-client.provider';
import { polarProductIdsProvider } from './billing/polar-product-ids.provider';
import { WebhookController } from './billing/webhook.controller';
import { WebhookService } from './billing/webhook.service';
import { ResumeController } from './resume/resume.controller';
import { ResumeService } from './resume/resume.service';
import type { TextResolver } from './types';
import { UsageController } from './usage/usage.controller';
import { UsageService } from './usage/usage.service';

const DEVELOPMENT_ENV = 'development';

@Module({
  imports: [
    ConfigModule.forRoot({ validate }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: THROTTLE_TTL_MS, limit: THROTTLE_LIMIT }],
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV !== 'production'
            ? { target: 'pino-pretty', options: { colorize: true } }
            : undefined,
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        autoLogging: true,
        redact: ['req.headers.authorization'],
      },
    }),
  ],
  controllers: [
    AccountController,
    ResumeController,
    HealthController,
    ApiKeysController,
    UsageController,
    BillingController,
    WebhookController,
  ],
  providers: [
    {
      provide: SUPABASE_CLIENT_TOKEN,
      useFactory: (config: ConfigService) =>
        createClient<Database, typeof SUPABASE_SCHEMA>(
          config.get<string>('SUPABASE_URL') as string,
          config.get<string>('SUPABASE_SERVICE_ROLE_KEY') as string,
          { db: { schema: SUPABASE_SCHEMA } },
        ),
      inject: [ConfigService],
    },
    {
      provide: MAX_FILE_SIZE_BYTES_TOKEN,
      useFactory: () => getMaxFileSizeBytes(),
    },
    {
      provide: TEXT_RESOLVER_TOKEN,
      useFactory: (documentService: DocumentService): TextResolver => ({
        [PDF_MIME_TYPE]: (buffer: Buffer) =>
          documentService.extractTextFromPDF(buffer),
        [MSWORD_MIME_TYPE]: (buffer: Buffer) =>
          documentService.extractTextFromDOCX(buffer),
        [NEW_WORD_MIME_TYPE]: (buffer: Buffer) =>
          documentService.extractTextFromDOCX(buffer),
      }),
      inject: [DocumentService],
    },
    // GUARD ORDER IS SECURITY-CRITICAL — DO NOT REORDER
    // 1. ThrottlerGuard: rate-limit before touching Supabase
    // 2. AuthGuard:      validate JWT, set request.user
    // 3. PlanGuard:      check quota (requires request.user from step 2)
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
      provide: REDIS_CLIENT_TOKEN,
      useFactory: async (config: ConfigService) => {
        const redisUrl = config.get<string>('REDIS_URL') as string;
        const redis = new Redis(redisUrl, {
          maxRetriesPerRequest: REDIS_MAX_RETRIES_PER_REQUEST,
          lazyConnect: true,
        });
        try {
          await redis.connect();
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          throw new Error(`Redis connection failed: ${message}`);
        }
        return redis;
      },
      inject: [ConfigService],
    },
    {
      provide: RATE_LIMITER_TOKEN,
      useFactory: (redis: Redis) => new RedisRateLimitService(redis),
      inject: [REDIS_CLIENT_TOKEN],
    },
    DocumentService,
    {
      provide: DOCUMENT_SERVICE_TOKEN,
      useExisting: DocumentService,
    },
    {
      provide: AI_SERVICE_TOKEN,
      useFactory: (config: ConfigService): AIService => {
        const isDev = config.get<string>('NODE_ENV') === DEVELOPMENT_ENV;
        if (isDev) {
          const client = new GoogleGenerativeAI(
            config.get<string>('GEMINI_API_KEY') as string,
          );
          return new GeminiService(client, GeminiModel.FLASH);
        }
        const client = new Anthropic({
          apiKey: config.get<string>('ANTHROPIC_API_KEY'),
        });
        return new ClaudeService(client, AnthropicModel.HAIKU);
      },
      inject: [ConfigService],
    },
    AccountService,
    ApiKeysService,
    UsageService,
    BillingService,
    polarClientProvider,
    polarProductIdsProvider,
    {
      provide: POLAR_WEBHOOK_SECRET_TOKEN,
      useFactory: (config: ConfigService) =>
        config.get<string>('POLAR_WEBHOOK_SECRET') as string,
      inject: [ConfigService],
    },
    WebhookService,
    OrderPaidHandler,
    OrderRefundedHandler,
    SubscriptionHandler,
    PlanService,
    {
      provide: APP_INTERCEPTOR,
      useClass: UsageRollbackInterceptor,
    },
    ResumeService,
  ],
})
export class AppModule {}
