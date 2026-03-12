import { Injectable } from '@nestjs/common';
import { GapsResponseDto } from 'src/dto/gaps.dto';
import { MatchResponseDto } from 'src/dto/match.dto';
import { ParsedResumeResponseDto } from 'src/dto/resume.dto';
import { ScoreResponseDto } from 'src/dto/score.dto';
import { ResumeParserService } from './resume-parser.interface';

@Injectable()
export class BasicResumeParserService implements ResumeParserService {
  parse(resumeText: string): Promise<ParsedResumeResponseDto> {
    throw new Error('Method not implemented.');
  }
  match(resumeText: string, jobDescription: string): Promise<MatchResponseDto> {
    throw new Error('Method not implemented.');
  }
  gaps(resumeText: string, jobDescription: string): Promise<GapsResponseDto> {
    throw new Error('Method not implemented.');
  }
  score(resumeText: string): Promise<ScoreResponseDto> {
    throw new Error('Method not implemented.');
  }
}
