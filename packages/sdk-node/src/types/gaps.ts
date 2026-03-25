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
