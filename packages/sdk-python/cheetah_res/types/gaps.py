from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal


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
