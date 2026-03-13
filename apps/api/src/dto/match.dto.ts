import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import {
  MAX_JOB_DESCRIPTION_LENGTH,
  MIN_JOB_DESCRIPTION_LENGTH,
} from 'src/consts';

type Verdict =
  'strong_match | good_match | partial_match | weak_match | no_match';

class SkillsMatchDto {
  @ApiProperty()
  score: number;
  @ApiProperty({ type: [String] })
  matched_skills: string[];
  @ApiProperty({ type: [String] })
  missing_required_skills: string[];
  @ApiProperty({ type: [String] })
  missing_preferred_skills: string[];
}

class ExperienceMatchDto {
  @ApiProperty()
  score: number;
  @ApiPropertyOptional()
  required_years: number | null;
  @ApiPropertyOptional()
  candidate_years: number | null;
  @ApiProperty({ type: [String] })
  relevant_roles: string[];
  @ApiProperty()
  notes: string;
}

class EducationMatchDto {
  @ApiProperty()
  score: number;
  @ApiProperty()
  notes: string;
}

class IndustryMatchDto {
  @ApiProperty()
  score: number;
  @ApiProperty()
  notes: string;
}

class BreakdownMatchDto {
  @ApiProperty()
  skills: SkillsMatchDto;
  @ApiProperty()
  experience: ExperienceMatchDto;
  @ApiProperty()
  education: EducationMatchDto;
  @ApiProperty()
  industry: IndustryMatchDto;
}

export class MatchResponseDto {
  @ApiProperty({ example: 78 })
  overall_score: number;
  @ApiProperty({ example: 'good_match' })
  verdict: Verdict;
  @ApiProperty()
  summary: string;
  @ApiProperty()
  breakdown: BreakdownMatchDto;
  @ApiProperty({ type: [String] })
  strengths: string[];
  @ApiProperty({ type: [String] })
  weaknesses: string[];
  @ApiProperty()
  recommendation: string;
}

export class MatchResumeRequestDto {
  @ApiProperty({
    description: 'Full job description text to match against the resume',
    example:
      'We are looking for a Senior React Developer with 5+ years of experience...',
  })
  @IsString()
  @MinLength(MIN_JOB_DESCRIPTION_LENGTH, {
    message: `Job description must be at least ${MIN_JOB_DESCRIPTION_LENGTH} characters`,
  })
  @MaxLength(MAX_JOB_DESCRIPTION_LENGTH, {
    message: `Job description must be at most ${MAX_JOB_DESCRIPTION_LENGTH} characters`,
  })
  job_description: string;
}
