import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.graduate_launch.catalog import LAUNCH_STAGES, PRACTICE_QUESTIONS, ROLE_CATALOG
from app.modules.graduate_launch.models import (
    AptitudePracticeSession,
    EmployabilityAssessment,
    GraduateProfile,
    GraduateRoadmap,
)
from app.modules.graduate_launch.schemas import (
    EmployabilityAssessRequest,
    GraduateOnboardRequest,
    PracticeSubmitRequest,
    RoadmapCreateRequest,
    RoadmapMilestoneToggleRequest,
)
from app.modules.positioning.models import ATSReport, InterviewSession, JobApplication, Resume
from app.modules.visibility.models import Portfolio
from app.services.audit_service import log_audit
from app.services.profile_service import build_profile_dto, get_or_create_profile


def _grad_to_dict(g: GraduateProfile) -> dict:
    return {
        "id": str(g.id),
        "userId": str(g.user_id),
        "qualificationLevel": g.qualification_level,
        "degree": g.degree,
        "specialization": g.specialization,
        "institution": g.institution,
        "graduationYear": g.graduation_year,
        "academicStatus": g.academic_status,
        "targetRole": g.target_role,
        "preferredLocations": g.preferred_locations or [],
        "workMode": g.work_mode,
        "technicalSkills": g.technical_skills or [],
        "softSkills": g.soft_skills or [],
        "languages": g.languages or [],
        "academicProjects": g.academic_projects or [],
        "internships": g.internships or [],
        "certifications": g.certifications or [],
        "launchStage": g.launch_stage,
        "updatedAt": g.updated_at.isoformat(),
    }


def get_graduate_profile(db: Session, user: User) -> GraduateProfile | None:
    return db.scalar(select(GraduateProfile).where(GraduateProfile.user_id == user.id))


def upsert_graduate_profile(db: Session, user: User, payload: GraduateOnboardRequest) -> dict:
    grad = get_graduate_profile(db, user)
    if grad is None:
        grad = GraduateProfile(user_id=user.id)
        db.add(grad)

    grad.qualification_level = payload.qualification_level
    grad.degree = payload.degree.strip()
    grad.specialization = payload.specialization.strip()
    grad.institution = payload.institution.strip()
    grad.graduation_year = payload.graduation_year
    grad.academic_status = payload.academic_status.strip()
    grad.target_role = payload.target_role.strip()
    grad.preferred_locations = payload.preferred_locations
    grad.work_mode = payload.work_mode
    grad.technical_skills = payload.technical_skills
    grad.soft_skills = payload.soft_skills
    grad.languages = payload.languages
    grad.academic_projects = payload.academic_projects
    grad.internships = payload.internships
    grad.certifications = payload.certifications
    grad.launch_stage = payload.launch_stage

    # Sync shared CareerProfile target_role/institution/graduation_year
    cp = get_or_create_profile(db, user)
    cp.target_role = grad.target_role
    if grad.institution:
        cp.institution = grad.institution
    cp.graduation_year = grad.graduation_year

    log_audit(db, user_id=user.id, action="graduate_launch.profile_saved", resource_type="gl_profile")
    db.commit()
    db.refresh(grad)
    return _grad_to_dict(grad)


def get_dashboard(db: Session, user: User) -> dict:
    base = build_profile_dto(db, user)
    grad = get_graduate_profile(db, user)

    resumes = db.scalars(select(Resume).where(Resume.user_id == user.id)).all()
    ats_reports = db.scalars(select(ATSReport).where(ATSReport.user_id == user.id)).all()
    interviews = db.scalars(select(InterviewSession).where(InterviewSession.user_id == user.id)).all()
    applications = db.scalars(select(JobApplication).where(JobApplication.user_id == user.id)).all()
    portfolio = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))

    assessments = []
    roadmaps = []
    practice = []
    if grad:
        assessments = db.scalars(
            select(EmployabilityAssessment).where(EmployabilityAssessment.graduate_id == grad.id).order_by(desc(EmployabilityAssessment.created_at))
        ).all()
        roadmaps = db.scalars(
            select(GraduateRoadmap).where(GraduateRoadmap.graduate_id == grad.id).order_by(desc(GraduateRoadmap.created_at))
        ).all()
        practice = db.scalars(
            select(AptitudePracticeSession).where(AptitudePracticeSession.graduate_id == grad.id).order_by(desc(AptitudePracticeSession.created_at))
        ).all()

    return {
        "user": {"displayName": base.display_name, "email": user.email, "targetRole": base.target_role},
        "graduate": _grad_to_dict(grad) if grad else None,
        "enginesSummary": {
            "resumesCount": len(resumes),
            "atsReportsCount": len(ats_reports),
            "interviewsCount": len(interviews),
            "applicationsCount": len(applications),
            "portfolioStatus": portfolio.status if portfolio else "not_created",
            "portfolioProjectsCount": len(portfolio.projects) if portfolio else 0,
        },
        "latestAssessment": {
            "id": str(assessments[0].id),
            "targetRole": assessments[0].target_role,
            "overallScore": assessments[0].overall_score,
            "dimensions": assessments[0].dimensions,
            "evidence": assessments[0].evidence,
            "nextActions": assessments[0].next_actions,
            "createdAt": assessments[0].created_at.isoformat(),
        } if assessments else None,
        "latestRoadmap": {
            "id": str(roadmaps[0].id),
            "targetRole": roadmaps[0].target_role,
            "trackLevel": roadmaps[0].track_level,
            "milestones": roadmaps[0].milestones,
        } if roadmaps else None,
        "practiceHistory": [
            {
                "id": str(p.id),
                "category": p.category,
                "topic": p.topic,
                "totalQuestions": p.total_questions,
                "correctCount": p.correct_count,
                "createdAt": p.created_at.isoformat(),
            }
            for p in practice[:10]
        ],
        "launchStages": LAUNCH_STAGES,
    }


