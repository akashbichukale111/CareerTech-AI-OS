import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.founder_growth.catalog import (
    INCUBATORS_CATALOG,
    LEADERSHIP_SCENARIOS,
    PITCH_DECK_SECTIONS,
    TRANSITION_BENCHMARKS,
)
from app.modules.founder_growth.models import GrowthGoal, GrowthProfile, LeadershipScenarioRun, StartupIdea
from app.modules.founder_growth.schemas import (
    GrowthGoalCreateRequest,
    GrowthOnboardRequest,
    LeadershipRunRequest,
    StartupIdeaCreateRequest,
    StartupIdeaUpdateRequest,
)
from app.services.audit_service import log_audit
from app.services.profile_service import build_profile_dto, get_or_create_profile


def _profile_dict(p: GrowthProfile) -> dict:
    return {
        "id": str(p.id),
        "userId": str(p.user_id),
        "userCategory": p.user_category,
        "currentRole": p.current_role,
        "currentIndustry": p.current_industry,
        "yearsExperience": p.years_experience,
        "targetRole": p.target_role,
        "preferredIndustry": p.preferred_industry,
        "skills": p.skills or [],
        "selectedGoals": p.selected_goals or [],
        "startupStage": p.startup_stage,
    }


def _idea_dict(i: StartupIdea) -> dict:
    return {
        "id": str(i.id),
        "title": i.title,
        "problemStatement": i.problem_statement,
        "targetCustomer": i.target_customer,
        "valueProposition": i.value_proposition,
        "stage": i.stage,
        "assumptions": i.assumptions or [],
        "personas": i.personas or [],
        "businessModel": i.business_model or {},
        "mvpPlan": i.mvp_plan or {},
        "pitchDeck": i.pitch_deck or {},
        "updatedAt": i.updated_at.isoformat(),
    }


def get_growth_profile(db: Session, user: User) -> GrowthProfile | None:
    return db.scalar(select(GrowthProfile).where(GrowthProfile.user_id == user.id))


def upsert_growth_profile(db: Session, user: User, payload: GrowthOnboardRequest) -> dict:
    prof = get_growth_profile(db, user)
    if prof is None:
        prof = GrowthProfile(user_id=user.id)
        db.add(prof)

    prof.user_category = payload.user_category
    prof.current_role = payload.current_role.strip()
    prof.current_industry = payload.current_industry.strip()
    prof.years_experience = payload.years_experience
    prof.target_role = payload.target_role.strip()
    prof.preferred_industry = payload.preferred_industry.strip()
    prof.skills = payload.skills
    prof.selected_goals = payload.selected_goals
    prof.startup_stage = payload.startup_stage

    cp = get_or_create_profile(db, user)
    if prof.target_role:
        cp.target_role = prof.target_role

    log_audit(db, user_id=user.id, action="founder_growth.profile_saved", resource_type="fg_profile")
    db.commit()
    db.refresh(prof)
    return _profile_dict(prof)


def get_dashboard(db: Session, user: User) -> dict:
    base = build_profile_dto(db, user)
    prof = get_growth_profile(db, user)
    if prof is None:
        return {
            "user": {"displayName": base.display_name, "email": user.email},
            "profile": None,
            "goals": [],
            "leadershipRuns": [],
            "ideas": [],
        }

    goals = db.scalars(select(GrowthGoal).where(GrowthGoal.profile_id == prof.id).order_by(desc(GrowthGoal.created_at))).all()
    runs = db.scalars(select(LeadershipScenarioRun).where(LeadershipScenarioRun.profile_id == prof.id).order_by(desc(LeadershipScenarioRun.created_at))).all()
    ideas = db.scalars(select(StartupIdea).where(StartupIdea.profile_id == prof.id).order_by(desc(StartupIdea.updated_at))).all()

    return {
        "user": {"displayName": base.display_name, "email": user.email},
        "profile": _profile_dict(prof),
        "goals": [
            {"id": str(g.id), "horizon": g.horizon, "category": g.category, "title": g.title, "targetDate": g.target_date, "evidence": g.evidence, "status": g.status}
            for g in goals
        ],
        "leadershipRuns": [
            {"id": str(r.id), "scenarioKey": r.scenario_key, "selectedOptionId": r.selected_option_id, "feedback": r.feedback, "createdAt": r.created_at.isoformat()}
            for r in runs
        ],
        "ideas": [_idea_dict(i) for i in ideas],
    }


