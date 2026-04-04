from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal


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
