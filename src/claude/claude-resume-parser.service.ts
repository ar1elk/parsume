import { Inject, Injectable } from '@nestjs/common';
import { CLAUDE_SERVICE_TOKEN } from 'src/consts';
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
import { ResumeParserService } from 'src/resume/resume-parser.interface';
import { ClaudeService } from './claude.service';

@Injectable()
export class ClaudeResumeParserService implements ResumeParserService {
  constructor(
    @Inject(CLAUDE_SERVICE_TOKEN) private readonly claudeService: ClaudeService,
  ) {}

  async parse(resumeText: string): Promise<ParsedResumeResponseDto> {
    return await this.claudeService.completeJSON<ParsedResumeResponseDto>(
      PARSE_SYSTEM_PROMPT,
      `Parse this resume and extract all structured information:\n\n${resumeText}`,
    );
  }

  async match(
    resumeText: string,
    jobDescription: string,
  ): Promise<MatchResponseDto> {
    return await this.claudeService.completeJSON<MatchResponseDto>(
      MATCH_SYSTEM_PROMPT,
      `Analyze how well this resume matches the job description.
    
    === RESUME ===
    ${resumeText}
    
    === JOB DESCRIPTION ===
    ${jobDescription}`,
    );
  }

  async gaps(
    resumeText: string,
    jobDescription: string,
  ): Promise<GapsResponseDto> {
    return await this.claudeService.completeJSON<GapsResponseDto>(
      GAPS_SYSTEM_PROMPT,
      `Identify the skill and experience gaps between this candidate and the job requirements.
    
    === RESUME ===
    ${resumeText}
    
    === JOB DESCRIPTION ===
    ${jobDescription}`,
    );
  }

  async score(resumeText: string): Promise<ScoreResponseDto> {
    return await this.claudeService.completeJSON<ScoreResponseDto>(
      SCORE_SYSTEM_PROMPT,
      `Evaluate the quality, completeness, and ATS-friendliness of this resume:\n\n${resumeText}`,
    );
  }
}
