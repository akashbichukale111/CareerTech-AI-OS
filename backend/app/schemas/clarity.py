from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field


def to_camel(s: str) -> str:
    parts = s.split("_")
    return parts[0] + "".join(p.capitalize() for p in parts[1:])


class CamelModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True, alias_generator=to_camel)


# ---------- Auth ----------

class AuthRegisterRequest(CamelModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=2, max_length=120)
    consent_accepted: bool = True


class AuthLoginRequest(CamelModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class AuthResponse(CamelModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: str
    display_name: str
    onboarding_completed: bool = False


class OtpRequestDTO(CamelModel):
    email: EmailStr
    purpose: Literal["signup", "signin"] = "signin"
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    consent_accepted: bool = True


class OtpRequestResponseDTO(CamelModel):
    message: str
    email: str
    purpose: Literal["signup", "signin"]
    expires_in_seconds: int
    cooldown_seconds: int
    delivery_mode: Literal["smtp", "development_preview"]
    dev_otp_preview: str | None = None
    challenge_token: str | None = None


class OtpVerifyRequestDTO(CamelModel):
    email: EmailStr
    code: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")
    purpose: Literal["signup", "signin"] = "signin"
    challenge_token: str | None = None


class UserSessionDTO(CamelModel):
    id: str
    user_agent: str | None = None
    ip_address: str | None = None
    created_at: str
    expires_at: str
    is_current: bool = False


class SessionListResponseDTO(CamelModel):
    sessions: list[UserSessionDTO]


# ---------- Profile ----------

SkillSource = Literal["self_reported", "assessment", "roadmap"]


class ProfileSkillDTO(CamelModel):
    id: str
    name: str
    level: int = Field(ge=0, le=5)
    source: SkillSource | None = "self_reported"


class CurrentRoleDTO(CamelModel):
    title: str
    industry: str | None = None
    years_experience: int | None = Field(default=None, ge=0, le=60)
    skills: list[ProfileSkillDTO] = Field(default_factory=list)


class MissingProfileFieldDTO(CamelModel):
    key: str
    label: str


class ProfileCompletionDTO(CamelModel):
    percent: int = Field(ge=0, le=100)
    missing: list[MissingProfileFieldDTO] = Field(default_factory=list)


class ActivityItemDTO(CamelModel):
    id: str
    kind: Literal["assessment", "roadmap", "career", "skill", "copilot"]
    title: str
    at: str


AssessmentType = Literal["interest", "aptitude", "personality", "technical"]
AssessmentStatus = Literal["not_started", "in_progress", "submitted", "completed"]


class AssessmentSummaryDTO(CamelModel):
    id: str
    type: AssessmentType
    status: AssessmentStatus
    answered: int
    total: int
    updated_at: str
    submitted_at: str | None = None


class ClarityProfileDTO(CamelModel):
    id: str
    display_name: str
    verified_email: str | None = None
    headline: str | None = None
    mobile_number: str | None = None
    avatar_url: str | None = None
    date_of_birth: str | None = None
    education_level: str | None = None
    institution: str | None = None
    graduation_year: int | None = None
    current_status: str | None = None
    target_role: str | None = None
    location: str | None = None
    guardian_consent: bool = False
    onboarding_completed: bool = False
    interests: list[str] = Field(default_factory=list)
    preferences: dict[str, Any] = Field(default_factory=dict)
    completion: ProfileCompletionDTO | None = None
    skills: list[ProfileSkillDTO] = Field(default_factory=list)
    current_role: CurrentRoleDTO | None = None
    assessments: list[AssessmentSummaryDTO] = Field(default_factory=list)
    activities: list[ActivityItemDTO] = Field(default_factory=list)


class ProfileSkillInput(CamelModel):
    id: str
    level: int = Field(ge=0, le=5)
    source: SkillSource = "self_reported"


class UpdateProfileRequest(CamelModel):
    display_name: str | None = Field(default=None, min_length=2, max_length=120)
    headline: str | None = Field(default=None, max_length=240)
    mobile_number: str | None = Field(default=None, max_length=32)
    avatar_url: str | None = Field(default=None, max_length=200000)
    date_of_birth: str | None = Field(default=None, max_length=20)
    education_level: str | None = Field(default=None, max_length=160)
    institution: str | None = Field(default=None, max_length=200)
    graduation_year: int | None = Field(default=None, ge=1960, le=2040)
    current_status: str | None = Field(default=None, max_length=80)
    target_role: str | None = Field(default=None, max_length=160)
    location: str | None = Field(default=None, max_length=160)
    current_role_title: str | None = Field(default=None, max_length=160)
    current_role_industry: str | None = Field(default=None, max_length=160)
    years_experience: int | None = Field(default=None, ge=0, le=60)
    guardian_consent: bool | None = None
    onboarding_completed: bool | None = None
    preferences: dict[str, Any] | None = None
    skills: list[ProfileSkillInput] | None = None
    interests: list[str] | None = None


# ---------- Assessments ----------

QuestionKind = Literal["single_choice", "multi_choice", "scale", "text"]


class QuestionOptionDTO(CamelModel):
    id: str
    label: str


class ScaleMetaDTO(CamelModel):
    min: int
    max: int
    min_label: str
    max_label: str


class AssessmentQuestionDTO(CamelModel):
    id: str
    prompt: str
    help: str | None = None
    kind: QuestionKind
    required: bool
    options: list[QuestionOptionDTO] | None = None
    scale: ScaleMetaDTO | None = None
    min_length: int | None = None
    max_length: int | None = None


class AssessmentSectionDTO(CamelModel):
    id: str
    title: str
    description: str | None = None
    questions: list[AssessmentQuestionDTO]


class ResultDimensionDTO(CamelModel):
    key: str
    label: str
    value: float
    max: float
    description: str | None = None


class AssessmentResultsDTO(CamelModel):
    dimensions: list[ResultDimensionDTO]
    summary: str | None = None
    methodology: str | None = None
    generated_at: str


class AssessmentDTO(CamelModel):
    id: str
    type: AssessmentType
    title: str
    description: str
    status: AssessmentStatus
    sections: list[AssessmentSectionDTO]
    responses: dict[str, Any]
    updated_at: str
    results: AssessmentResultsDTO | None = None


class AssessmentHistoryResponseDTO(CamelModel):
    assessments: list[AssessmentDTO]


class CreateAssessmentRequest(CamelModel):
    type: AssessmentType


class ResponseItemInput(CamelModel):
    question_id: str
    value: str | list[str] | int | float


class SaveResponsesRequest(CamelModel):
    responses: list[ResponseItemInput]


class SaveResponsesResultDTO(CamelModel):
    saved_at: str
    answered: int


# ---------- Careers & Matching ----------

Priority = Literal["high", "medium", "low"]


class CompetencyDTO(CamelModel):
    id: str
    name: str
    required_level: int = Field(ge=1, le=5)
    importance: Literal["core", "important", "helpful"] | None = None


class CareerDTO(CamelModel):
    id: str
    title: str
    category: str
    description: str
    responsibilities: list[str] | None = None
    competencies: list[CompetencyDTO]
    education_requirements: list[str]
    industries: list[str]
    industry_notes: str | None = None


class CareerCatalogResponseDTO(CamelModel):
    careers: list[CareerDTO]
    shortlisted_ids: list[str] = Field(default_factory=list)


class MatchedItemDTO(CamelModel):
    name: str
    detail: str | None = None


class MissingItemDTO(CamelModel):
    name: str
    priority: Priority


class CareerMatchDTO(CamelModel):
    career_id: str
    rank: int
    title: str
    category: str
    summary: str
    score: float | None = None
    explanation: str
    strengths: list[MatchedItemDTO]
    missing: list[MissingItemDTO]


class CareerMatchesResponseDTO(CamelModel):
    generated_at: str | None = None
    based_on_assessment_ids: list[str]
    matches: list[CareerMatchDTO]


class ShortlistResponseDTO(CamelModel):
    career_ids: list[str]


# ---------- Skill Gaps ----------

class SkillHistoryPointDTO(CamelModel):
    at: str
    level: int


class SkillGapItemDTO(CamelModel):
    skill_id: str
    name: str
    category: str | None = None
    current_level: int
    required_level: int
    priority: Priority
    history: list[SkillHistoryPointDTO] | None = None
    resource_ids: list[str] | None = None


class SkillGapReportDTO(CamelModel):
    career_id: str
    career_title: str
    generated_at: str
    items: list[SkillGapItemDTO]


# ---------- Roadmaps ----------

Horizon = Literal["short", "medium", "long"]
MilestoneStatus = Literal["not_started", "in_progress", "completed"]


class RoadmapTaskDTO(CamelModel):
    id: str
    title: str
    type: Literal["learn", "practice", "project", "reflect"]
    done: bool


class ProjectIdeaDTO(CamelModel):
    id: str
    title: str
    description: str


class MilestoneDTO(CamelModel):
    id: str
    title: str
    description: str
    horizon: Horizon
    target_label: str | None = None
    status: MilestoneStatus
    depends_on_milestone_id: str | None = None
    tasks: list[RoadmapTaskDTO]
    projects: list[ProjectIdeaDTO] | None = None


class RoadmapDTO(CamelModel):
    id: str
    career_id: str
    title: str
    created_at: str
    milestones: list[MilestoneDTO]


class RoadmapsResponseDTO(CamelModel):
    roadmaps: list[RoadmapDTO]


class CreateRoadmapRequest(CamelModel):
    career_id: str


class TaskUpdateInput(CamelModel):
    id: str
    done: bool


class UpdateMilestoneRequest(CamelModel):
    status: MilestoneStatus | None = None
    tasks: list[TaskUpdateInput] | None = None


# ---------- Learning ----------

LearningKind = Literal["course", "skill", "project", "path"]


class LearningRecommendationDTO(CamelModel):
    id: str
    kind: LearningKind
    title: str
    provider: str | None = None
    description: str
    url: str | None = None
    skills: list[str]
    level: Literal["beginner", "intermediate", "advanced"] | None = None
    duration_label: str | None = None
    reason: str | None = None


class LearningRecommendationsResponseDTO(CamelModel):
    recommendations: list[LearningRecommendationDTO]


# ---------- Transition ----------

class TransitionStageDTO(CamelModel):
    stage: int
    title: str
    focus: str
    actions: list[str]


class TransitionAnalysisDTO(CamelModel):
    current_role: str
    target_career_id: str
    target_career_title: str
    transferable_skills: list[str]
    missing_gaps: list[SkillGapItemDTO]
    stages: list[TransitionStageDTO]


# ---------- Agents ----------

AgentRunStatus = Literal["queued", "running", "awaiting_review", "completed", "failed"]
AgentStepStatus = Literal["pending", "running", "done", "failed"]
ReviewState = Literal["not_required", "pending", "approved", "rejected"]


class AgentStepDTO(CamelModel):
    id: str
    label: str
    status: AgentStepStatus
    detail: str | None = None


class EvidenceSourceDTO(CamelModel):
    id: str
    title: str
    url: str | None = None
    snippet: str | None = None


class AgentOutputDTO(CamelModel):
    text: str
    sources: list[EvidenceSourceDTO] = Field(default_factory=list)


class AgentReviewDTO(CamelModel):
    state: ReviewState
    note: str | None = None


class AgentErrorDTO(CamelModel):
    code: str
    message: str


class AgentRunDTO(CamelModel):
    id: str
    agent: str
    status: AgentRunStatus
    execution_mode: str = "deterministic_fallback"
    created_at: str
    steps: list[AgentStepDTO]
    output: AgentOutputDTO | None = None
    review: AgentReviewDTO
    error: AgentErrorDTO | None = None


class CreateAgentRunRequest(CamelModel):
    agent: str = Field(default="career_copilot")
    input: dict[str, Any]


class AgentReviewRequest(CamelModel):
    decision: Literal["approved", "rejected"]
    note: str | None = Field(default=None, max_length=500)


# ---------- RAG ----------

class KnowledgeIngestRequest(CamelModel):
    slug: str = Field(min_length=2, max_length=120)
    title: str = Field(min_length=2, max_length=220)
    source_name: str = Field(min_length=2, max_length=160)
    source_url: str | None = None
    version: str = Field(default="1.0", max_length=32)
    content: str = Field(min_length=20)
    metadata: dict[str, Any] = Field(default_factory=dict)


class KnowledgeChunkResultDTO(CamelModel):
    chunk_id: str
    document_id: str
    document_title: str
    source_name: str
    source_url: str | None = None
    version: str
    relevance_score: float
    snippet: str


class KnowledgeSearchResponseDTO(CamelModel):
    query: str
    results: list[KnowledgeChunkResultDTO]