def analyze_transition(db: Session, user: User, target_role: str) -> dict:
    prof = get_growth_profile(db, user)
    user_skills = [s.lower() for s in (prof.skills or [])] if prof else []
    required = TRANSITION_BENCHMARKS.get(target_role, TRANSITION_BENCHMARKS["Product Management"])
    transferable = [req for req in required if any(req.lower() in us or us in req.lower() for us in user_skills)]
    missing = [req for req in required if req not in transferable]

    return {
        "currentRole": prof.current_role if prof else "Not specified",
        "targetRole": target_role,
        "transferableSkills": transferable,
        "missingCapabilities": missing,
        "roadmap": [
            f"Leverage your transferable skills ({', '.join(transferable) or 'domain context'}) in role-aligned portfolio evidence.",
            f"Close top gaps: {', '.join(missing[:3]) or 'Executive storytelling'}.",
            "Align LinkedIn & Resume via Professional Positioning (M02) before outreach.",
        ],
        "assumptionsNote": "Transition alignment is an exploratory guide based on declared skills, not a guaranteed outcome.",
    }


def run_leadership_scenario(db: Session, user: User, payload: LeadershipRunRequest) -> dict:
    prof = get_growth_profile(db, user)
    if prof is None:
        raise AppError(404, "PROFILE_REQUIRED", "Complete Growth Onboarding first.")
    sc = next((s for s in LEADERSHIP_SCENARIOS if s["key"] == payload.scenario_key), None)
    if sc is None:
        raise AppError(404, "SCENARIO_NOT_FOUND", "Leadership scenario not found.")
    opt = next((o for o in sc["options"] if o["id"] == payload.selected_option_id), None)
    if opt is None:
        raise AppError(422, "INVALID_OPTION", "Option not found for scenario.")

    run = LeadershipScenarioRun(
        profile_id=prof.id,
        scenario_key=sc["key"],
        selected_option_id=opt["id"],
        reasoning=payload.reasoning,
        feedback=f"{opt['feedback']} Alternative: {opt['alternative']}",
    )
    db.add(run)
    db.commit()
    db.refresh(run)
    return {"id": str(run.id), "competency": sc["competency"], "feedback": run.feedback}


def create_growth_goal(db: Session, user: User, payload: GrowthGoalCreateRequest) -> dict:
    prof = get_growth_profile(db, user)
    if prof is None:
        raise AppError(404, "PROFILE_REQUIRED", "Complete Growth Onboarding first.")
    g = GrowthGoal(
        profile_id=prof.id,
        horizon=payload.horizon,
        category=payload.category,
        title=payload.title.strip(),
        target_date=payload.target_date,
        evidence=payload.evidence,
        status="in_progress",
    )
    db.add(g)
    db.commit()
    db.refresh(g)
    return {"id": str(g.id), "horizon": g.horizon, "title": g.title, "status": g.status}


def create_startup_idea(db: Session, user: User, payload: StartupIdeaCreateRequest) -> dict:
    prof = get_growth_profile(db, user)
    if prof is None:
        raise AppError(404, "PROFILE_REQUIRED", "Complete Growth Onboarding first.")
    idea = StartupIdea(
        profile_id=prof.id,
        title=payload.title.strip(),
        problem_statement=payload.problem_statement.strip(),
        target_customer=payload.target_customer.strip(),
        value_proposition=payload.value_proposition.strip(),
        stage=payload.stage,
        assumptions=payload.assumptions,
        pitch_deck={sec: "" for sec in PITCH_DECK_SECTIONS},
    )
    db.add(idea)
    log_audit(db, user_id=user.id, action="founder_growth.idea_created", resource_type="fg_idea")
    db.commit()
    db.refresh(idea)
    return _idea_dict(idea)


def update_startup_idea(db: Session, user: User, idea_id: str, payload: StartupIdeaUpdateRequest) -> dict:
    prof = get_growth_profile(db, user)
    if prof is None:
        raise AppError(404, "PROFILE_REQUIRED", "Complete Growth Onboarding first.")
    idea = db.get(StartupIdea, uuid.UUID(idea_id))
    if idea is None or idea.profile_id != prof.id:
        raise AppError(404, "IDEA_NOT_FOUND", "Startup idea not found.")

    if payload.personas is not None:
        idea.personas = payload.personas
    if payload.business_model is not None:
        idea.business_model = payload.business_model
    if payload.mvp_plan is not None:
        idea.mvp_plan = payload.mvp_plan
    if payload.pitch_deck is not None:
        idea.pitch_deck = payload.pitch_deck
    if payload.stage is not None:
        idea.stage = payload.stage

    db.commit()
    db.refresh(idea)
    return _idea_dict(idea)


def list_catalog() -> dict:
    return {
        "leadershipScenarios": LEADERSHIP_SCENARIOS,
        "transitionBenchmarks": list(TRANSITION_BENCHMARKS.keys()),
        "pitchDeckSections": PITCH_DECK_SECTIONS,
        "incubators": INCUBATORS_CATALOG,
    }
