"""AI Graduate Career Copilot backed by Groq/Gemini + user memory + deterministic fallback."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.workflow import _call_optional_llm
from app.db.models import User
from app.modules.graduate_launch.service import compute_skill_gap, get_graduate_profile
from app.modules.positioning.models import InterviewSession, JobApplication, Resume
from app.services.memory_service import format_memory_context


def ask_graduate_copilot(db: Session, user: User, message: str) -> dict:
    grad = get_graduate_profile(db, user)
    role = grad.target_role if grad else "Software Developer"
    gap = compute_skill_gap(db, user, role)
    missing = [s["skill"] for s in gap["skills"] if s["gap"]]
    resumes = db.scalars(select(Resume).where(Resume.user_id == user.id)).all()
    interviews = db.scalars(select(InterviewSession).where(InterviewSession.user_id == user.id)).all()
    apps = db.scalars(select(JobApplication).where(JobApplication.user_id == user.id)).all()
    memory_ctx = format_memory_context(db, user)

    system_prompt = (
        "You are the CareerTech AI OS Graduate Career Launch Copilot. "
        "Help graduates bridge the campus-to-corporate gap using only verified profile/engine data. "
        "Never fabricate work experience, certifications, or job offers. Distinguish facts from suggestions."
    )
    user_prompt = (
        f"Target Role: {role}\n"
        f"Degree: {grad.degree if grad else 'Not set'} ({grad.academic_status if grad else 'Graduate'})\n"
        f"Technical Skills: {', '.join(grad.technical_skills) if grad else 'None'}\n"
        f"Missing Skills for {role}: {', '.join(missing) or 'None identified'}\n"
        f"Resumes: {len(resumes)} | Mock Interviews: {len(interviews)} | Tracked Applications: {len(apps)}\n"
        f"Memory Context:\n{memory_ctx}\n\n"
        f"Question: {message.strip()}"
    )

    llm_reply = _call_optional_llm(system_prompt, user_prompt)
    mode = "live_llm" if llm_reply else "deterministic_demo"
    if not llm_reply:
        llm_reply = (
            f"### Graduate Career Launch Guidance — {role}\n\n"
            f"**Verified Context:** Resumes: **{len(resumes)}**, Mock Interviews: **{len(interviews)}**, Tracked Applications: **{len(apps)}**.\n\n"
            f"**Priority Skill Gaps:** {', '.join(missing) if missing else 'Core skills covered — focus on project depth and interview practice.'}\n\n"
            f"**Recommended Next Steps:**\n"
            f"- Update your Resume & run ATS keyword check in **Professional Positioning (M02)**.\n"
            f"- Practice aptitude & technical questions in the **Interview & Aptitude Lab**.\n"
            f"- Showcase verified projects in **Digital Visibility (M03)**."
        )

    return {
        "reply": llm_reply,
        "mode": mode,
        "evidenceUsed": [
            f"Target role: {role}",
            f"Missing skills: {len(missing)}",
            f"Resumes: {len(resumes)}, Interviews: {len(interviews)}, Applications: {len(apps)}",
        ],
    }
