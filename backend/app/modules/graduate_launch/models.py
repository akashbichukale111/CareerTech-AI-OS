from datetime import datetime, timezone
import uuid
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class GraduateProfile(Base):
    __tablename__ = "gl_graduate_profiles"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    qualification_level: Mapped[str] = mapped_column(String(40), default="Undergraduate")  # Undergraduate | Postgraduate
    degree: Mapped[str] = mapped_column(String(80), default="B.Tech / BE")
    specialization: Mapped[str] = mapped_column(String(120), default="Computer Science")
    institution: Mapped[str] = mapped_column(String(200), default="")
    graduation_year: Mapped[int] = mapped_column(Integer, default=2026)
    academic_status: Mapped[str] = mapped_column(String(60), default="Final-year student")
    target_role: Mapped[str] = mapped_column(String(120), default="Software Developer")
    preferred_locations: Mapped[list[str]] = mapped_column(JSON, default=list)
    work_mode: Mapped[str] = mapped_column(String(40), default="Hybrid")
    technical_skills: Mapped[list[str]] = mapped_column(JSON, default=list)
    soft_skills: Mapped[list[str]] = mapped_column(JSON, default=list)
    languages: Mapped[list[str]] = mapped_column(JSON, default=list)
    academic_projects: Mapped[list[dict]] = mapped_column(JSON, default=list)
    internships: Mapped[list[dict]] = mapped_column(JSON, default=list)
    certifications: Mapped[list[str]] = mapped_column(JSON, default=list)
    launch_stage: Mapped[str] = mapped_column(String(40), default="discover")  # discover|assess|build|position|prepare|apply|grow
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    assessments: Mapped[list["EmployabilityAssessment"]] = relationship(back_populates="graduate", cascade="all, delete-orphan")
    roadmaps: Mapped[list["GraduateRoadmap"]] = relationship(back_populates="graduate", cascade="all, delete-orphan")
    practice_sessions: Mapped[list["AptitudePracticeSession"]] = relationship(back_populates="graduate", cascade="all, delete-orphan")


class EmployabilityAssessment(Base):
    __tablename__ = "gl_employability_assessments"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    graduate_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("gl_graduate_profiles.id", ondelete="CASCADE"), index=True)
    target_role: Mapped[str] = mapped_column(String(120), nullable=False)
    overall_score: Mapped[int] = mapped_column(Integer, default=0)
    dimensions: Mapped[dict] = mapped_column(JSON, default=dict)
    evidence: Mapped[list[str]] = mapped_column(JSON, default=list)
    next_actions: Mapped[list[str]] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    graduate: Mapped["GraduateProfile"] = relationship(back_populates="assessments")


class GraduateRoadmap(Base):
    __tablename__ = "gl_roadmaps"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    graduate_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("gl_graduate_profiles.id", ondelete="CASCADE"), index=True)
    target_role: Mapped[str] = mapped_column(String(120), nullable=False)
    track_level: Mapped[str] = mapped_column(String(32), default="beginner")  # beginner | advanced
    milestones: Mapped[list[dict]] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    graduate: Mapped["GraduateProfile"] = relationship(back_populates="roadmaps")


class AptitudePracticeSession(Base):
    __tablename__ = "gl_practice_sessions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    graduate_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("gl_graduate_profiles.id", ondelete="CASCADE"), index=True)
    category: Mapped[str] = mapped_column(String(60), default="aptitude")  # aptitude | communication
    topic: Mapped[str] = mapped_column(String(80), default="Quantitative")
    total_questions: Mapped[int] = mapped_column(Integer, default=0)
    correct_count: Mapped[int] = mapped_column(Integer, default=0)
    details: Mapped[list[dict]] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    graduate: Mapped["GraduateProfile"] = relationship(back_populates="practice_sessions")
