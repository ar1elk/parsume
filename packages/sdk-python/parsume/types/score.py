from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal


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
