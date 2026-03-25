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
