from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.db.models import User
from app.modules.positioning.models import (
    ATSReport,
    CoverLetter,
    InterviewSession,
    JobApplication,
    JobMatch,
    LinkedInDraft,
    ReadinessReport,
    Resume,
)
from app.services.profile_service import build_profile_dto


def compute_readiness_and_dashboard(db: Session, user: User) -> dict:
    profile = build_profile_dto(db, user)
    resumes = db.scalars(select(Resume).where(Resume.user_id == user.id).order_by(desc(Resume.updated_at))).all()
    ats_reports = db.scalars(select(ATSReport).where(ATSReport.user_id == user.id).order_by(desc(ATSReport.created_at))).all()
    job_matches = db.scalars(select(JobMatch).where(JobMatch.user_id == user.id).order_by(desc(JobMatch.created_at))).all()
    linkedin_drafts = db.scalars(select(LinkedInDraft).where(LinkedInDraft.user_id == user.id).order_by(desc(LinkedInDraft.updated_at))).all()
    interviews = db.scalars(select(InterviewSession).where(InterviewSession.user_id == user.id).order_by(desc(InterviewSession.created_at))).all()
    cover_letters = db.scalars(select(CoverLetter).where(CoverLetter.user_id == user.id)).all()
    applications = db.scalars(select(JobApplication).where(JobApplication.user_id == user.id).order_by(desc(JobApplication.updated_at))).all()

    resume_pts = 100.0 if resumes else 0.0
    ats_pts = float(ats_reports[0].overall_score) if ats_reports else 0.0
    skill_pts = min(100.0, len(profile.skills) * 18.0)
    completed_interviews = [i for i in interviews if i.status == "completed" and i.overall_score is not None]
    interview_pts = float(completed_interviews[0].overall_score) if completed_interviews else (40.0 if interviews else 0.0)
    linkedin_pts = 100.0 if any(d.approved for d in linkedin_drafts) else (60.0 if linkedin_drafts else 0.0)

    overall = round((0.20 * resume_pts + 0.25 * ats_pts + 0.20 * skill_pts + 0.20 * interview_pts + 0.15 * linkedin_pts), 1)
    next_actions: list[str] = []
    if not resumes:
        next_actions.append("Create your first tailored resume in AI Resume Builder.")
    if not ats_reports:
        next_actions.append("Run an ATS Analysis to check structure and keyword coverage.")
    if not job_matches:
        next_actions.append("Paste a target Job Description in Job Matching.")
    if not linkedin_drafts:
        next_actions.append("Generate and approve your LinkedIn Profile Optimizer draft.")
    if not completed_interviews:
        next_actions.append("Complete a mock interview session in AI Interview Coach.")

    summary = (
        f"Explainable Positioning Readiness for {profile.display_name}: "
        f"{len(resumes)} resume(s), {len(ats_reports)} ATS check(s), {len(completed_interviews)} completed interview(s). "
        f"This summarizes preparation completeness and is not an objective hiring probability."
    )

    rep = ReadinessReport(
        user_id=user.id,
        overall_readiness=overall,
        components={
            "resume": resume_pts,
            "ats": ats_pts,
            "skills": skill_pts,
            "interview": interview_pts,
            "linkedin": linkedin_pts,
        },
        summary=summary,
        next_actions=next_actions,
    )
    db.add(rep)
    db.commit()

    return {
        "user": {
            "displayName": profile.display_name,
            "verifiedEmail": profile.verified_email,
            "targetRole": profile.target_role,
            "skillsCount": len(profile.skills),
            "skills": [s.model_dump(by_alias=True) for s in profile.skills],
        },
        "stats": {
            "resumesCount": len(resumes),
            "atsReportsCount": len(ats_reports),
            "latestAtsScore": ats_reports[0].overall_score if ats_reports else None,
            "jobMatchesCount": len(job_matches),
            "linkedinDraftsCount": len(linkedin_drafts),
            "linkedinApproved": any(d.approved for d in linkedin_drafts),
            "interviewsCount": len(interviews),
            "completedInterviewsCount": len(completed_interviews),
            "coverLettersCount": len(cover_letters),
            "applicationsCount": len(applications),
        },
        "readiness": {
            "overall": overall,
            "components": rep.components,
            "summary": summary,
            "nextActions": next_actions,
        },
        "recentApplications": [
            {"id": str(a.id), "companyName": a.company_name, "jobRole": a.job_role, "stage": a.stage}
            for a in applications[:5]
        ],
    }
