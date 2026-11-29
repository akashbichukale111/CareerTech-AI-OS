from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


def _to_camel(value: str) -> str:
    parts = value.split("_")
    return parts[0] + "".join(p.capitalize() for p in parts[1:])


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=_to_camel, populate_by_name=True)


class EnterpriseRegisterRequest(CamelModel):
    name: str = Field(min_length=2, max_length=200)
    industry: str = Field(default="Technology", max_length=100)
    size_range: str = Field(default="500-2000", max_length=60)
    official_email: str = Field(min_length=4, max_length=255)
    website: str = Field(default="", max_length=255)
    country: str = Field(default="India", max_length=100)
    locations: list[str] = Field(default_factory=list)


class EnterpriseSetupUpdateRequest(CamelModel):
    setup_step: int = Field(ge=1, le=9)
    setup_completed: bool = False


class BusinessUnitCreateRequest(CamelModel):
    name: str = Field(min_length=2, max_length=160)
    code: str = Field(default="", max_length=32)


class DepartmentCreateRequest(CamelModel):
    name: str = Field(min_length=2, max_length=160)
    code: str = Field(default="", max_length=32)
    business_unit_id: Optional[str] = None


class TeamCreateRequest(CamelModel):
    name: str = Field(min_length=2, max_length=160)
    department_id: Optional[str] = None


class JobRoleCreateRequest(CamelModel):
    job_family: str = Field(default="Engineering", max_length=120)
    title: str = Field(min_length=2, max_length=160)
    required_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    critical_capabilities: list[str] = Field(default_factory=list)


class StaffInviteRequest(CamelModel):
    email: str = Field(min_length=4, max_length=255)
    role: str = Field(default="employee")
    department_id: Optional[str] = None


class EmployeeCreateRequest(CamelModel):
    full_name: str = Field(min_length=2, max_length=160)
    email: str = Field(min_length=4, max_length=255)
    employee_code: str = Field(default="", max_length=64)
    department_id: Optional[str] = None
    job_role_id: Optional[str] = None
    location: str = Field(default="", max_length=120)
    target_role: str = Field(default="", max_length=140)
    career_interests: list[str] = Field(default_factory=list)


class EmployeeCsvImportRequest(CamelModel):
    csv_text: str = Field(min_length=5, max_length=500000)
    department_id: Optional[str] = None


class EmployeeSkillUpsertRequest(CamelModel):
    employee_id: str
    skill_name: str = Field(min_length=1, max_length=120)
    category: str = Field(default="Technical Skills", max_length=80)
    proficiency: int = Field(default=2, ge=1, le=5)
    evidence_type: str = Field(default="employee_declared")


class DevelopmentPlanCreateRequest(CamelModel):
    employee_id: str
    title: str = Field(min_length=2, max_length=200)
    objectives: str = Field(default="", max_length=2000)
    skills_to_improve: list[str] = Field(default_factory=list)
    learning_activities: list[str] = Field(default_factory=list)
    milestones: list[str] = Field(default_factory=list)
    review_date: str = Field(default="", max_length=40)


class InternalOpportunityCreateRequest(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    opportunity_type: str = Field(default="Internal Job Opening", max_length=60)
    department_id: Optional[str] = None
    required_skills: list[str] = Field(default_factory=list)
    description: str = Field(default="", max_length=2000)


class MobilityApplyRequest(CamelModel):
    status: str = Field(default="interested")
    human_reviewer_notes: Optional[str] = None


class ReskillingProgramCreateRequest(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    target_capabilities: list[str] = Field(default_factory=list)
    department_id: Optional[str] = None
    duration_weeks: int = Field(default=8, ge=1, le=52)


class OutplacementCreateRequest(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    support_resources: list[str] = Field(default_factory=list)
    employee_emails: list[str] = Field(default_factory=list)


class EnterpriseCopilotRequest(CamelModel):
    message: str = Field(min_length=2, max_length=2000)
