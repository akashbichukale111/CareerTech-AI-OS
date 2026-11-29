from typing import Any, Literal
from pydantic import Field, HttpUrl
from app.schemas.clarity import CamelModel

ThemeId = Literal["minimal", "modern-dev", "ai-engineer", "data-scientist", "creative", "executive"]


class CreatePortfolioRequest(CamelModel):
    username: str = Field(min_length=3, max_length=60, pattern=r"^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$")
    title: str | None = Field(default=None, max_length=200)
    professional_identity: str = Field(default="Software Developer", max_length=100)
    theme_id: ThemeId = "modern-dev"


class UpdatePortfolioRequest(CamelModel):
    username: str | None = Field(default=None, min_length=3, max_length=60, pattern=r"^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$")
    title: str | None = Field(default=None, max_length=200)
    headline: str | None = Field(default=None, max_length=260)
    about_me: str | None = Field(default=None, max_length=4000)
    career_objective: str | None = Field(default=None, max_length=1000)
    professional_identity: str | None = Field(default=None, max_length=100)
    location: str | None = Field(default=None, max_length=160)
    avatar_url: str | None = Field(default=None, max_length=200000)
    show_email: bool | None = None
    public_consent: bool | None = None
    theme_id: ThemeId | None = None
    typography: str | None = Field(default=None, max_length=60)
    layout_mode: str | None = Field(default=None, max_length=40)
    accent_color: str | None = Field(default=None, max_length=30)
    card_style: str | None = Field(default=None, max_length=40)
    sections_order: list[str] | None = None
    short_bio: str | None = Field(default=None, max_length=1000)
    long_bio: str | None = Field(default=None, max_length=4000)


class ProjectInput(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    category: str = Field(default="Web Development", max_length=80)
    short_description: str = Field(min_length=5, max_length=1000)
    problem_statement: str | None = Field(default=None, max_length=2000)
    solution: str | None = Field(default=None, max_length=2000)
    architecture_notes: str | None = Field(default=None, max_length=2000)
    challenges: str | None = Field(default=None, max_length=2000)
    results: str | None = Field(default=None, max_length=2000)
    future_improvements: str | None = Field(default=None, max_length=2000)
    technologies: list[str] = Field(default_factory=list)
    user_role: str | None = Field(default=None, max_length=140)
    key_features: list[str] = Field(default_factory=list)
    github_url: str | None = Field(default=None, max_length=500)
    demo_url: str | None = Field(default=None, max_length=500)
    image_url: str | None = Field(default=None, max_length=200000)
    start_date: str | None = Field(default=None, max_length=32)
    completion_date: str | None = Field(default=None, max_length=32)
    featured: bool = False


class SkillInput(CamelModel):
    name: str = Field(min_length=1, max_length=120)
    category: str = Field(default="Technical", max_length=80)
    level: int = Field(default=3, ge=1, le=5)


class ExperienceInput(CamelModel):
    kind: Literal["work", "internship"] = "work"
    role: str = Field(min_length=2, max_length=160)
    organization: str = Field(min_length=2, max_length=180)
    duration: str = Field(default="", max_length=80)
    description: str = Field(default="", max_length=2000)


class EducationInput(CamelModel):
    degree: str = Field(min_length=2, max_length=180)
    institution: str = Field(min_length=2, max_length=200)
    year: str = Field(default="", max_length=32)
    highlights: str | None = Field(default=None, max_length=1000)


class AchievementInput(CamelModel):
    kind: Literal["certification", "hackathon", "workshop", "achievement", "volunteering"] = "achievement"
    title: str = Field(min_length=2, max_length=200)
    issuer: str | None = Field(default=None, max_length=180)
    date_label: str | None = Field(default=None, max_length=40)
    description: str | None = Field(default=None, max_length=1000)


class SocialLinkInput(CamelModel):
    platform: Literal["linkedin", "github", "blog", "x", "youtube", "website"]
    url: HttpUrl
    visible: bool = True


class GitHubImportRequest(CamelModel):
    repo_url: str = Field(min_length=10, max_length=500)
    import_as_project: bool = True


class BrandingGenerateRequest(CamelModel):
    target_role: str | None = Field(default=None, max_length=160)
    tone: Literal["professional", "recruiter_friendly", "founder", "concise"] = "professional"


class ProjectStoryRequest(CamelModel):
    project_id: str | None = None
    title: str = Field(min_length=2, max_length=200)
    project_type: str = Field(default="AI / ML", max_length=80)
    notes: str = Field(min_length=10, max_length=3000)


class AnalyticsEventRequest(CamelModel):
    event_type: Literal["view", "project_click", "github_click", "demo_click", "contact_click"]
    target_id: str | None = Field(default=None, max_length=120)
    referrer: str | None = Field(default=None, max_length=300)
