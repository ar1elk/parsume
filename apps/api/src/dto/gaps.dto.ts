import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import {
  MAX_JOB_DESCRIPTION_LENGTH,
  MIN_JOB_DESCRIPTION_LENGTH,
} from 'src/consts';

type CandidateLevel = 'none | beginner | intermediate | advanced';
type Importance = 'required | preferred';
type RequiredLevel = 'beginner | intermediate | advanced | expert';
type OverallReadiness =
  'ready_now | 1_3_months | 3_6_months | 6_12_months | 12_plus_months';

class CriticalGapsDto {
  @ApiProperty()
  skill: string;
  @ApiProperty()
  importance: Importance;
  @ApiProperty()
  candidate_level: CandidateLevel;
  @ApiProperty()
  required_level: RequiredLevel;
  @ApiProperty()
  how_to_bridge: string;
  @ApiProperty()
  estimated_time_to_learn: string;
  @ApiProperty({ type: [String] })
  resources: string[];
}

class NiceToHaveGapsDto {
  @ApiProperty()
  skill: string;
  @ApiProperty()
  how_to_bridge: string;
  @ApiProperty()
  estimated_time_to_learn: string;
}

class ExperienceGapsDto {
  @ApiProperty()
  area: string;
  @ApiProperty()
  details: string;
  @ApiProperty()
  how_to_bridge: string;
}

export class GapsResumeRequestDto {
  @ApiProperty({
    description: 'Full job description text to analyze gaps against',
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

export class GapsResponseDto {
  @ApiProperty({ example: 45 })
  total_gap_score: number;
  @ApiProperty()
  summary: string;
  @ApiProperty({ type: [CriticalGapsDto] })
  critical_gaps: CriticalGapsDto[];
  @ApiProperty({ type: [NiceToHaveGapsDto] })
  nice_to_have_gaps: NiceToHaveGapsDto[];
  @ApiProperty({ type: [ExperienceGapsDto] })
  experience_gaps: ExperienceGapsDto[];
  @ApiProperty({ type: [String] })
  strengths_to_highlight: string[];
  @ApiProperty({ example: '3_6_months' })
  overall_readiness: OverallReadiness;
  @ApiProperty({ type: [String] })
  action_plan: string[];
}
