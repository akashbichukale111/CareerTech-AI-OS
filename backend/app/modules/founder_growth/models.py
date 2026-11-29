from datetime import datetime, timezone
import uuid
from sqlalchemy import DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class GrowthProfile(Base):
    __tablename__ = "fg_growth_profiles"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    user_category: Mapped[str] = mapped_column(String(40), default="Professional")  # Professional | CXO | Founder
    current_role: Mapped[str] = mapped_column(String(140), default="")
    current_industry: Mapped[str] = mapped_column(String(120), default="")
    years_experience: Mapped[int] = mapped_column(Integer, default=3)
    target_role: Mapped[str] = mapped_column(String(140), default="")
    preferred_industry: Mapped[str] = mapped_column(String(120), default="")
    skills: Mapped[list[str]] = mapped_column(JSON, default=list)
    selected_goals: Mapped[list[str]] = mapped_column(JSON, default=list)  # career_transition | leadership | professional_growth | founder_clarity | venture_development
    startup_stage: Mapped[str] = mapped_column(String(60), default="Exploring")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    goals: Mapped[list["GrowthGoal"]] = relationship(back_populates="profile", cascade="all, delete-orphan")
    leadership_runs: Mapped[list["LeadershipScenarioRun"]] = relationship(back_populates="profile", cascade="all, delete-orphan")
    ideas: Mapped[list["StartupIdea"]] = relationship(back_populates="profile", cascade="all, delete-orphan")


class GrowthGoal(Base):
    __tablename__ = "fg_growth_goals"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("fg_growth_profiles.id", ondelete="CASCADE"), index=True)
    horizon: Mapped[str] = mapped_column(String(32), default="short_term")  # short_term | medium_term | long_term
    category: Mapped[str] = mapped_column(String(40), default="professional_growth")
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    target_date: Mapped[str] = mapped_column(String(40), default="")
    evidence: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(24), default="in_progress")  # planned | in_progress | completed
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    profile: Mapped["GrowthProfile"] = relationship(back_populates="goals")


class LeadershipScenarioRun(Base):
    __tablename__ = "fg_leadership_runs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("fg_growth_profiles.id", ondelete="CASCADE"), index=True)
    scenario_key: Mapped[str] = mapped_column(String(80), nullable=False)
    selected_option_id: Mapped[str] = mapped_column(String(80), nullable=False)
    reasoning: Mapped[str] = mapped_column(Text, default="")
    feedback: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    profile: Mapped["GrowthProfile"] = relationship(back_populates="leadership_runs")


class StartupIdea(Base):
    __tablename__ = "fg_startup_ideas"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("fg_growth_profiles.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    problem_statement: Mapped[str] = mapped_column(Text, default="")
    target_customer: Mapped[str] = mapped_column(String(240), default="")
    value_proposition: Mapped[str] = mapped_column(Text, default="")
    stage: Mapped[str] = mapped_column(String(40), default="assumption")  # assumption | validating | mvp | launched
    assumptions: Mapped[list[str]] = mapped_column(JSON, default=list)
    personas: Mapped[list[dict]] = mapped_column(JSON, default=list)
    business_model: Mapped[dict] = mapped_column(JSON, default=dict)
    mvp_plan: Mapped[dict] = mapped_column(JSON, default=dict)
    pitch_deck: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    profile: Mapped["GrowthProfile"] = relationship(back_populates="ideas")
