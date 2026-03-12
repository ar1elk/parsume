import { Inject, Injectable } from '@nestjs/common';
import { DOCUMENT_SERVICE_TOKEN, RESUME_PARSER_SERVICE } from 'src/consts';
import { DocumentService } from 'src/document/document.service';
import { GapsResponseDto } from 'src/dto/gaps.dto';
import { MatchResponseDto } from 'src/dto/match.dto';
import { ParsedResumeResponseDto } from 'src/dto/resume.dto';
import { ScoreResponseDto } from 'src/dto/score.dto';
import type { ResumeParserService } from './resume-parser.interface';

@Injectable()
export class ResumeService {
  constructor(
    @Inject(RESUME_PARSER_SERVICE)
    private readonly resumeParserService: ResumeParserService,
    @Inject(DOCUMENT_SERVICE_TOKEN)
    private readonly documentService: DocumentService,
  ) {}

  async parse(file: Express.Multer.File): Promise<ParsedResumeResponseDto> {
    const resumeText = await this.documentService.extractText(file);
    return await this.resumeParserService.parse(resumeText);
  }

  async match(
    file: Express.Multer.File,
    jobDescription: string,
  ): Promise<MatchResponseDto> {
    const resumeText = await this.documentService.extractText(file);
    return await this.resumeParserService.match(resumeText, jobDescription);
  }

  async gaps(
    file: Express.Multer.File,
    jobDescription: string,
  ): Promise<GapsResponseDto> {
    const resumeText = await this.documentService.extractText(file);
    return await this.resumeParserService.gaps(resumeText, jobDescription);
  }

  async score(file: Express.Multer.File): Promise<ScoreResponseDto> {
    const resumeText = await this.documentService.extractText(file);
    return await this.resumeParserService.score(resumeText);
  }
}
