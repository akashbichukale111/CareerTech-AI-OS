from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


def _to_camel(value: str) -> str:
    parts = value.split("_")
    return parts[0] + "".join(p.capitalize() for p in parts[1:])


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=_to_camel, populate_by_name=True)


class InstitutionRegisterRequest(CamelModel):
    name: str = Field(min_length=2, max_length=200)
    institution_type: str = Field(default="College", max_length=80)
    official_email: str = Field(min_length=4, max_length=255)
    website: str = Field(default="", max_length=255)
    contact_person: str = Field(default="", max_length=160)
    address: str = Field(default="", max_length=300)
    campus_count: int = Field(default=1, ge=1, le=500)
    estimated_students: int = Field(default=500, ge=1, le=500000)


class InstitutionSetupUpdateRequest(CamelModel):
    setup_step: int = Field(ge=1, le=9)
    setup_completed: bool = False
    branding_json: Optional[dict] = None


class CampusCreateRequest(CamelModel):
    name: str = Field(min_length=2, max_length=160)
    location: str = Field(default="", max_length=200)


class DepartmentCreateRequest(CamelModel):
    name: str = Field(min_length=2, max_length=160)
    code: str = Field(default="", max_length=32)
    campus_id: Optional[str] = None


class AcademicProgramCreateRequest(CamelModel):
    name: str = Field(min_length=1, max_length=120)
    department_id: Optional[str] = None
    degree_level: str = Field(default="UG", max_length=40)
    duration_years: int = Field(default=3, ge=1, le=8)


class AcademicBatchCreateRequest(CamelModel):
    program_id: Optional[str] = None
    academic_year: str = Field(default="2026-27", max_length=32)
    batch_name: str = Field(min_length=1, max_length=80)
    graduation_year: int = Field(default=2027, ge=2020, le=2040)


class StaffInviteRequest(CamelModel):
    email: str = Field(min_length=4, max_length=255)
    role: str = Field(default="faculty")
    department_id: Optional[str] = None


class StudentEnrollRequest(CamelModel):
    full_name: str = Field(min_length=2, max_length=160)
    email: str = Field(min_length=4, max_length=255)
    roll_number: str = Field(default="", max_length=64)
    department_id: Optional[str] = None
    program_id: Optional[str] = None
    batch_id: Optional[str] = None
    academic_year: str = Field(default="2026-27", max_length=32)
    graduation_year: int = Field(default=2027, ge=2020, le=2040)
    guardian_consent_required: bool = False
    skills: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    target_roles: list[str] = Field(default_factory=list)


class StudentCsvImportRequest(CamelModel):
    csv_text: str = Field(min_length=5, max_length=500000)
    department_id: Optional[str] = None
    program_id: Optional[str] = None
    batch_id: Optional[str] = None


class StudentUpdateRequest(CamelModel):
    enrollment_status: Optional[str] = None
    skills: Optional[list[str]] = None
    interests: Optional[list[str]] = None
    target_roles: Optional[list[str]] = None
    readiness_score: Optional[int] = Field(default=None, ge=0, le=100)
    resume_completed: Optional[bool] = None
    interview_practice_count: Optional[int] = Field(default=None, ge=0, le=500)
    placement_status: Optional[str] = None
    placed_company: Optional[str] = None


class AssessmentCampaignCreateRequest(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    assessment_type: str = Field(min_length=2, max_length=80)
    target_department_id: Optional[str] = None
    target_batch_id: Optional[str] = None
    due_date: str = Field(default="", max_length=40)


class AssessmentSubmitRequest(CamelModel):
    score_pct: int = Field(ge=0, le=100)
    strengths: list[str] = Field(default_factory=list)
    skill_gaps: list[str] = Field(default_factory=list)
    recommended_paths: list[str] = Field(default_factory=list)
    responses: dict = Field(default_factory=dict)


class CampusProgramCreateRequest(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    category: str = Field(min_length=2, max_length=80)
    objectives: str = Field(default="", max_length=2000)
    department_id: Optional[str] = None
    duration_weeks: int = Field(default=6, ge=1, le=52)
    milestones: list[str] = Field(default_factory=list)


class ProgramProgressUpdateRequest(CamelModel):
    enrollment_id: str
    progress_pct: int = Field(ge=0, le=100)
    completed_milestones: list[str] = Field(default_factory=list)
    status: str = Field(default="in_progress")


class FacultyNoteCreateRequest(CamelModel):
    enrollment_id: str
    note_type: str = Field(default="guidance")
    content: str = Field(min_length=2, max_length=3000)


class CopilotQueryRequest(CamelModel):
    message: str = Field(min_length=2, max_length=2000)
