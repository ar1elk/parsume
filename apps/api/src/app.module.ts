import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';
import Stripe from 'stripe';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { createClient } from '@supabase/supabase-js';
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
  SUPABASE_CLIENT_TOKEN,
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
import { PlanService } from './plan/plan.service';
import { RateLimitService } from './plan/rate-limit.service';
import { UsageRollbackInterceptor } from './plan/usage-rollback.interceptor';
import { CustomThrottlerGuard } from './throttler/custom-throttler.guard';
import { ApiKeysController } from './api-keys/api-keys.controller';
import { ApiKeysService } from './api-keys/api-keys.service';
import { BillingController } from './billing/billing.controller';
import { STRIPE_CLIENT_TOKEN } from './billing/billing.constants';
import { BillingService } from './billing/billing.service';
import { StripeWebhookController } from './billing/stripe-webhook.controller';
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
    ResumeController,
    HealthController,
    ApiKeysController,
    UsageController,
    BillingController,
    StripeWebhookController,
  ],
  providers: [
    {
      provide: SUPABASE_CLIENT_TOKEN,
      useFactory: (config: ConfigService) =>
        createClient<Database>(
          config.get<string>('SUPABASE_URL') as string,
          config.get<string>('SUPABASE_SERVICE_ROLE_KEY') as string,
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
    {
      provide: STRIPE_CLIENT_TOKEN,
      useFactory: (config: ConfigService) => {
        const key = config.get<string>('STRIPE_SECRET_KEY');
        if (!key) {
          return null;
        }
        return new Stripe(key, {
          apiVersion: '2026-02-25.clover',
        });
      },
      inject: [ConfigService],
    },
    ApiKeysService,
    UsageService,
    BillingService,
    PlanService,
    RateLimitService,
    {
      provide: APP_INTERCEPTOR,
      useClass: UsageRollbackInterceptor,
    },
    ResumeService,
  ],
})
export class AppModule {}
