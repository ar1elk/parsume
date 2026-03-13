import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AnthropicModel } from './anthropic-models';
import { ClaudeService } from './claude/claude.service';
import {
  ANTHROPIC_CLIENT_TOKEN,
  ANTHROPIC_MODEL_TOKEN,
  CLAUDE_SERVICE_TOKEN,
  DOCUMENT_SERVICE_TOKEN,
  MAX_FILE_SIZE_BYTES_TOKEN,
  MSWORD_MIME_TYPE,
  NEW_WORD_MIME_TYPE,
  PDF_MIME_TYPE,
  TEXT_RESOLVER_TOKEN,
} from './consts';
import { validate } from './config/env.validation';
import { DocumentService } from './document/document.service';
import { HealthController } from './health/health.controller';
import { getMaxFileSizeBytes } from './helpers';
import { ResumeController } from './resume/resume.controller';
import { ResumeService } from './resume/resume.service';
import type { TextResolver } from './types';

@Module({
  imports: [ConfigModule.forRoot({ validate })],
  controllers: [ResumeController, HealthController],
  providers: [
    {
      provide: ANTHROPIC_CLIENT_TOKEN,
      useFactory: (config: ConfigService) =>
        new Anthropic({ apiKey: config.get<string>('ANTHROPIC_API_KEY') }),
      inject: [ConfigService],
    },
    {
      provide: ANTHROPIC_MODEL_TOKEN,
      useValue: AnthropicModel.HAIKU,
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
    DocumentService,
    {
      provide: CLAUDE_SERVICE_TOKEN,
      useExisting: ClaudeService,
    },
    ClaudeService,
    {
      provide: DOCUMENT_SERVICE_TOKEN,
      useExisting: DocumentService,
    },
    ResumeService,
  ],
})
export class AppModule {}
