from datetime import datetime
import uuid
from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin, utcnow


class Resume(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_resumes"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    target_role: Mapped[str | None] = mapped_column(String(160), nullable=True)
    template_id: Mapped[str] = mapped_column(String(60), default="modern-orange", nullable=False)
    active_version_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)

    versions: Mapped[list["ResumeVersion"]] = relationship(
        back_populates="resume", cascade="all, delete-orphan", order_by="ResumeVersion.version_number.desc()"
    )


class ResumeVersion(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_resume_versions"

    resume_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_resumes.id", ondelete="CASCADE"), nullable=True, index=True
    )
    version_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    label: Mapped[str] = mapped_column(String(120), default="v1", nullable=False)
    sections: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    content: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    ai_pending_review: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    resume: Mapped["Resume"] = relationship(back_populates="versions")


class ResumeUpload(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_resume_uploads"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    original_filename: Mapped[str] = mapped_column(String(260), nullable=False)
    stored_path: Mapped[str] = mapped_column(String(500), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(120), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    parse_status: Mapped[str] = mapped_column(String(40), default="parsed", nullable=False)

    parsed_data: Mapped["ParsedResumeData | None"] = relationship(
        back_populates="upload", uselist=False, cascade="all, delete-orphan"
    )


class ParsedResumeData(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_parsed_resumes"

    upload_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_resume_uploads.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    raw_text: Mapped[str] = mapped_column(Text, nullable=False)
    structured_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    warnings: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    reviewed_and_imported: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    upload: Mapped["ResumeUpload"] = relationship(back_populates="parsed_data")


class JobDescription(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_job_descriptions"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    company: Mapped[str | None] = mapped_column(String(180), nullable=True)
    raw_text: Mapped[str] = mapped_column(Text, nullable=False)
    extracted_requirements: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)


class ATSReport(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_ats_reports"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    resume_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_resumes.id", ondelete="CASCADE"), nullable=True, index=True
    )
    job_description_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_job_descriptions.id", ondelete="SET NULL"), nullable=True
    )
    overall_score: Mapped[float] = mapped_column(Float, nullable=False)
    breakdown: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    missing_keywords: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    formatting_warnings: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    suggestions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    methodology: Mapped[str] = mapped_column(Text, nullable=False)


class JobMatch(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_job_matches"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    job_description_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_job_descriptions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    resume_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_resumes.id", ondelete="SET NULL"), nullable=True
    )
    match_score: Mapped[float] = mapped_column(Float, nullable=False)
    strengths: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    missing_competencies: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    resume_improvements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    learning_actions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    interview_topics: Mapped[list] = mapped_column(JSON, default=list, nullable=False)


class LinkedInDraft(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_linkedin_drafts"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    target_role: Mapped[str] = mapped_column(String(160), nullable=False)
    headline: Mapped[str] = mapped_column(String(260), nullable=False)
    about_section: Mapped[str] = mapped_column(Text, nullable=False)
    experience_bullets: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    suggested_keywords: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    branding_narrative: Mapped[str] = mapped_column(Text, nullable=False)
    analysis_feedback: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    approved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class InterviewSession(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_interview_sessions"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    interview_type: Mapped[str] = mapped_column(String(40), nullable=False)  # hr | technical | behavioral | role_specific | project_based | resume_based
    target_role: Mapped[str] = mapped_column(String(160), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(32), default="intermediate", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="in_progress", nullable=False)
    overall_score: Mapped[float | None] = mapped_column(Float, nullable=True)

    questions: Mapped[list["InterviewQuestion"]] = relationship(
        back_populates="session", cascade="all, delete-orphan", order_by="InterviewQuestion.order_index"
    )


class InterviewQuestion(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_interview_questions"

    session_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_interview_sessions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    expected_concepts: Mapped[list] = mapped_column(JSON, default=list, nullable=False)

    session: Mapped["InterviewSession"] = relationship(back_populates="questions")
    answer: Mapped["InterviewAnswer | None"] = relationship(
        back_populates="question", uselist=False, cascade="all, delete-orphan"
    )


class InterviewAnswer(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_interview_answers"

    question_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_interview_questions.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    answer_text: Mapped[str] = mapped_column(Text, nullable=False)

    question: Mapped["InterviewQuestion"] = relationship(back_populates="answer")
    evaluation: Mapped["InterviewEvaluation | None"] = relationship(
        back_populates="answer", uselist=False, cascade="all, delete-orphan"
    )


class InterviewEvaluation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_interview_evaluations"

    answer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_interview_answers.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    score: Mapped[float] = mapped_column(Float, nullable=False)
    clarity_feedback: Mapped[str] = mapped_column(Text, nullable=False)
    missing_concepts: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    suggested_improvement: Mapped[str] = mapped_column(Text, nullable=False)

    answer: Mapped["InterviewAnswer"] = relationship(back_populates="evaluation")


class CoverLetter(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_cover_letters"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    company: Mapped[str | None] = mapped_column(String(160), nullable=True)
    target_role: Mapped[str] = mapped_column(String(160), nullable=False)
    tone: Mapped[str] = mapped_column(String(40), default="professional", nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    resume_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_resumes.id", ondelete="SET NULL"), nullable=True
    )
    job_description_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_job_descriptions.id", ondelete="SET NULL"), nullable=True
    )


class JobApplication(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_job_applications"
    __table_args__ = (Index("ix_pos_app_user_stage", "user_id", "stage"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    company_name: Mapped[str] = mapped_column(String(180), nullable=False)
    job_role: Mapped[str] = mapped_column(String(180), nullable=False)
    stage: Mapped[str] = mapped_column(String(32), default="saved", nullable=False)
    applied_date: Mapped[str | None] = mapped_column(String(32), nullable=True)
    interview_schedule: Mapped[str | None] = mapped_column(String(120), nullable=True)
    follow_up_date: Mapped[str | None] = mapped_column(String(32), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    resume_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_resumes.id", ondelete="SET NULL"), nullable=True
    )
    job_description_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_job_descriptions.id", ondelete="SET NULL"), nullable=True
    )

    activities: Mapped[list["ApplicationActivity"]] = relationship(
        back_populates="application", cascade="all, delete-orphan", order_by="ApplicationActivity.created_at.desc()"
    )


class ApplicationActivity(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "pos_application_activities"

    application_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("pos_job_applications.id", ondelete="CASCADE"), nullable=False, index=True
    )
    action: Mapped[str] = mapped_column(String(120), nullable=False)
    detail: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    application: Mapped["JobApplication"] = relationship(back_populates="activities")


class PositioningAgentRun(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_agent_runs"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    agent_name: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(32), default="completed", nullable=False)
    execution_mode: Mapped[str] = mapped_column(String(40), default="deterministic_fallback", nullable=False)
    input_payload: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    steps: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    output_payload: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    review_state: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)
    review_note: Mapped[str | None] = mapped_column(Text, nullable=True)


class ReadinessReport(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "pos_readiness_reports"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    overall_readiness: Mapped[float] = mapped_column(Float, nullable=False)
    components: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    next_actions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
