from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


def _to_camel(value: str) -> str:
    parts = value.split("_")
    return parts[0] + "".join(p.capitalize() for p in parts[1:])


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=_to_camel, populate_by_name=True)


class IncubatorRegisterRequest(CamelModel):
    name: str = Field(min_length=2, max_length=200)
    org_type: str = Field(default="University Incubation Center", max_length=80)
    official_email: str = Field(min_length=4, max_length=255)
    website: str = Field(default="", max_length=255)
    operating_location: str = Field(default="India", max_length=160)
    sector_focus: list[str] = Field(default_factory=list)
    capacity: int = Field(default=50, ge=1, le=5000)


class IncubatorSetupUpdateRequest(CamelModel):
    setup_step: int = Field(ge=1, le=9)
    setup_completed: bool = False


class StaffInviteRequest(CamelModel):
    email: str = Field(min_length=4, max_length=255)
    role: str = Field(default="program_manager")


class ProgramCreateRequest(CamelModel):
    name: str = Field(min_length=2, max_length=200)
    description: str = Field(default="", max_length=2000)
    focus_sectors: list[str] = Field(default_factory=list)
    eligibility: str = Field(default="Early-stage founders", max_length=255)
    duration_weeks: int = Field(default=16, ge=1, le=104)


class CohortCreateRequest(CamelModel):
    program_id: Optional[str] = None
    name: str = Field(min_length=2, max_length=160)
    start_date: str = Field(default="", max_length=40)
    end_date: str = Field(default="", max_length=40)


class ApplicationSubmitRequest(CamelModel):
    program_id: Optional[str] = None
    startup_name: str = Field(min_length=2, max_length=200)
    founder_name: str = Field(min_length=2, max_length=160)
    founder_email: str = Field(min_length=4, max_length=255)
    problem_statement: str = Field(default="", max_length=2000)
    proposed_solution: str = Field(default="", max_length=2000)
    target_customers: str = Field(default="", max_length=255)
    industry: str = Field(default="Technology", max_length=100)
    startup_stage: str = Field(default="Idea / MVP", max_length=60)
    business_model: str = Field(default="", max_length=1500)
    validation_evidence: str = Field(default="", max_length=1500)


class ApplicationReviewRequest(CamelModel):
    status: str
    review_notes: str = Field(default="", max_length=2000)
    cohort_id: Optional[str] = None


class CapabilityUpsertRequest(CamelModel):
    startup_id: str
    domain: str = Field(default="Technical")
    capability_name: str = Field(min_length=2, max_length=120)
    proficiency: int = Field(default=2, ge=1, le=5)
    evidence: str = Field(default="", max_length=1000)
    verified: bool = False


class ExperimentCreateRequest(CamelModel):
    startup_id: str
    hypothesis: str = Field(min_length=3, max_length=1500)
    validation_method: str = Field(default="Customer Interviews", max_length=120)
    evidence: str = Field(default="", max_length=1500)
    findings: str = Field(default="", max_length=1500)
    confidence_level: str = Field(default="low")
    status: str = Field(default="planned")


class MilestoneCreateRequest(CamelModel):
    startup_id: str
    title: str = Field(min_length=2, max_length=200)
    phase: str = Field(default="MVP", max_length=60)
    owner: str = Field(default="", max_length=120)
    target_date: str = Field(default="", max_length=40)


class MentorCreateRequest(CamelModel):
    name: str = Field(min_length=2, max_length=160)
    email: Optional[str] = None
    expertise_categories: list[str] = Field(default_factory=list)
    industry: str = Field(default="Technology", max_length=100)
    availability: str = Field(default="2 hrs/week", max_length=100)
    bio: str = Field(default="", max_length=1500)


class MentorshipRequestCreate(CamelModel):
    startup_id: str
    mentor_id: str
    topic: str = Field(min_length=2, max_length=200)
    scheduled_date: str = Field(default="", max_length=40)
    action_items: list[str] = Field(default_factory=list)


class StartupFundingUpdateRequest(CamelModel):
    mvp_status: Optional[str] = None
    mvp_completion_pct: Optional[int] = Field(default=None, ge=0, le=100)
    funding_readiness_pct: Optional[int] = Field(default=None, ge=0, le=100)
    pitch_deck_sections: Optional[dict] = None


class IncubatorCopilotRequest(CamelModel):
    message: str = Field(min_length=2, max_length=2000)
