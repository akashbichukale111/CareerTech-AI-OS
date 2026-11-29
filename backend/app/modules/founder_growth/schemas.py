from typing import Literal
from pydantic import Field
from app.schemas.clarity import CamelModel


class GrowthOnboardRequest(CamelModel):
    user_category: Literal["Professional", "CXO", "Founder"] = "Professional"
    current_role: str = Field(default="", max_length=140)
    current_industry: str = Field(default="", max_length=120)
    years_experience: int = Field(default=3, ge=0, le=50)
    target_role: str = Field(default="", max_length=140)
    preferred_industry: str = Field(default="", max_length=120)
    skills: list[str] = Field(default_factory=list)
    selected_goals: list[str] = Field(default_factory=list)
    startup_stage: str = Field(default="Exploring", max_length=60)


class TransitionAnalyzeRequest(CamelModel):
    target_role: str = Field(min_length=2, max_length=140)


class LeadershipRunRequest(CamelModel):
    scenario_key: str = Field(min_length=2, max_length=80)
    selected_option_id: str = Field(min_length=1, max_length=80)
    reasoning: str = Field(default="", max_length=1000)


class GrowthGoalCreateRequest(CamelModel):
    horizon: Literal["short_term", "medium_term", "long_term"] = "short_term"
    category: str = Field(default="professional_growth", max_length=40)
    title: str = Field(min_length=2, max_length=200)
    target_date: str = Field(default="", max_length=40)
    evidence: str = Field(default="", max_length=1000)


class StartupIdeaCreateRequest(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    problem_statement: str = Field(default="", max_length=2000)
    target_customer: str = Field(default="", max_length=240)
    value_proposition: str = Field(default="", max_length=2000)
    stage: Literal["assumption", "validating", "mvp", "launched"] = "assumption"
    assumptions: list[str] = Field(default_factory=list)


class StartupIdeaUpdateRequest(CamelModel):
    personas: list[dict] | None = None
    business_model: dict | None = None
    mvp_plan: dict | None = None
    pitch_deck: dict | None = None
    stage: Literal["assumption", "validating", "mvp", "launched"] | None = None


class GrowthCopilotRequest(CamelModel):
    message: str = Field(min_length=2, max_length=1000)
