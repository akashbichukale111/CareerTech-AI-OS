from datetime import datetime, timezone
import re
import uuid
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.positioning.models import Resume
from app.modules.visibility.models import (
    Portfolio,
    PortfolioAchievement,
    PortfolioEducation,
    PortfolioExperience,
    PortfolioProject,
    PortfolioSkill,
    SocialLink,
)
from app.modules.visibility.schemas import (
    AchievementInput,
    CreatePortfolioRequest,
    EducationInput,
    ExperienceInput,
    ProjectInput,
    SkillInput,
    SocialLinkInput,
    UpdatePortfolioRequest,
)
from app.services.audit_service import log_audit
from app.services.profile_service import build_profile_dto


def _safe_url(url: str | None) -> str | None:
    if not url:
        return None
    u = url.strip()
    if u.startswith(("http://", "https://")):
        return u
    raise AppError(422, "INVALID_URL", "URLs must start with http:// or https://")


def _portfolio_to_dict(p: Portfolio, owner_email: str | None = None, is_public: bool = False) -> dict:
    links = [
        {"id": str(l.id), "platform": l.platform, "url": l.url, "visible": l.visible}
        for l in p.social_links
        if (not is_public or l.visible)
    ]
    return {
        "id": str(p.id),
        "username": p.username,
        "title": p.title,
        "headline": p.headline,
        "aboutMe": p.about_me,
        "careerObjective": p.career_objective,
        "professionalIdentity": p.professional_identity,
        "location": p.location,
        "avatarUrl": p.avatar_url,
        "showEmail": p.show_email,
        "email": owner_email if (p.show_email or not is_public) else None,
        "publicConsent": p.public_consent,
        "themeId": p.theme_id,
        "typography": p.typography,
        "layoutMode": p.layout_mode,
        "accentColor": p.accent_color,
        "cardStyle": p.card_style,
        "sectionsOrder": p.sections_order,
        "shortBio": p.short_bio,
        "longBio": p.long_bio,
        "status": p.status,
        "publishedAt": p.published_at.isoformat() if p.published_at else None,
        "updatedAt": p.updated_at.isoformat(),
        "projects": [
            {
                "id": str(pr.id),
                "title": pr.title,
                "category": pr.category,
                "shortDescription": pr.short_description,
                "problemStatement": pr.problem_statement,
                "solution": pr.solution,
                "architectureNotes": pr.architecture_notes,
                "challenges": pr.challenges,
                "results": pr.results,
                "futureImprovements": pr.future_improvements,
                "technologies": pr.technologies,
                "userRole": pr.user_role,
                "keyFeatures": pr.key_features,
                "githubUrl": pr.github_url,
                "demoUrl": pr.demo_url,
                "imageUrl": pr.image_url,
                "startDate": pr.start_date,
                "completionDate": pr.completion_date,
                "featured": pr.featured,
                "orderIndex": pr.order_index,
            }
            for pr in p.projects
        ],
        "skills": [
            {"id": str(sk.id), "name": sk.name, "category": sk.category, "level": sk.level, "verifiedSource": sk.verified_source}
            for sk in p.skills
        ],
        "experiences": [
            {"id": str(ex.id), "kind": ex.kind, "role": ex.role, "organization": ex.organization, "duration": ex.duration, "description": ex.description}
            for ex in p.experiences
        ],
        "educations": [
            {"id": str(ed.id), "degree": ed.degree, "institution": ed.institution, "year": ed.year, "highlights": ed.highlights}
            for ed in p.educations
        ],
        "achievements": [
            {"id": str(ac.id), "kind": ac.kind, "title": ac.title, "issuer": ac.issuer, "dateLabel": ac.date_label, "description": ac.description}
            for ac in p.achievements
        ],
        "socialLinks": links,
    }


