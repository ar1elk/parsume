from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal


# ── Parse ──

@dataclass
class PersonalInfo:
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    location: str | None = None
    linkedin: str | None = None
    github: str | None = None
    website: str | None = None
    portfolio: str | None = None


@dataclass
class Experience:
    company: str | None = None
    title: str | None = None
    location: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    is_current: bool | None = None
    description: str | None = None
    achievements: list[str] = field(default_factory=list)
    technologies: list[str] = field(default_factory=list)


@dataclass
class Education:
    institution: str | None = None
    degree: str | None = None
    field_of_study: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    gpa: str | None = None
    honors: str | None = None


@dataclass
class Skills:
    technical: list[str] = field(default_factory=list)
    languages: list[str] = field(default_factory=list)
    frameworks: list[str] = field(default_factory=list)
    tools: list[str] = field(default_factory=list)
    soft_skills: list[str] = field(default_factory=list)
    certifications: list[str] = field(default_factory=list)
    other: list[str] = field(default_factory=list)


@dataclass
class Project:
    name: str | None = None
    description: str | None = None
    technologies: list[str] = field(default_factory=list)
    url: str | None = None


@dataclass
class Language:
    language: str | None = None
    proficiency: str | None = None


SeniorityLevel = Literal[
    "intern", "junior", "mid", "senior", "lead", "principal", "executive"
]


@dataclass
class ParseResponse:
    personal_info: PersonalInfo | None = None
    summary: str | None = None
    experience: list[Experience] = field(default_factory=list)
    education: list[Education] = field(default_factory=list)
    skills: Skills | None = None
    projects: list[Project] = field(default_factory=list)
    languages: list[Language] = field(default_factory=list)
    total_years_experience: int | None = None
    seniority_level: SeniorityLevel | None = None


# ── Match ──

MatchVerdict = Literal[
    "strong_match", "good_match", "partial_match", "weak_match", "no_match"
]


@dataclass
class SkillsMatch:
    score: int = 0
    matched_skills: list[str] = field(default_factory=list)
    missing_required_skills: list[str] = field(default_factory=list)
    missing_preferred_skills: list[str] = field(default_factory=list)


@dataclass
class ExperienceMatch:
    score: int = 0
    required_years: int | None = None
    candidate_years: int | None = None
    relevant_roles: list[str] = field(default_factory=list)
    notes: str = ""


@dataclass
class EducationMatch:
    score: int = 0
    notes: str = ""


@dataclass
class IndustryMatch:
    score: int = 0
    notes: str = ""


@dataclass
class MatchBreakdown:
    skills: SkillsMatch = field(default_factory=SkillsMatch)
    experience: ExperienceMatch = field(default_factory=ExperienceMatch)
    education: EducationMatch = field(default_factory=EducationMatch)
    industry: IndustryMatch = field(default_factory=IndustryMatch)


@dataclass
class MatchResponse:
    overall_score: int = 0
    verdict: MatchVerdict = "no_match"
    summary: str = ""
    breakdown: MatchBreakdown = field(default_factory=MatchBreakdown)
    strengths: list[str] = field(default_factory=list)
    weaknesses: list[str] = field(default_factory=list)
    recommendation: str = ""


# ── Gaps ──

CandidateLevel = Literal["none", "beginner", "intermediate", "advanced"]
Importance = Literal["required", "preferred"]
RequiredLevel = Literal["beginner", "intermediate", "advanced", "expert"]
OverallReadiness = Literal[
    "ready_now", "1_3_months", "3_6_months", "6_12_months", "12_plus_months"
]


@dataclass
class CriticalGap:
    skill: str = ""
    importance: Importance = "required"
    candidate_level: CandidateLevel = "none"
    required_level: RequiredLevel = "beginner"
    how_to_bridge: str = ""
    estimated_time_to_learn: str = ""
    resources: list[str] = field(default_factory=list)


@dataclass
class NiceToHaveGap:
    skill: str = ""
    how_to_bridge: str = ""
    estimated_time_to_learn: str = ""


@dataclass
class ExperienceGap:
    area: str = ""
    details: str = ""
    how_to_bridge: str = ""


@dataclass
class GapsResponse:
    total_gap_score: int = 0
    summary: str = ""
    critical_gaps: list[CriticalGap] = field(default_factory=list)
    nice_to_have_gaps: list[NiceToHaveGap] = field(default_factory=list)
    experience_gaps: list[ExperienceGap] = field(default_factory=list)
    strengths_to_highlight: list[str] = field(default_factory=list)
    overall_readiness: OverallReadiness = "ready_now"
    action_plan: list[str] = field(default_factory=list)


# ── Score ──

Grade = Literal["A", "B", "C", "D", "F"]
Priority = Literal["high", "medium", "low"]


@dataclass
class SectionScore:
    score: int = 0
    issues: list[str] = field(default_factory=list)


@dataclass
class SectionScores:
    contact_info: SectionScore = field(default_factory=SectionScore)
    summary: SectionScore = field(default_factory=SectionScore)
    work_experience: SectionScore = field(default_factory=SectionScore)
    education: SectionScore = field(default_factory=SectionScore)
    skills: SectionScore = field(default_factory=SectionScore)
    formatting: SectionScore = field(default_factory=SectionScore)


@dataclass
class Improvement:
    priority: Priority = "medium"
    section: str = ""
    issue: str = ""
    suggestion: str = ""


@dataclass
class ScoreResponse:
    overall_score: int = 0
    grade: Grade = "C"
    ats_friendly: bool = False
    summary: str = ""
    section_scores: SectionScores = field(default_factory=SectionScores)
    ats_issues: list[str] = field(default_factory=list)
    improvements: list[Improvement] = field(default_factory=list)
    strengths: list[str] = field(default_factory=list)
    keywords_detected: list[str] = field(default_factory=list)
    estimated_ats_pass_rate: int = 0
