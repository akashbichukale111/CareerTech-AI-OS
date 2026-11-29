"""Institutional AI Copilot enforcing tenant isolation, role permissions, and deterministic fallback."""

from sqlalchemy.orm import Session

from app.agents.workflow import _call_optional_llm
from app.db.models import User
from app.modules.institutions.service import get_dashboard
from app.services.memory_service import format_memory_context


def ask_institution_copilot(db: Session, user: User, institution_id: str, message: str) -> dict:
    dash = get_dashboard(db, user, institution_id)
    inst = dash["institution"]
    metrics = dash["metrics"]
    role = dash["myRole"]

    memory_ctx = format_memory_context(db, user)
    system_prompt = (
        "You are the CareerTech AI OS Institutional Intelligence Copilot. "
        "You must ONLY use the authorized institutional metrics and role-scoped records provided in the prompt. "
        "Never fabricate student outcomes, placement numbers, or cross-institution data. "
        "Clearly distinguish verified database facts from recommendations, and explain metric definitions."
    )
    user_prompt = (
        f"Institution: {inst['name']} ({inst['institutionType']})\n"
        f"Caller Role: {role}\n"
        f"Authorized Metrics: Enrolled={metrics['enrolledStudents']}, Active={metrics['activeStudents']}, "
        f"Departments={metrics['departmentCount']}, Courses={metrics['courseCount']}, "
        f"Assessment Campaigns={metrics['assessmentCampaigns']}, Assessment Completers={metrics['assessmentCompleters']}, "
        f"Campus Programs={metrics['campusPrograms']}, Job-Ready={metrics['jobReadyStudents']}, "
        f"Verified Placed={metrics['verifiedPlacedStudents']}\n"
        f"Memory Context:\n{memory_ctx}\n\n"
        f"Question: {message.strip()}"
    )

    llm_reply = _call_optional_llm(system_prompt, user_prompt)
    mode = "live_llm" if llm_reply else "deterministic_demo"
    if not llm_reply:
        if role == "student":
            llm_reply = (
                f"### Student Career Guidance ({inst['name']})\n\n"
                f"**Verified Status:** You are enrolled at **{inst['name']}**. "
                f"Check your assigned **Assessment Campaigns** and **Campus Programs** to build readiness.\n\n"
                f"**Recommended Next Steps:**\n"
                f"- Complete your Career Clarity assessment and sync your resume in the **Professional Positioning Engine**.\n"
                f"- Publish verified projects in the **Digital Visibility Engine** portfolio."
            )
        else:
            llm_reply = (
                f"### Institutional Intelligence Summary — {inst['name']} ({role.replace('_', ' ').title()})\n\n"
                f"**Verified Database Metrics:**\n"
                f"- **Enrolled / Active Students:** {metrics['enrolledStudents']} / {metrics['activeStudents']}\n"
                f"- **Departments & Courses:** {metrics['departmentCount']} departments, {metrics['courseCount']} courses\n"
                f"- **Assessment Completers:** {metrics['assessmentCompleters']} across {metrics['assessmentCampaigns']} campaigns\n"
                f"- **Job-Ready (Readiness >= 70 & Resume Complete):** {metrics['jobReadyStudents']} | **Verified Placed:** {metrics['verifiedPlacedStudents']}\n\n"
                f"**Recommended Actions:**\n"
                f"- Launch targeted **Employability & Interview Preparation** programs for departments with lower readiness.\n"
                f"- Note: Readiness indicators measure preparation progress, not hiring probabilities."
            )

    return {
        "reply": llm_reply,
        "mode": mode,
        "role": role,
        "evidenceUsed": [
            f"Institution: {inst['name']}",
            f"Role Scope: {role}",
            f"Enrolled Students: {metrics['enrolledStudents']}",
            f"Assessment Completers: {metrics['assessmentCompleters']}",
        ],
    }
