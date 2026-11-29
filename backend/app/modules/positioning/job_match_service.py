import re
import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.positioning.models import JobDescription, JobMatch, Resume
from app.modules.positioning.schemas import CreateJobDescriptionRequest, JobDescriptionDTO, JobMatchDTO, RunJobMatchRequest
from app.services.audit_service import log_audit
from app.services.profile_service import build_profile_dto

TECH_TERMS = [
    "python", "sql", "postgresql", "fastapi", "django", "react", "typescript", "next.js",
    "docker", "kubernetes", "aws", "machine learning", "llm", "rag", "langgraph",
    "system design", "rest api", "testing", "pytest", "git", "ci/cd", "security",
]


def _extract_jd_requirements(raw_text: str) -> dict:
    low = raw_text.lower()
    req_skills = [t for t in TECH_TERMS if t in low]
    exp_match = re.search(r"(\d+)\+?\s+years?", low)
    return {
        "requiredSkills": req_skills,
        "yearsExperience": int(exp_match.group(1)) if exp_match else None,
    }


def _jd_to_dto(jd: JobDescription) -> JobDescriptionDTO:
    return JobDescriptionDTO(
        id=str(jd.id),
        title=jd.title,
        company=jd.company,
        raw_text=jd.raw_text,
        extracted_requirements=jd.extracted_requirements,
        created_at=jd.created_at.isoformat(),
    )


def create_job_description(db: Session, user: User, payload: CreateJobDescriptionRequest) -> JobDescriptionDTO:
    reqs = _extract_jd_requirements(payload.raw_text)
    jd = JobDescription(
        user_id=user.id,
        title=payload.title.strip(),
        company=payload.company.strip() if payload.company else None,
        raw_text=payload.raw_text.strip(),
        extracted_requirements=reqs,
    )
    db.add(jd)
    db.commit()
    db.refresh(jd)
    return _jd_to_dto(jd)


def list_job_descriptions(db: Session, user: User) -> list[JobDescriptionDTO]:
    rows = db.scalars(select(JobDescription).where(JobDescription.user_id == user.id).order_by(desc(JobDescription.created_at))).all()
    return [_jd_to_dto(j) for j in rows]


def run_job_match(db: Session, user: User, payload: RunJobMatchRequest) -> JobMatchDTO:
    try:
        jid = uuid.UUID(payload.job_description_id)
    except ValueError:
        raise AppError(404, "JD_NOT_FOUND", "Job description not found.")

    jd = db.scalar(select(JobDescription).where(JobDescription.id == jid, JobDescription.user_id == user.id))
    if jd is None:
        raise AppError(404, "JD_NOT_FOUND", "Job description not found.")

    profile = build_profile_dto(db, user)
    user_skill_text = " ".join(s.name.lower() + " " + s.id.lower() for s in profile.skills)

    resume = None
    if payload.resume_id:
        try:
            rid = uuid.UUID(payload.resume_id)
            resume = db.scalar(select(Resume).where(Resume.id == rid, Resume.user_id == user.id))
        except ValueError:
            pass
    if resume and resume.versions:
        user_skill_text += " " + str(resume.versions[0].content).lower()

    req_skills = jd.extracted_requirements.get("requiredSkills") or ["python", "sql", "api"]
    strengths = [s for s in req_skills if s in user_skill_text]
    missing = [s for s in req_skills if s not in user_skill_text]
    score = round((len(strengths) / max(1, len(req_skills))) * 100, 1)

    improvements = [f"Highlight concrete projects demonstrating {s}." for s in strengths[:3]]
    if missing:
        improvements.append(f"Build hands-on proof-of-work for missing competencies: {', '.join(missing[:4])}.")
    learning = [f"Complete a focused module + mini-project on {m}." for m in missing[:4]]
    topics = [f"Deep-dive architecture & scenario questions on {s}" for s in (strengths[:2] + missing[:2])]

    jm = JobMatch(
        user_id=user.id,
        job_description_id=jd.id,
        resume_id=resume.id if resume else None,
        match_score=score,
        strengths=strengths,
        missing_competencies=missing,
        resume_improvements=improvements,
        learning_actions=learning,
        interview_topics=topics,
    )
    db.add(jm)
    log_audit(db, user_id=user.id, action="positioning.job_matched", resource_type="job_match", resource_id=str(jm.id))
    db.commit()
    db.refresh(jm)

    return JobMatchDTO(
        id=str(jm.id),
        job_description_id=str(jd.id),
        job_title=jd.title,
        company=jd.company,
        resume_id=str(jm.resume_id) if jm.resume_id else None,
        match_score=jm.match_score,
        strengths=jm.strengths,
        missing_competencies=jm.missing_competencies,
        resume_improvements=jm.resume_improvements,
        learning_actions=jm.learning_actions,
        interview_topics=jm.interview_topics,
        created_at=jm.created_at.isoformat(),
    )


def list_job_matches(db: Session, user: User) -> list[JobMatchDTO]:
    rows = db.scalars(select(JobMatch).where(JobMatch.user_id == user.id).order_by(desc(JobMatch.created_at))).all()
    out: list[JobMatchDTO] = []
    for jm in rows:
        jd = db.scalar(select(JobDescription).where(JobDescription.id == jm.job_description_id))
        out.append(
            JobMatchDTO(
                id=str(jm.id),
                job_description_id=str(jm.job_description_id),
                job_title=jd.title if jd else "Job Description",
                company=jd.company if jd else None,
                resume_id=str(jm.resume_id) if jm.resume_id else None,
                match_score=jm.match_score,
                strengths=jm.strengths,
                missing_competencies=jm.missing_competencies,
                resume_improvements=jm.resume_improvements,
                learning_actions=jm.learning_actions,
                interview_topics=jm.interview_topics,
                created_at=jm.created_at.isoformat(),
            )
        )
    return out