def get_my_portfolio(db: Session, user: User) -> dict | None:
    p = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))
    if p is None:
        return None
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def create_portfolio(db: Session, user: User, payload: CreatePortfolioRequest) -> dict:
    existing_user_port = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))
    if existing_user_port is not None:
        return _portfolio_to_dict(existing_user_port, owner_email=user.email, is_public=False)

    uname = payload.username.lower().strip()
    if db.scalar(select(Portfolio).where(Portfolio.username == uname)) is not None:
        raise AppError(409, "USERNAME_TAKEN", f"Username '{uname}' is already taken. Please choose another.")

    profile = build_profile_dto(db, user)
    title = payload.title or f"{profile.display_name} — Portfolio"
    p = Portfolio(
        user_id=user.id,
        username=uname,
        title=title,
        headline=profile.headline or f"{payload.professional_identity} | {profile.target_role or 'Technology'}",
        about_me=profile.headline or f"Hi, I am {profile.display_name}, focused on {profile.target_role or payload.professional_identity}.",
        professional_identity=payload.professional_identity,
        location=profile.location,
        avatar_url=profile.avatar_url,
        theme_id=payload.theme_id,
    )
    db.add(p)
    db.flush()

    # Sync verified skills from Module 01
    for sk in profile.skills:
        db.add(PortfolioSkill(portfolio_id=p.id, name=sk.name, category="Technical", level=sk.level, verified_source="module_01_profile"))

    # Sync education & current role from Module 01
    if profile.education_level or profile.institution:
        db.add(
            PortfolioEducation(
                portfolio_id=p.id,
                degree=profile.education_level or "Degree",
                institution=profile.institution or "Institution",
                year=str(profile.graduation_year or ""),
            )
        )
    if profile.current_role:
        db.add(
            PortfolioExperience(
                portfolio_id=p.id,
                kind="work",
                role=profile.current_role.title,
                organization=profile.current_role.industry or "Organization",
                duration="Current",
                description="",
            )
        )

    # Pull resume summary from Module 02 if available
    latest_resume = db.scalar(select(Resume).where(Resume.user_id == user.id))
    if latest_resume and latest_resume.versions:
        res_summary = latest_resume.versions[0].content.get("summary")
        if res_summary:
            p.about_me = str(res_summary)

    log_audit(db, user_id=user.id, action="visibility.portfolio_created", resource_type="portfolio", resource_id=str(p.id))
    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def _require_my_portfolio(db: Session, user: User) -> Portfolio:
    p = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))
    if p is None:
        raise AppError(404, "PORTFOLIO_NOT_FOUND", "Create your portfolio first.")
    return p