def run_employability_assessment(db: Session, user: User, payload: EmployabilityAssessRequest) -> dict:
    grad = get_graduate_profile(db, user)
    if grad is None:
        raise AppError(404, "GRADUATE_PROFILE_REQUIRED", "Complete Graduate Onboarding first.")

    resumes = db.scalars(select(Resume).where(Resume.user_id == user.id)).all()
    ats_reports = db.scalars(select(ATSReport).where(ATSReport.user_id == user.id)).all()
    interviews = db.scalars(select(InterviewSession).where(InterviewSession.user_id == user.id)).all()
    portfolio = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))

    # Transparent heuristic dimensions (0..100 each)
    tech_self = min(5, max(1, payload.self_ratings.get("technical", 3))) * 14 + (30 if len(grad.technical_skills or []) >= 4 else len(grad.technical_skills or []) * 7)
    comm_self = min(5, max(1, payload.self_ratings.get("communication", 3))) * 16 + (20 if len(grad.soft_skills or []) >= 2 else 10)
    proj_score = min(100, 20 + len(grad.academic_projects or []) * 25 + len(grad.internships or []) * 25 + (20 if portfolio and len(portfolio.projects) >= 1 else 0))
    resume_score = 80 if ats_reports else (55 if resumes else 20)
    interview_score = min(100, 25 + len(interviews) * 25)
    clarity_score = 85 if grad.target_role else 40

    dimensions = {
        "technicalSkills": min(100, tech_score := tech_self),
        "communication": min(100, comm_self),
        "projectExperience": proj_score,
        "resumeQuality": resume_score,
        "interviewReadiness": interview_score,
        "careerClarity": clarity_score,
    }
    overall = round(sum(dimensions.values()) / len(dimensions))

    evidence = [
        f"Declared technical skills: {len(grad.technical_skills or [])}",
        f"Academic projects: {len(grad.academic_projects or [])}, Internships: {len(grad.internships or [])}",
        f"Resumes in Positioning Engine: {len(resumes)}, ATS reports: {len(ats_reports)}",
        f"Mock interviews completed: {len(interviews)}",
        f"Portfolio projects in Digital Visibility: {len(portfolio.projects) if portfolio else 0}",
    ]
    next_actions = []
    if not resumes:
        next_actions.append("Create or upload a resume in Professional Positioning (M02).")
    if not interviews:
        next_actions.append("Complete at least one mock interview in Interview Coach (M02).")
    if not portfolio or len(portfolio.projects) == 0:
        next_actions.append("Showcase at least 1 verified project in Digital Visibility (M03).")
    if len(grad.technical_skills or []) < 4:
        next_actions.append(f"Build missing role skills for {payload.target_role} using your Skill Roadmap.")
    if not next_actions:
        next_actions.append("Keep practicing aptitude & applying to matched roles in Application Tracker.")

    rec = EmployabilityAssessment(
        graduate_id=grad.id,
        target_role=payload.target_role,
        overall_score=overall,
        dimensions=dimensions,
        evidence=evidence,
        next_actions=next_actions,
    )
    db.add(rec)
    log_audit(db, user_id=user.id, action="graduate_launch.employability_assessed", resource_type="gl_assessment")
    db.commit()
    db.refresh(rec)
    return {
        "id": str(rec.id),
        "targetRole": rec.target_role,
        "overallScore": rec.overall_score,
        "dimensions": rec.dimensions,
        "evidence": rec.evidence,
        "nextActions": rec.next_actions,
        "disclaimer": "Readiness scores are transparent internal guidance indicators, not employer hiring probabilities.",
    }


