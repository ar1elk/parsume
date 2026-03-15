// ── Parse Response ──

export interface PersonalInfo {
  full_name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  linkedin: string | null;
  github: string | null;
  website: string | null;
  portfolio: string | null;
}

export interface Experience {
  company: string | null;
  title: string | null;
  location: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean | null;
  description: string | null;
  achievements: string[];
  technologies: string[];
}

export interface Education {
  institution: string | null;
  degree: string | null;
  field_of_study: string | null;
  start_date: string | null;
  end_date: string | null;
  gpa: string | null;
  honors: string | null;
}

export interface Skills {
  technical: string[];
  languages: string[];
  frameworks: string[];
  tools: string[];
  soft_skills: string[];
  certifications: string[];
  other: string[];
}

export interface Project {
  name: string | null;
  description: string | null;
  technologies: string[];
  url: string | null;
}

export interface Language {
  language: string | null;
  proficiency: string | null;
}

export type SeniorityLevel =
  | "intern"
  | "junior"
  | "mid"
  | "senior"
  | "lead"
  | "principal"
  | "executive";

export interface ParseResponse {
  personal_info: PersonalInfo | null;
  summary: string | null;
  experience: Experience[];
  education: Education[];
  skills: Skills | null;
  projects: Project[];
  languages: Language[];
  total_years_experience: number | null;
  seniority_level: SeniorityLevel | null;
}

// ── Match Response ──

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

// ── Gaps Response ──

export type CandidateLevel = "none" | "beginner" | "intermediate" | "advanced";
export type Importance = "required" | "preferred";
export type RequiredLevel = "beginner" | "intermediate" | "advanced" | "expert";
export type OverallReadiness =
  | "ready_now"
  | "1_3_months"
  | "3_6_months"
  | "6_12_months"
  | "12_plus_months";

export interface CriticalGap {
  skill: string;
  importance: Importance;
  candidate_level: CandidateLevel;
  required_level: RequiredLevel;
  how_to_bridge: string;
  estimated_time_to_learn: string;
  resources: string[];
}

export interface NiceToHaveGap {
  skill: string;
  how_to_bridge: string;
  estimated_time_to_learn: string;
}

export interface ExperienceGap {
  area: string;
  details: string;
  how_to_bridge: string;
}

export interface GapsResponse {
  total_gap_score: number;
  summary: string;
  critical_gaps: CriticalGap[];
  nice_to_have_gaps: NiceToHaveGap[];
  experience_gaps: ExperienceGap[];
  strengths_to_highlight: string[];
  overall_readiness: OverallReadiness;
  action_plan: string[];
}

// ── Score Response ──

export type Grade = "A" | "B" | "C" | "D" | "F";
export type Priority = "high" | "medium" | "low";

export interface SectionScore {
  score: number;
  issues: string[];
}

export interface SectionScores {
  contact_info: SectionScore;
  summary: SectionScore;
  work_experience: SectionScore;
  education: SectionScore;
  skills: SectionScore;
  formatting: SectionScore;
}

export interface Improvement {
  priority: Priority;
  section: string;
  issue: string;
  suggestion: string;
}

export interface ScoreResponse {
  overall_score: number;
  grade: Grade;
  ats_friendly: boolean;
  summary: string;
  section_scores: SectionScores;
  ats_issues: string[];
  improvements: Improvement[];
  strengths: string[];
  keywords_detected: string[];
  estimated_ats_pass_rate: number;
}

// ── Client Options ──

export interface CheetahResOptions {
  apiKey: string;
  baseUrl?: string;
}

export interface ResumeInput {
  /** File buffer (PDF or DOCX) */
  file: Buffer | Blob;
  /** Filename with extension (e.g. "resume.pdf") */
  filename: string;
}

export interface JobMatchInput extends ResumeInput {
  jobDescription: string;
}

export interface ApiError {
  statusCode: number;
  message: string;
  error: string;
}
