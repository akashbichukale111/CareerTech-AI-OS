from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.modules.visibility import agents, analytics_service, github_service, portfolio_service, seo_service
from app.modules.visibility.schemas import (
    AchievementInput,
    AnalyticsEventRequest,
    BrandingGenerateRequest,
    CreatePortfolioRequest,
    EducationInput,
    ExperienceInput,
    GitHubImportRequest,
    ProjectInput,
    ProjectStoryRequest,
    SkillInput,
    SocialLinkInput,
    UpdatePortfolioRequest,
)
from app.services.profile_service import build_profile_dto

router = APIRouter(prefix="/visibility", tags=["Module 03: Digital Visibility Engine"])


@router.get("/dashboard")
def read_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    profile = build_profile_dto(db, user)
    port = portfolio_service.get_my_portfolio(db, user)
    analytics = analytics_service.get_analytics_summary(db, user)
    seo = seo_service.get_latest_seo(db, user)
    advisor = agents.run_presence_advisor(db, user)

    completion = 0
    if port:
        checks = [
            bool(port["headline"]),
            len(port["aboutMe"]) >= 40,
            len(port["skills"]) >= 3,
            len(port["projects"]) >= 1,
            len(port["educations"]) >= 1,
            len(port["socialLinks"]) >= 1,
            port["status"] == "published",
        ]
        completion = round((sum(1 for c in checks if c) / len(checks)) * 100)

    return {
        "user": {
            "displayName": profile.display_name,
            "targetRole": profile.target_role,
            "profileCompletion": profile.completion.percent if profile.completion else 0,
        },
        "portfolio": port,
        "portfolioCompletion": completion,
        "analytics": analytics,
        "seo": seo,
        "recommendations": advisor["recommendations"],
    }


@router.get("/portfolio")
def get_portfolio(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return {"portfolio": portfolio_service.get_my_portfolio(db, user)}


@router.post("/portfolio")
def create_portfolio(payload: CreatePortfolioRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.create_portfolio(db, user, payload)


@router.put("/portfolio")
def update_portfolio(payload: UpdatePortfolioRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.update_portfolio(db, user, payload)


@router.post("/portfolio/publish")
def publish_portfolio(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.set_publish_status(db, user, True)


@router.post("/portfolio/unpublish")
def unpublish_portfolio(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.set_publish_status(db, user, False)


@router.delete("/portfolio", status_code=status.HTTP_204_NO_CONTENT)
def delete_portfolio(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    portfolio_service.delete_portfolio(db, user)


# ---- Projects, Skills, Experience, Education, Achievements, Social Links ----

@router.post("/projects")
def add_project(payload: ProjectInput, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.add_project(db, user, payload)


@router.delete("/projects/{project_id}")
def delete_project(project_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.delete_project(db, user, project_id)


@router.post("/skills")
def add_skill(payload: SkillInput, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.add_skill(db, user, payload)


@router.delete("/skills/{skill_id}")
def delete_skill(skill_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.delete_skill(db, user, skill_id)


@router.post("/experience")
def add_experience(payload: ExperienceInput, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.add_experience(db, user, payload)


@router.post("/education")
def add_education(payload: EducationInput, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.add_education(db, user, payload)


@router.post("/achievements")
def add_achievement(payload: AchievementInput, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.add_achievement(db, user, payload)


@router.post("/social-links")
def add_social_link(payload: SocialLinkInput, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return portfolio_service.add_social_link(db, user, payload)


# ---- GitHub Integration ----

@router.get("/github")
def list_github(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[dict]:
    return github_service.list_github_repos(db, user)


@router.post("/github")
def import_github(payload: GitHubImportRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return github_service.import_github_repository(db, user, payload)


# ---- AI Branding, Project Story & Advisor ----

@router.post("/branding")
def generate_branding(payload: BrandingGenerateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return agents.generate_branding(db, user, payload)


@router.post("/branding/{gen_id}/approve")
def approve_branding(gen_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return agents.approve_generation(db, user, gen_id)


@router.post("/project-intelligence")
def generate_project_story(payload: ProjectStoryRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return agents.generate_project_story(db, user, payload)


@router.get("/advisor")
def get_advisor(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return agents.run_presence_advisor(db, user)


# ---- SEO & Analytics ----

@router.post("/seo")
def run_seo(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return seo_service.analyze_seo(db, user)


@router.get("/analytics")
def get_analytics(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return analytics_service.get_analytics_summary(db, user)


# ---- Public Portfolio Route & Event Tracking (No Auth Required when Published) ----

@router.get("/public/{username}")
def read_public_portfolio(username: str, db: Session = Depends(get_db)) -> dict:
    port_dict, _ = portfolio_service.get_public_portfolio(db, username)
    return port_dict


@router.post("/public/{username}/events")
def track_public_event(
    username: str,
    payload: AnalyticsEventRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> dict:
    _, pid = portfolio_service.get_public_portfolio(db, username)
    return analytics_service.record_public_event(
        db,
        portfolio_id=pid,
        payload=payload,
        client_ip=request.client.host if request.client else None,
    )
