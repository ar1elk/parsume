import { Inject, Injectable } from '@nestjs/common';
import type { AIService } from 'src/ai/ai.service';
import { AI_SERVICE_TOKEN, DOCUMENT_SERVICE_TOKEN } from 'src/consts';
import { DocumentService } from 'src/document/document.service';
import { GapsResponseDto } from 'src/dto/gaps.dto';
import { MatchResponseDto } from 'src/dto/match.dto';
import { ParsedResumeResponseDto } from 'src/dto/resume.dto';
import { ScoreResponseDto } from 'src/dto/score.dto';
import {
  GAPS_SYSTEM_PROMPT,
  MATCH_SYSTEM_PROMPT,
  PARSE_SYSTEM_PROMPT,
  SCORE_SYSTEM_PROMPT,
} from 'src/prompts';
import {
  GAPS_RESPONSE_SCHEMA,
  MATCH_RESPONSE_SCHEMA,
  PARSE_RESPONSE_SCHEMA,
  SCORE_RESPONSE_SCHEMA,
} from 'src/gemini/response-schemas';

@Injectable()
export class ResumeService {
  constructor(
    @Inject(AI_SERVICE_TOKEN)
    private readonly aiService: AIService,
    @Inject(DOCUMENT_SERVICE_TOKEN)
    private readonly documentService: DocumentService,
  ) {}

  async parse(file: Express.Multer.File): Promise<ParsedResumeResponseDto> {
    const resumeText = await this.documentService.extractText(file);
    return await this.aiService.completeJSON<ParsedResumeResponseDto>(
      PARSE_SYSTEM_PROMPT,
      `Parse this resume and extract all structured information:\n\n${resumeText}`,
      PARSE_RESPONSE_SCHEMA,
    );
  }

  async match(
    file: Express.Multer.File,
    jobDescription: string,
  ): Promise<MatchResponseDto> {
    const resumeText = await this.documentService.extractText(file);
    return await this.aiService.completeJSON<MatchResponseDto>(
      MATCH_SYSTEM_PROMPT,
      `Analyze how well this resume matches the job description.

        === RESUME ===
        ${resumeText}

        === JOB DESCRIPTION ===
        ${jobDescription}`,
      MATCH_RESPONSE_SCHEMA,
    );
  }

  async gaps(
    file: Express.Multer.File,
    jobDescription: string,
  ): Promise<GapsResponseDto> {
    const resumeText = await this.documentService.extractText(file);
    return await this.aiService.completeJSON<GapsResponseDto>(
      GAPS_SYSTEM_PROMPT,
      `Identify the skill and experience gaps between this candidate and the job requirements.

        === RESUME ===
        ${resumeText}

        === JOB DESCRIPTION ===
        ${jobDescription}`,
      GAPS_RESPONSE_SCHEMA,
    );
  }

  async score(file: Express.Multer.File): Promise<ScoreResponseDto> {
    const resumeText = await this.documentService.extractText(file);
    return await this.aiService.completeJSON<ScoreResponseDto>(
      SCORE_SYSTEM_PROMPT,
      `Evaluate the quality, completeness, and ATS-friendliness of this resume:\n\n${resumeText}`,
      SCORE_RESPONSE_SCHEMA,
    );
  }
}
