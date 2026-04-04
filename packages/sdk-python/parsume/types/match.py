from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal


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
