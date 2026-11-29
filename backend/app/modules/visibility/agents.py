import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.agents.workflow import _call_optional_llm
from app.core.errors import AppError
from app.db.models import User
from app.modules.visibility.models import Portfolio, VisibilityAIGeneration
from app.modules.visibility.schemas import BrandingGenerateRequest, ProjectStoryRequest
from app.services.memory_service import format_memory_context
from app.services.profile_service import build_profile_dto


def generate_branding(db: Session, user: User, payload: BrandingGenerateRequest) -> dict:
    p = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))
    if p is None:
        raise AppError(404, "PORTFOLIO_NOT_FOUND", "Create your portfolio first.")

    profile = build_profile_dto(db, user)
    mem_ctx = format_memory_context(db, user)
    role = payload.target_role or profile.target_role or p.professional_identity
    skills_str = ", ".join(sk.name for sk in p.skills[:6]) or ", ".join(s.name for s in profile.skills[:6]) or "software engineering"
    proj_titles = ", ".join(pr.title for pr in p.projects[:3]) or "practical portfolio projects"

    llm_text, mode = _call_optional_llm(
        f"Generate a crisp Headline, Short Bio (2 sentences), and Long Bio (1 paragraph) for {profile.display_name} targeting '{role}' in tone '{payload.tone}'. Use ONLY verified skills ({skills_str}) and projects ({proj_titles}).",
        f"Profile: {profile.display_name}, {profile.education_level or ''}\nMemory: {mem_ctx}",
        system_override="You are a truthful Personal Branding Advisor. Never invent employers, certifications, or fake metrics.",
    )

    headline = f"{profile.display_name} | {role} · {skills_str.split(',')[0].strip()}"
    short_bio = f"{profile.display_name} is a {role} skilled in {skills_str}, building projects such as {proj_titles}."
    long_bio = llm_text or (
        f"I am {profile.display_name}, a {p.professional_identity} focused on {role}. "
        f"My core toolkit spans {skills_str}, demonstrated through {proj_titles}. "
        f"I care about clean architecture, verifiable quality, and continuous growth."
    )

    gen = VisibilityAIGeneration(
        user_id=user.id,
        portfolio_id=p.id,
        kind="branding",
        execution_mode=mode,
        generated_payload={
            "headline": headline,
            "shortBio": short_bio,
            "longBio": long_bio,
            "tone": payload.tone,
        },
        approved=False,
    )
    db.add(gen)
    db.commit()
    db.refresh(gen)
    return {
        "id": str(gen.id),
        "kind": gen.kind,
        "executionMode": gen.execution_mode,
        "approved": gen.approved,
        "payload": gen.generated_payload,
    }


def approve_generation(db: Session, user: User, gen_id: str) -> dict:
    try:
        gid = uuid.UUID(gen_id)
    except ValueError:
        raise AppError(404, "GENERATION_NOT_FOUND", "AI generation not found.")
    gen = db.scalar(select(VisibilityAIGeneration).where(VisibilityAIGeneration.id == gid, VisibilityAIGeneration.user_id == user.id))
    if gen is None:
        raise AppError(404, "GENERATION_NOT_FOUND", "AI generation not found.")

    gen.approved = True
    if gen.kind == "branding" and gen.portfolio_id:
        p = db.scalar(select(Portfolio).where(Portfolio.id == gen.portfolio_id, Portfolio.user_id == user.id))
        if p:
            p.headline = gen.generated_payload.get("headline", p.headline)
            p.short_bio = gen.generated_payload.get("shortBio", p.short_bio)
            p.long_bio = gen.generated_payload.get("longBio", p.long_bio)
            p.about_me = gen.generated_payload.get("longBio", p.about_me)
    db.commit()
    db.refresh(gen)
    return {"id": str(gen.id), "approved": gen.approved, "payload": gen.generated_payload}


def generate_project_story(db: Session, user: User, payload: ProjectStoryRequest) -> dict:
    llm_text, mode = _call_optional_llm(
        f"Structure this {payload.project_type} project '{payload.title}' into Problem, Solution, Architecture, Implementation, Challenges, and Future Improvements based strictly on these notes:\n{payload.notes}",
        "Do not invent unverified metrics or features.",
        system_override="You are a Technical Portfolio Storyteller. Never fabricate benchmarks or unbuilt features.",
    )
    story = {
        "title": payload.title,
        "projectType": payload.project_type,
        "problem": f"Addresses the core challenge described in {payload.title}.",
        "whyItMatters": "Improves clarity, reliability, or developer/user workflow.",
        "solution": payload.notes[:400],
        "architecture": "Modular frontend + typed API backend + relational persistence.",
        "narrative": llm_text or payload.notes,
    }
    gen = VisibilityAIGeneration(
        user_id=user.id,
        kind="project_story",
        execution_mode=mode,
        generated_payload=story,
        approved=False,
    )
    db.add(gen)
    db.commit()
    db.refresh(gen)
    return {"id": str(gen.id), "kind": gen.kind, "executionMode": gen.execution_mode, "payload": story}


def run_presence_advisor(db: Session, user: User) -> dict:
    p = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))
    recs: list[dict] = []
    if p is None:
        recs.append({
            "issue": "No portfolio created yet",
            "why": "A public portfolio gives recruiters and collaborators proof of your work.",
            "suggestion": "Create your portfolio in the 7-step Builder.",
            "priority": "high",
            "actionHref": "/visibility/builder",
        })
        return {"recommendations": recs, "score": 0}

    if len(p.projects) < 2:
        recs.append({
            "issue": f"Only {len(p.projects)} project(s) showcased",
            "why": "Two or more well-documented projects strongly validate hands-on skills.",
            "suggestion": "Add a project manually or import one from GitHub.",
            "priority": "high",
            "actionHref": "/visibility/projects",
        })
    if len(p.about_me.strip()) < 60:
        recs.append({
            "issue": "About section is brief",
            "why": "Recruiters look for a concise story connecting your skills to your target role.",
            "suggestion": "Use the AI Branding Studio to generate and approve a tailored bio.",
            "priority": "medium",
            "actionHref": "/visibility/branding",
        })
    if not any(l.platform == "github" for l in p.social_links):
        recs.append({
            "issue": "No GitHub profile link added",
            "why": "Technical reviewers frequently inspect code repositories.",
            "suggestion": "Add your public GitHub URL in Portfolio Builder.",
            "priority": "medium",
            "actionHref": "/visibility/builder",
        })
    if p.status != "published":
        recs.append({
            "issue": "Portfolio is still in Draft mode",
            "why": "Only published portfolios are accessible at /portfolio/{username}.",
            "suggestion": "Preview your theme and click Publish when ready.",
            "priority": "high",
            "actionHref": "/visibility/builder",
        })

    return {"recommendations": recs, "portfolioStatus": p.status}
