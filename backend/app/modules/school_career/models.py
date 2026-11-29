from datetime import datetime, timezone
import uuid
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class SchoolOrganization(Base):
    __tablename__ = "sc_organizations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    admin_user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    board: Mapped[str] = mapped_column(String(80), default="CBSE")
    city: Mapped[str] = mapped_column(String(120), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    classes: Mapped[list["SchoolClass"]] = relationship(back_populates="organization", cascade="all, delete-orphan")


class SchoolClass(Base):
    __tablename__ = "sc_classes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sc_organizations.id", ondelete="CASCADE"), index=True)
    grade_label: Mapped[str] = mapped_column(String(40), nullable=False)  # e.g. "Grade 8 - A"
    stage: Mapped[str] = mapped_column(String(24), default="grades_8_10")  # grades_3_7 | grades_8_10 | grades_11_12
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    organization: Mapped["SchoolOrganization"] = relationship(back_populates="classes")


class StudentProfile(Base):
    __tablename__ = "sc_student_profiles"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    organization_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("sc_organizations.id", ondelete="SET NULL"), nullable=True, index=True)
    school_class_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("sc_classes.id", ondelete="SET NULL"), nullable=True)

    student_name: Mapped[str] = mapped_column(String(140), default="")
    grade_number: Mapped[int] = mapped_column(Integer, default=8)
    stage: Mapped[str] = mapped_column(String(24), default="grades_8_10")  # grades_3_7 | grades_8_10 | grades_11_12
    board: Mapped[str] = mapped_column(String(60), default="CBSE")
    learning_style: Mapped[str] = mapped_column(String(80), default="Visual & Hands-on")
    interests: Mapped[list[str]] = mapped_column(JSON, default=list)
    favorite_subjects: Mapped[list[str]] = mapped_column(JSON, default=list)
    strengths: Mapped[list[str]] = mapped_column(JSON, default=list)
    goals: Mapped[str] = mapped_column(Text, default="")
    guardian_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    guardian_consent_granted: Mapped[bool] = mapped_column(Boolean, default=False)
    is_private: Mapped[bool] = mapped_column(Boolean, default=True)  # Private by default for minors
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    activities: Mapped[list["StudentActivity"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    reports: Mapped[list["GuidanceReport"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    progress_events: Mapped[list["StudentProgressEvent"]] = relationship(back_populates="student", cascade="all, delete-orphan")


class StudentGuardianLink(Base):
    __tablename__ = "sc_guardian_links"
    __table_args__ = (UniqueConstraint("student_id", "parent_user_id", name="uq_sc_student_parent"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sc_student_profiles.id", ondelete="CASCADE"), index=True)
    parent_user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    relationship_label: Mapped[str] = mapped_column(String(40), default="Parent / Guardian")
    status: Mapped[str] = mapped_column(String(24), default="active")  # active | revoked
    notify_progress: Mapped[bool] = mapped_column(Boolean, default=True)
    discussion_notes: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class CounsellorAssignment(Base):
    __tablename__ = "sc_counsellor_assignments"
    __table_args__ = (UniqueConstraint("student_id", "counsellor_user_id", name="uq_sc_student_counsellor"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sc_student_profiles.id", ondelete="CASCADE"), index=True)
    counsellor_user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(24), default="active")
    follow_up_status: Mapped[str] = mapped_column(String(40), default="pending_review")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class CounsellingNote(Base):
    __tablename__ = "sc_counselling_notes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sc_student_profiles.id", ondelete="CASCADE"), index=True)
    counsellor_user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    recommendations: Mapped[str] = mapped_column(Text, default="")
    share_with_parent: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class StudentActivity(Base):
    __tablename__ = "sc_student_activities"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sc_student_profiles.id", ondelete="CASCADE"), index=True)
    activity_key: Mapped[str] = mapped_column(String(120), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(80), default="discovery")
    stage: Mapped[str] = mapped_column(String(24), default="grades_3_7")
    responses: Mapped[dict] = mapped_column(JSON, default=dict)
    demonstrated_strengths: Mapped[list[str]] = mapped_column(JSON, default=list)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    student: Mapped["StudentProfile"] = relationship(back_populates="activities")


class GuidanceReport(Base):
    __tablename__ = "sc_guidance_reports"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sc_student_profiles.id", ondelete="CASCADE"), index=True)
    report_type: Mapped[str] = mapped_column(String(40), default="stream_clarity")  # potential_discovery | stream_clarity | degree_guidance | parent_discussion
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    evidence_used: Mapped[list[str]] = mapped_column(JSON, default=list)
    recommendations: Mapped[list[dict]] = mapped_column(JSON, default=list)
    reasoning: Mapped[str] = mapped_column(Text, default="")
    review_status: Mapped[str] = mapped_column(String(24), default="pending_review")  # pending_review | reviewed
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    student: Mapped["StudentProfile"] = relationship(back_populates="reports")


class ConsentRecord(Base):
    __tablename__ = "sc_consent_records"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sc_student_profiles.id", ondelete="CASCADE"), index=True)
    actor_user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    consent_type: Mapped[str] = mapped_column(String(60), default="guardian_consent")
    granted: Mapped[bool] = mapped_column(Boolean, default=True)
    notes: Mapped[str] = mapped_column(String(400), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class StudentProgressEvent(Base):
    __tablename__ = "sc_progress_events"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sc_student_profiles.id", ondelete="CASCADE"), index=True)
    event_type: Mapped[str] = mapped_column(String(60), nullable=False)
    label: Mapped[str] = mapped_column(String(240), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    student: Mapped["StudentProfile"] = relationship(back_populates="progress_events")
