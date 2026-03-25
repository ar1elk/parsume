export type MatchVerdict =
  | "strong_match"
  | "good_match"
  | "partial_match"
  | "weak_match"
  | "no_match";

export interface SkillsMatch {
  score: number;
  matched_skills: string[];
  missing_required_skills: string[];
  missing_preferred_skills: string[];
}

export interface ExperienceMatch {
  score: number;
  required_years: number | null;
  candidate_years: number | null;
  relevant_roles: string[];
  notes: string;
}

export interface EducationMatch {
  score: number;
  notes: string;
}

export interface IndustryMatch {
  score: number;
  notes: string;
}

export interface MatchBreakdown {
  skills: SkillsMatch;
  experience: ExperienceMatch;
  education: EducationMatch;
  industry: IndustryMatch;
}

export interface MatchResponse {
  overall_score: number;
  verdict: MatchVerdict;
  summary: string;
  breakdown: MatchBreakdown;
  strengths: string[];
  weaknesses: string[];
  recommendation: string;
}
