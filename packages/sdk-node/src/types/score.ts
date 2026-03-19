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