def compute_skill_gap(db: Session, user: User, target_role: str | None = None) -> dict:
    grad = get_graduate_profile(db, user)
    role_name = target_role or (grad.target_role if grad else "Software Developer")
    role_def = next((r for r in ROLE_CATALOG if r["role"].lower() == role_name.lower()), ROLE_CATALOG[0])

    declared = {s.lower(): s for s in (grad.technical_skills or [])} if grad else {}
    portfolio = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))
    project_techs = set()
    if portfolio:
        for pr in portfolio.projects:
            for t in pr.technologies or []:
                project_techs.add(t.lower())

    items = []
    for req in role_def["requiredSkills"]:
        low = req.lower()
        has_declared = any(low in d or d in low for d in declared)
        has_project = any(low in pt or pt in low for pt in project_techs)
        evidence_type = "project_evidenced" if has_project else ("self_declared" if has_declared else "missing")
        items.append({
            "skill": req,
            "evidenceType": evidence_type,
            "gap": evidence_type == "missing",
            "priority": "high" if evidence_type == "missing" else ("medium" if evidence_type == "self_declared" else "verified"),
            "recommendedProject": role_def["projects"][0],
        })

    return {
        "targetRole": role_def["role"],
        "track": role_def["track"],
        "skills": items,
        "resources": role_def["resources"],
    }


def create_roadmap(db: Session, user: User, payload: RoadmapCreateRequest) -> dict:
    grad = get_graduate_profile(db, user)
    if grad is None:
        raise AppError(404, "GRADUATE_PROFILE_REQUIRED", "Complete Graduate Onboarding first.")

    gap = compute_skill_gap(db, user, payload.target_role)
    missing = [s["skill"] for s in gap["skills"] if s["gap"]]
    milestones = [
        {"id": "m1", "week": "Week 1–2", "title": f"Close core skill gaps: {', '.join(missing[:2]) or 'Core foundations'}", "completed": False},
        {"id": "m2", "week": "Week 3–4", "title": f"Build portfolio proof: {gap['skills'][0]['recommendedProject'] if gap['skills'] else 'Capstone project'}", "completed": False},
        {"id": "m3", "week": "Week 5", "title": "Optimize Resume, ATS Keywords & LinkedIn in Positioning (M02)", "completed": False},
        {"id": "m4", "week": "Week 6", "title": "Complete Aptitude Practice + 2 Mock Interviews & Track Applications", "completed": False},
    ]
    rm = GraduateRoadmap(graduate_id=grad.id, target_role=payload.target_role, track_level=payload.track_level, milestones=milestones)
    db.add(rm)
    db.commit()
    db.refresh(rm)
    return {"id": str(rm.id), "targetRole": rm.target_role, "trackLevel": rm.track_level, "milestones": rm.milestones}


def toggle_roadmap_milestone(db: Session, user: User, roadmap_id: str, payload: RoadmapMilestoneToggleRequest) -> dict:
    grad = get_graduate_profile(db, user)
    if grad is None:
        raise AppError(404, "GRADUATE_PROFILE_REQUIRED", "Complete Graduate Onboarding first.")
    rm = db.get(GraduateRoadmap, uuid.UUID(roadmap_id))
    if rm is None or rm.graduate_id != grad.id:
        raise AppError(404, "ROADMAP_NOT_FOUND", "Roadmap not found.")
    updated = []
    for m in rm.milestones or []:
        if m["id"] == payload.milestone_id:
            m = {**m, "completed": payload.completed}
        updated.append(m)
    rm.milestones = updated
    db.commit()
    db.refresh(rm)
    return {"id": str(rm.id), "milestones": rm.milestones}


def submit_practice(db: Session, user: User, payload: PracticeSubmitRequest) -> dict:
    grad = get_graduate_profile(db, user)
    if grad is None:
        raise AppError(404, "GRADUATE_PROFILE_REQUIRED", "Complete Graduate Onboarding first.")
    qs = [q for q in PRACTICE_QUESTIONS if q["category"] == payload.category]
    correct = 0
    details = []
    for q in qs:
        ans = payload.answers.get(q["id"])
        is_ok = ans == q["correctId"]
        if is_ok:
            correct += 1
        details.append({"id": q["id"], "topic": q["topic"], "selected": ans, "correctId": q["correctId"], "isCorrect": is_ok, "explanation": q["explanation"]})

    sess = AptitudePracticeSession(
        graduate_id=grad.id,
        category=payload.category,
        topic=payload.category.title(),
        total_questions=len(qs),
        correct_count=correct,
        details=details,
    )
    db.add(sess)
    db.commit()
    db.refresh(sess)
    return {"id": str(sess.id), "category": sess.category, "totalQuestions": sess.total_questions, "correctCount": sess.correct_count, "details": details}
