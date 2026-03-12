import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

type SeniorityLevel =
  'intern | junior | mid | senior | lead | principal | executive';

class PersonalInfoDto {
  @ApiPropertyOptional()
  full_name: string | null;
  @ApiPropertyOptional()
  email: string | null;
  @ApiPropertyOptional()
  phone: string | null;
  @ApiPropertyOptional()
  location: string | null;
  @ApiPropertyOptional()
  linkedin: string | null;
  @ApiPropertyOptional()
  github: string | null;
  @ApiPropertyOptional()
  website: string | null;
  @ApiPropertyOptional()
  portfolio: string | null;
}

class ExperienceDto {
  @ApiPropertyOptional()
  company: string | null;
  @ApiPropertyOptional()
  title: string | null;
  @ApiPropertyOptional()
  location: string | null;
  @ApiPropertyOptional()
  start_date: string | null;
  @ApiPropertyOptional()
  end_date: string | null;
  @ApiPropertyOptional()
  is_current: boolean | null;
  @ApiPropertyOptional()
  description: string | null;
  @ApiProperty({ type: [String] })
  achievements: string[];
  @ApiProperty({ type: [String] })
  technologies: string[];
}

class EducationDto {
  @ApiPropertyOptional()
  institution: string | null;
  @ApiPropertyOptional()
  degree: string | null;
  @ApiPropertyOptional()
  field_of_study: string | null;
  @ApiPropertyOptional()
  start_date: string | null;
  @ApiPropertyOptional()
  end_date: string | null;
  @ApiPropertyOptional()
  gpa: string | null;
  @ApiPropertyOptional()
  honors: string | null;
}

class SkillsDto {
  @ApiProperty({ type: [String] })
  technical: string[];
  @ApiProperty({ type: [String] })
  languages: string[];
  @ApiProperty({ type: [String] })
  frameworks: string[];
  @ApiProperty({ type: [String] })
  tools: string[];
  @ApiProperty({ type: [String] })
  soft_skills: string[];
  @ApiProperty({ type: [String] })
  certifications: string[];
  @ApiProperty({ type: [String] })
  other: string[];
}

class ProjectsDto {
  @ApiPropertyOptional()
  name: string | null;
  @ApiPropertyOptional()
  description: string | null;
  @ApiProperty({ type: [String] })
  technologies: string[];
  @ApiPropertyOptional()
  url: string | null;
}

class LanguagesDto {
  @ApiPropertyOptional()
  language: string | null;
  @ApiPropertyOptional()
  proficiency: string | null;
}

export class ParsedResumeResponseDto {
  @ApiPropertyOptional()
  personal_info: PersonalInfoDto | null;
  @ApiPropertyOptional()
  summary: string | null;
  @ApiProperty({ type: [ExperienceDto] })
  experience: ExperienceDto[];
  @ApiProperty({ type: [EducationDto] })
  education: EducationDto[];
  @ApiPropertyOptional()
  skills: SkillsDto | null;
  @ApiProperty({ type: [ProjectsDto] })
  projects: ProjectsDto[];
  @ApiProperty({ type: LanguagesDto })
  languages: LanguagesDto[];
  @ApiPropertyOptional()
  total_years_experience: number | null;
  @ApiPropertyOptional()
  seniority_level: SeniorityLevel | null;
}
