from typing import Literal
from pydantic import Field
from app.schemas.clarity import CamelModel


class GraduateOnboardRequest(CamelModel):
    qualification_level: Literal["Undergraduate", "Postgraduate"] = "Undergraduate"
    degree: str = Field(min_length=2, max_length=80)
    specialization: str = Field(default="", max_length=120)
    institution: str = Field(default="", max_length=200)
    graduation_year: int = Field(default=2026, ge=2000, le=2035)
    academic_status: str = Field(default="Final-year student", max_length=60)
    target_role: str = Field(min_length=2, max_length=120)
    preferred_locations: list[str] = Field(default_factory=list)
    work_mode: str = Field(default="Hybrid", max_length=40)
    technical_skills: list[str] = Field(default_factory=list)
    soft_skills: list[str] = Field(default_factory=list)
    languages: list[str] = Field(default_factory=list)
    academic_projects: list[dict] = Field(default_factory=list)
    internships: list[dict] = Field(default_factory=list)
    certifications: list[str] = Field(default_factory=list)
    launch_stage: str = Field(default="discover", max_length=40)


class EmployabilityAssessRequest(CamelModel):
    target_role: str = Field(min_length=2, max_length=120)
    self_ratings: dict[str, int] = Field(default_factory=dict)  # dimension -> 1..5


class RoadmapCreateRequest(CamelModel):
    target_role: str = Field(min_length=2, max_length=120)
    track_level: Literal["beginner", "advanced"] = "beginner"


class RoadmapMilestoneToggleRequest(CamelModel):
    milestone_id: str
    completed: bool


class PracticeSubmitRequest(CamelModel):
    category: Literal["aptitude", "communication"] = "aptitude"
    answers: dict[str, str] = Field(default_factory=dict)  # question_id -> option_id


class GraduateCopilotRequest(CamelModel):
    message: str = Field(min_length=2, max_length=1000)
