from typing import Any, Literal
from pydantic import Field
from app.schemas.clarity import CamelModel

# ---------- Resumes ----------

class ResumeSectionConfig(CamelModel):
    id: str
    title: str
    visible: bool = True
    order: int = 0


class CreateResumeRequest(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    target_role: str | None = Field(default=None, max_length=160)
    template_id: str = Field(default="modern-orange", max_length=60)
    content: dict[str, Any] | None = None


class UpdateResumeRequest(CamelModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    target_role: str | None = Field(default=None, max_length=160)
    template_id: str | None = Field(default=None, max_length=60)
    sections: list[ResumeSectionConfig] | None = None
    content: dict[str, Any] | None = None
    save_as_version_label: str | None = Field(default=None, max_length=120)


class ResumeAssistRequest(CamelModel):
    section: str = Field(min_length=2, max_length=60)
    text: str = Field(min_length=5, max_length=3000)
    goal: Literal["grammar", "achievement", "quantify", "summary"] = "achievement"


class ResumeAssistReviewRequest(CamelModel):
    decision: Literal["approved", "rejected"]


class ResumeVersionDTO(CamelModel):
    id: str
    version_number: int
    label: str
    sections: list[dict[str, Any]]
    content: dict[str, Any]
    ai_pending_review: dict[str, Any] | None = None
    created_at: str


class ResumeDTO(CamelModel):
    id: str
    title: str
    target_role: str | None = None
    template_id: str
    active_version_id: str | None = None
    updated_at: str
    versions: list[ResumeVersionDTO] = Field(default_factory=list)


# ---------- Resume Parsing ----------

class ParsedResumeDTO(CamelModel):
    upload_id: str
    original_filename: str
    parse_status: str
    warnings: list[str] = Field(default_factory=list)
    raw_text_preview: str
    structured_data: dict[str, Any]
    reviewed_and_imported: bool


class ImportParsedResumeRequest(CamelModel):
    upload_id: str
    import_to_profile: bool = True
    create_resume: bool = True
    resume_title: str | None = Field(default=None, max_length=200)


# ---------- ATS Analysis ----------

class RunAtsRequest(CamelModel):
    resume_id: str | None = None
    upload_id: str | None = None
    job_description_id: str | None = None
    target_role: str | None = Field(default=None, max_length=160)
    job_description_text: str | None = Field(default=None, max_length=25000)


class AtsReportDTO(CamelModel):
    id: str
    resume_id: str | None = None
    job_description_id: str | None = None
    overall_score: float
    breakdown: dict[str, Any]
    missing_keywords: list[str]
    formatting_warnings: list[str]
    suggestions: list[str]
    methodology: str
    created_at: str


# ---------- Job Descriptions & Matching ----------

class CreateJobDescriptionRequest(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    company: str | None = Field(default=None, max_length=180)
    raw_text: str = Field(min_length=30, max_length=25000)


class RunJobMatchRequest(CamelModel):
    job_description_id: str
    resume_id: str | None = None


class JobDescriptionDTO(CamelModel):
    id: str
    title: str
    company: str | None = None
    raw_text: str
    extracted_requirements: dict[str, Any]
    created_at: str


class JobMatchDTO(CamelModel):
    id: str
    job_description_id: str
    job_title: str
    company: str | None = None
    resume_id: str | None = None
    match_score: float
    strengths: list[str]
    missing_competencies: list[str]
    resume_improvements: list[str]
    learning_actions: list[str]
    interview_topics: list[str]
    created_at: str


# ---------- LinkedIn Optimizer ----------

class LinkedInAnalyzeRequest(CamelModel):
    target_role: str = Field(min_length=2, max_length=160)
    current_headline: str | None = Field(default=None, max_length=260)
    current_about: str | None = Field(default=None, max_length=3000)


class UpdateLinkedInDraftRequest(CamelModel):
    headline: str | None = Field(default=None, max_length=260)
    about_section: str | None = Field(default=None, max_length=3000)
    experience_bullets: list[str] | None = None
    branding_narrative: str | None = Field(default=None, max_length=2000)
    approved: bool | None = None


class LinkedInDraftDTO(CamelModel):
    id: str
    target_role: str
    headline: str
    about_section: str
    experience_bullets: list[str]
    suggested_keywords: list[str]
    branding_narrative: str
    analysis_feedback: dict[str, Any]
    approved: bool
    updated_at: str


# ---------- AI Interview Coach ----------

InterviewType = Literal["hr", "technical", "behavioral", "role_specific", "project_based", "resume_based"]


class CreateInterviewRequest(CamelModel):
    interview_type: InterviewType
    target_role: str = Field(min_length=2, max_length=160)
    difficulty: Literal["beginner", "intermediate", "advanced"] = "intermediate"
    resume_id: str | None = None


class SubmitInterviewAnswerRequest(CamelModel):
    question_id: str
    answer_text: str = Field(min_length=5, max_length=4000)


class InterviewEvaluationDTO(CamelModel):
    score: float
    clarity_feedback: str
    missing_concepts: list[str]
    suggested_improvement: str


class InterviewQuestionDTO(CamelModel):
    id: str
    order_index: int
    category: str
    prompt: str
    expected_concepts: list[str]
    answer_text: str | None = None
    evaluation: InterviewEvaluationDTO | None = None


class InterviewSessionDTO(CamelModel):
    id: str
    interview_type: InterviewType
    target_role: str
    difficulty: str
    status: str
    overall_score: float | None = None
    created_at: str
    questions: list[InterviewQuestionDTO] = Field(default_factory=list)


# ---------- Cover Letters ----------

class CreateCoverLetterRequest(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    company: str | None = Field(default=None, max_length=160)
    target_role: str = Field(min_length=2, max_length=160)
    tone: Literal["professional", "enthusiastic", "concise", "executive"] = "professional"
    resume_id: str | None = None
    job_description_id: str | None = None


class UpdateCoverLetterRequest(CamelModel):
    title: str | None = Field(default=None, max_length=200)
    content: str | None = Field(default=None, min_length=20, max_length=10000)


class CoverLetterDTO(CamelModel):
    id: str
    title: str
    company: str | None = None
    target_role: str
    tone: str
    content: str
    updated_at: str


# ---------- Application Tracker ----------

ApplicationStage = Literal["saved", "applied", "shortlisted", "assessment", "interview", "offer", "rejected", "withdrawn"]


class CreateApplicationRequest(CamelModel):
    company_name: str = Field(min_length=1, max_length=180)
    job_role: str = Field(min_length=2, max_length=180)
    stage: ApplicationStage = "saved"
    applied_date: str | None = None
    interview_schedule: str | None = None
    follow_up_date: str | None = None
    notes: str | None = None
    resume_id: str | None = None
    job_description_id: str | None = None


class UpdateApplicationRequest(CamelModel):
    stage: ApplicationStage | None = None
    interview_schedule: str | None = None
    follow_up_date: str | None = None
    notes: str | None = None


class ApplicationActivityDTO(CamelModel):
    id: str
    action: str
    detail: str | None = None
    created_at: str


class JobApplicationDTO(CamelModel):
    id: str
    company_name: str
    job_role: str
    stage: ApplicationStage
    applied_date: str | None = None
    interview_schedule: str | None = None
    follow_up_date: str | None = None
    notes: str | None = None
    resume_id: str | None = None
    updated_at: str
    activities: list[ApplicationActivityDTO] = Field(default_factory=list)


# ---------- Readiness & Agents ----------

class PositioningAgentRunRequest(CamelModel):
    agent: Literal[
        "resume_intelligence",
        "ats_evaluation",
        "job_matching",
        "linkedin_optimization",
        "interview_coach",
        "positioning_copilot",
    ] = "positioning_copilot"
    message: str = Field(min_length=2, max_length=2000)
    context: dict[str, Any] = Field(default_factory=dict)


class PositioningAgentReviewRequest(CamelModel):
    decision: Literal["approved", "rejected"]
    note: str | None = Field(default=None, max_length=500)


class PositioningAgentRunDTO(CamelModel):
    id: str
    agent: str
    status: str
    execution_mode: str
    created_at: str
    steps: list[dict[str, Any]]
    output: dict[str, Any] | None = None
    review: dict[str, Any]