def update_portfolio(db: Session, user: User, payload: UpdatePortfolioRequest) -> dict:
    p = _require_my_portfolio(db, user)
    if payload.username is not None:
        uname = payload.username.lower().strip()
        other = db.scalar(select(Portfolio).where(Portfolio.username == uname, Portfolio.id != p.id))
        if other is not None:
            raise AppError(409, "USERNAME_TAKEN", f"Username '{uname}' is already taken.")
        p.username = uname

    for field in (
        "title", "headline", "about_me", "career_objective", "professional_identity",
        "location", "avatar_url", "show_email", "public_consent", "theme_id",
        "typography", "layout_mode", "accent_color", "card_style", "sections_order",
        "short_bio", "long_bio",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(p, field, val)

    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def set_publish_status(db: Session, user: User, publish: bool) -> dict:
    p = _require_my_portfolio(db, user)
    if publish and not p.public_consent:
        raise AppError(422, "CONSENT_REQUIRED", "Public visibility consent must be enabled before publishing.")
    p.status = "published" if publish else "draft"
    p.published_at = datetime.now(timezone.utc) if publish else None
    log_audit(db, user_id=user.id, action=f"visibility.portfolio_{p.status}", resource_type="portfolio", resource_id=str(p.id))
    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def delete_portfolio(db: Session, user: User) -> None:
    p = _require_my_portfolio(db, user)
    log_audit(db, user_id=user.id, action="visibility.portfolio_deleted", resource_type="portfolio", resource_id=str(p.id))
    db.delete(p)
    db.commit()


def get_public_portfolio(db: Session, username: str) -> tuple[dict, uuid.UUID]:
    p = db.scalar(select(Portfolio).where(Portfolio.username == username.lower().strip(), Portfolio.status == "published"))
    if p is None or not p.public_consent:
        raise AppError(404, "PUBLIC_PORTFOLIO_NOT_FOUND", "Public portfolio not found or not published.")
    owner = db.scalar(select(User).where(User.id == p.user_id))
    return _portfolio_to_dict(p, owner_email=owner.email if owner else None, is_public=True), p.id


# ---- Projects, Skills, Experience, Education, Achievements, Social Links ----

def add_project(db: Session, user: User, payload: ProjectInput) -> dict:
    p = _require_my_portfolio(db, user)
    pr = PortfolioProject(
        portfolio_id=p.id,
        title=payload.title.strip(),
        category=payload.category,
        short_description=payload.short_description.strip(),
        problem_statement=payload.problem_statement,
        solution=payload.solution,
        architecture_notes=payload.architecture_notes,
        challenges=payload.challenges,
        results=payload.results,
        future_improvements=payload.future_improvements,
        technologies=payload.technologies,
        user_role=payload.user_role,
        key_features=payload.key_features,
        github_url=_safe_url(payload.github_url),
        demo_url=_safe_url(payload.demo_url),
        image_url=payload.image_url,
        start_date=payload.start_date,
        completion_date=payload.completion_date,
        featured=payload.featured,
        order_index=len(p.projects),
    )
    db.add(pr)
    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def delete_project(db: Session, user: User, project_id: str) -> dict:
    p = _require_my_portfolio(db, user)
    try:
        pid = uuid.UUID(project_id)
    except ValueError:
        raise AppError(404, "PROJECT_NOT_FOUND", "Project not found.")
    pr = db.scalar(select(PortfolioProject).where(PortfolioProject.id == pid, PortfolioProject.portfolio_id == p.id))
    if pr is None:
        raise AppError(404, "PROJECT_NOT_FOUND", "Project not found.")
    db.delete(pr)
    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def add_skill(db: Session, user: User, payload: SkillInput) -> dict:
    p = _require_my_portfolio(db, user)
    db.add(PortfolioSkill(portfolio_id=p.id, name=payload.name.strip(), category=payload.category, level=payload.level, verified_source="user_confirmed"))
    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def delete_skill(db: Session, user: User, skill_id: str) -> dict:
    p = _require_my_portfolio(db, user)
    sk = db.scalar(select(PortfolioSkill).where(PortfolioSkill.id == uuid.UUID(skill_id), PortfolioSkill.portfolio_id == p.id))
    if sk is None:
        raise AppError(404, "SKILL_NOT_FOUND", "Skill not found.")
    db.delete(sk)
    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def add_experience(db: Session, user: User, payload: ExperienceInput) -> dict:
    p = _require_my_portfolio(db, user)
    db.add(PortfolioExperience(portfolio_id=p.id, **payload.model_dump()))
    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def add_education(db: Session, user: User, payload: EducationInput) -> dict:
    p = _require_my_portfolio(db, user)
    db.add(PortfolioEducation(portfolio_id=p.id, **payload.model_dump()))
    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def add_achievement(db: Session, user: User, payload: AchievementInput) -> dict:
    p = _require_my_portfolio(db, user)
    db.add(PortfolioAchievement(portfolio_id=p.id, **payload.model_dump()))
    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)


def add_social_link(db: Session, user: User, payload: SocialLinkInput) -> dict:
    p = _require_my_portfolio(db, user)
    db.add(SocialLink(portfolio_id=p.id, platform=payload.platform, url=str(payload.url), visible=payload.visible))
    db.commit()
    db.refresh(p)
    return _portfolio_to_dict(p, owner_email=user.email, is_public=False)
