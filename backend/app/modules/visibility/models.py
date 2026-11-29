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


class Portfolio(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "vis_portfolios"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    username: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    headline: Mapped[str] = mapped_column(String(260), nullable=False, default="")
    about_me: Mapped[str] = mapped_column(Text, nullable=False, default="")
    career_objective: Mapped[str | None] = mapped_column(Text, nullable=True)
    professional_identity: Mapped[str] = mapped_column(String(100), default="Software Developer", nullable=False)
    location: Mapped[str | None] = mapped_column(String(160), nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    show_email: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    public_consent: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Design & Theme
    theme_id: Mapped[str] = mapped_column(String(60), default="modern-dev", nullable=False)
    typography: Mapped[str] = mapped_column(String(60), default="bricolage-jakarta", nullable=False)
    layout_mode: Mapped[str] = mapped_column(String(40), default="standard", nullable=False)
    accent_color: Mapped[str] = mapped_column(String(30), default="#0d9488", nullable=False)
    card_style: Mapped[str] = mapped_column(String(40), default="elevated", nullable=False)
    sections_order: Mapped[list] = mapped_column(
        JSON, default=lambda: ["about", "skills", "projects", "experience", "education", "achievements", "contact"], nullable=False
    )

    # AI Bios
    short_bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    long_bio: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Publishing
    status: Mapped[str] = mapped_column(String(24), default="draft", nullable=False)  # draft | published
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    projects: Mapped[list["PortfolioProject"]] = relationship(
        back_populates="portfolio", cascade="all, delete-orphan", order_by="PortfolioProject.order_index"
    )
    skills: Mapped[list["PortfolioSkill"]] = relationship(
        back_populates="portfolio", cascade="all, delete-orphan"
    )
    experiences: Mapped[list["PortfolioExperience"]] = relationship(
        back_populates="portfolio", cascade="all, delete-orphan"
    )
    educations: Mapped[list["PortfolioEducation"]] = relationship(
        back_populates="portfolio", cascade="all, delete-orphan"
    )
    achievements: Mapped[list["PortfolioAchievement"]] = relationship(
        back_populates="portfolio", cascade="all, delete-orphan"
    )
    social_links: Mapped[list["SocialLink"]] = relationship(
        back_populates="portfolio", cascade="all, delete-orphan"
    )


class PortfolioProject(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "vis_projects"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("vis_portfolios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(80), default="Web Development", nullable=False)
    short_description: Mapped[str] = mapped_column(Text, nullable=False)
    problem_statement: Mapped[str | None] = mapped_column(Text, nullable=True)
    solution: Mapped[str | None] = mapped_column(Text, nullable=True)
    architecture_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    challenges: Mapped[str | None] = mapped_column(Text, nullable=True)
    results: Mapped[str | None] = mapped_column(Text, nullable=True)
    future_improvements: Mapped[str | None] = mapped_column(Text, nullable=True)
    technologies: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    user_role: Mapped[str | None] = mapped_column(String(140), nullable=True)
    key_features: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    github_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    demo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    start_date: Mapped[str | None] = mapped_column(String(32), nullable=True)
    completion_date: Mapped[str | None] = mapped_column(String(32), nullable=True)
    featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    portfolio: Mapped["Portfolio"] = relationship(back_populates="projects")


class PortfolioSkill(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "vis_skills"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("vis_portfolios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    category: Mapped[str] = mapped_column(String(80), default="Technical", nullable=False)
    level: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    verified_source: Mapped[str] = mapped_column(String(40), default="shared_profile", nullable=False)

    portfolio: Mapped["Portfolio"] = relationship(back_populates="skills")


class PortfolioExperience(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "vis_experiences"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("vis_portfolios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    kind: Mapped[str] = mapped_column(String(40), default="work", nullable=False)  # work | internship
    role: Mapped[str] = mapped_column(String(160), nullable=False)
    organization: Mapped[str] = mapped_column(String(180), nullable=False)
    duration: Mapped[str] = mapped_column(String(80), nullable=False, default="")
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")

    portfolio: Mapped["Portfolio"] = relationship(back_populates="experiences")


class PortfolioEducation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "vis_educations"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("vis_portfolios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    degree: Mapped[str] = mapped_column(String(180), nullable=False)
    institution: Mapped[str] = mapped_column(String(200), nullable=False)
    year: Mapped[str] = mapped_column(String(32), nullable=False, default="")
    highlights: Mapped[str | None] = mapped_column(Text, nullable=True)

    portfolio: Mapped["Portfolio"] = relationship(back_populates="educations")


class PortfolioAchievement(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "vis_achievements"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("vis_portfolios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    kind: Mapped[str] = mapped_column(String(40), default="achievement", nullable=False)  # certification | hackathon | workshop | achievement | volunteering
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    issuer: Mapped[str | None] = mapped_column(String(180), nullable=True)
    date_label: Mapped[str | None] = mapped_column(String(40), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    portfolio: Mapped["Portfolio"] = relationship(back_populates="achievements")


class SocialLink(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "vis_social_links"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("vis_portfolios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    platform: Mapped[str] = mapped_column(String(60), nullable=False)  # linkedin | github | blog | x | youtube | website
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    visible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    portfolio: Mapped["Portfolio"] = relationship(back_populates="social_links")


class GitHubRepository(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "vis_github_repos"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    repo_url: Mapped[str] = mapped_column(String(500), nullable=False)
    owner: Mapped[str] = mapped_column(String(120), nullable=False)
    repo_name: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    primary_language: Mapped[str | None] = mapped_column(String(60), nullable=True)
    stars: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    topics: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    readme_excerpt: Mapped[str] = mapped_column(Text, default="", nullable=False)
    source_status: Mapped[str] = mapped_column(String(40), default="github_api", nullable=False)  # github_api | manual_fallback
    imported_project_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)


class PortfolioAnalyticsEvent(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "vis_analytics_events"
    __table_args__ = (Index("ix_vis_analytics_port_created", "portfolio_id", "created_at"),)

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("vis_portfolios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    event_type: Mapped[str] = mapped_column(String(40), nullable=False)  # view | project_click | github_click | demo_click | contact_click
    target_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    visitor_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    referrer: Mapped[str | None] = mapped_column(String(300), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class SEOAnalysis(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "vis_seo_analyses"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("vis_portfolios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    score: Mapped[float] = mapped_column(Float, nullable=False)
    seo_title: Mapped[str] = mapped_column(String(200), nullable=False)
    meta_description: Mapped[str] = mapped_column(Text, nullable=False)
    keywords: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    checks: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    recommendations: Mapped[list] = mapped_column(JSON, default=list, nullable=False)


class VisibilityAIGeneration(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "vis_ai_generations"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    portfolio_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("vis_portfolios.id", ondelete="CASCADE"), nullable=True
    )
    kind: Mapped[str] = mapped_column(String(40), nullable=False)  # branding | project_story | advisor
    execution_mode: Mapped[str] = mapped_column(String(60), default="deterministic_fallback", nullable=False)
    generated_payload: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    approved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
