import { ApiProperty } from '@nestjs/swagger';

type Grade = 'A | B | C | D | F';
type Priority = 'high' | 'medium' | 'low';

class ContactInfoScoreDto {
  @ApiProperty()
  score: number;
  @ApiProperty({ type: [String] })
  issues: string[];
}

class SummaryScoreDto {
  @ApiProperty()
  score: number;
  @ApiProperty({ type: [String] })
  issues: string[];
}

class WorkExperienceScoreDto {
  @ApiProperty()
  score: number;
  @ApiProperty({ type: [String] })
  issues: string[];
}

class EducationScoreDto {
  @ApiProperty()
  score: number;
  @ApiProperty({ type: [String] })
  issues: string[];
}

class SkillsScoreDto {
  @ApiProperty()
  score: number;
  @ApiProperty({ type: [String] })
  issues: string[];
}

class FormattingScoreDto {
  @ApiProperty()
  score: number;
  @ApiProperty({ type: [String] })
  issues: string[];
}

class SectionScoresDto {
  @ApiProperty()
  contact_info: ContactInfoScoreDto;
  @ApiProperty()
  summary: SummaryScoreDto;
  @ApiProperty()
  work_experience: WorkExperienceScoreDto;
  @ApiProperty()
  education: EducationScoreDto;
  @ApiProperty()
  skills: SkillsScoreDto;
  @ApiProperty()
  formatting: FormattingScoreDto;
}

class ImprovementsDto {
  @ApiProperty()
  priority: Priority;
  @ApiProperty()
  section: string;
  @ApiProperty()
  issue: string;
  @ApiProperty()
  suggestion: string;
}

export class ScoreResponseDto {
  @ApiProperty({ example: 82 })
  overall_score: number;
  @ApiProperty({ example: 'B' })
  grade: Grade;
  @ApiProperty()
  ats_friendly: boolean;
  @ApiProperty()
  summary: string;
  @ApiProperty()
  section_scores: SectionScoresDto;
  @ApiProperty({ type: [String] })
  ats_issues: string[];
  @ApiProperty({ type: [ImprovementsDto] })
  improvements: ImprovementsDto[];
  @ApiProperty({ type: [String] })
  strengths: string[];
  @ApiProperty({ type: [String] })
  keywords_detected: string[];
  @ApiProperty({ example: 73 })
  estimated_ats_pass_rate: number;
}
