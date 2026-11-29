from typing import Literal
from pydantic import Field
from app.schemas.clarity import CamelModel

StageType = Literal["grades_3_7", "grades_8_10", "grades_11_12"]


class StudentOnboardRequest(CamelModel):
    student_name: str = Field(min_length=2, max_length=140)
    grade_number: int = Field(ge=3, le=12)
    board: str = Field(default="CBSE", max_length=60)
    learning_style: str = Field(default="Visual & Hands-on", max_length=80)
    interests: list[str] = Field(default_factory=list)
    favorite_subjects: list[str] = Field(default_factory=list)
    strengths: list[str] = Field(default_factory=list)
    goals: str = Field(default="", max_length=1000)
    guardian_email: str | None = Field(default=None, max_length=255)
    guardian_consent_granted: bool = False


class ActivitySubmitRequest(CamelModel):
    activity_key: str = Field(min_length=2, max_length=120)
    selected_option_id: str = Field(min_length=1, max_length=120)
    reflection_note: str = Field(default="", max_length=600)


class StreamGuidanceRequest(CamelModel):
    favorite_subjects: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    learning_preference: str = Field(default="Balanced", max_length=120)
    student_note: str = Field(default="", max_length=800)


class GuideAskRequest(CamelModel):
    message: str = Field(min_length=2, max_length=1000)


class ParentLinkRequest(CamelModel):
    student_email: str = Field(min_length=4, max_length=255)
    relationship_label: str = Field(default="Parent / Guardian", max_length=40)


class ParentConsentUpdateRequest(CamelModel):
    student_id: str
    guardian_consent_granted: bool | None = None
    is_private: bool | None = None
    notify_progress: bool | None = None
    discussion_notes: str | None = Field(default=None, max_length=2000)


class CounsellorAssignRequest(CamelModel):
    student_email: str = Field(min_length=4, max_length=255)


class CounsellorNoteRequest(CamelModel):
    student_id: str
    summary: str = Field(min_length=4, max_length=2000)
    recommendations: str = Field(default="", max_length=2000)
    follow_up_status: str = Field(default="reviewed", max_length=40)
    share_with_parent: bool = True


class SchoolOrgCreateRequest(CamelModel):
    name: str = Field(min_length=2, max_length=200)
    board: str = Field(default="CBSE", max_length=80)
    city: str = Field(default="", max_length=120)


class SchoolClassCreateRequest(CamelModel):
    grade_label: str = Field(min_length=2, max_length=40)
    stage: StageType = "grades_8_10"


class SchoolEnrollRequest(CamelModel):
    student_email: str = Field(min_length=4, max_length=255)
    school_class_id: str | None = None
