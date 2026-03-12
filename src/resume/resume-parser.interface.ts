import { GapsResponseDto } from 'src/dto/gaps.dto';
import { MatchResponseDto } from 'src/dto/match.dto';
import { ParsedResumeResponseDto } from 'src/dto/resume.dto';
import { ScoreResponseDto } from 'src/dto/score.dto';

export interface ResumeParserService {
  parse(resumeText: string): Promise<ParsedResumeResponseDto>;
  match(resumeText: string, jobDescription: string): Promise<MatchResponseDto>;
  gaps(resumeText: string, jobDescription: string): Promise<GapsResponseDto>;
  score(resumeText: string): Promise<ScoreResponseDto>;
}
