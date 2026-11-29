"""AI Incubator Copilot enforcing tenant isolation, role permissions, evidence integrity, and deterministic fallback."""

from sqlalchemy.orm import Session

from app.agents.workflow import _call_optional_llm
from app.db.models import User
from app.modules.incubators.service import get_dashboard
from app.services.memory_service import format_memory_context


def ask_incubator_copilot(db: Session, user: User, incubator_id: str, message: str) -> dict:
    dash = get_dashboard(db, user, incubator_id)
    inc = dash["incubator"]
    m = dash["metrics"]
    role = dash["myRole"]

    memory_ctx = format_memory_context(db, user)
    system_prompt = (
        "You are the CareerTech AI OS Incubator Intelligence Copilot. "
        "Use ONLY verified incubator, cohort, startup, and mentorship data provided in the prompt. "
        "Never fabricate customer demand, market validation, revenue, valuations, or investor commitments. "
        "Keep human selection committee and mentor decisions authoritative."
    )
    user_prompt = (
        f"Incubator: {inc['name']} ({inc['orgType']})\n"
        f"Caller Role: {role}\n"
        f"Metrics: Applications={m['totalApplications']}, Accepted={m['acceptedStartups']}, "
        f"Active Startups={m['activeStartups']}, Programs={m['activePrograms']}, Cohorts={m['activeCohorts']}, "
        f"Mentors={m['mentorNetwork']}, Sessions={m['mentorshipSessions']}, "
        f"Avg MVP Completion={m['mvpCompletionAvg']}%, Avg Funding Readiness={m['fundingReadinessAvg']}%\n"
        f"Memory Context:\n{memory_ctx}\n\n"
        f"Question: {message.strip()}"
    )

    llm_reply = _call_optional_llm(system_prompt, user_prompt)
    mode = "live_llm" if llm_reply else "deterministic_demo"
    if not llm_reply:
        llm_reply = (
            f"### Incubator Intelligence Summary — {inc['name']} ({role.replace('_', ' ').title()})\n\n"
            f"**Verified Portfolio Metrics:**\n"
            f"- **Applications / Accepted:** {m['totalApplications']} / {m['acceptedStartups']}\n"
            f"- **Active Startups / Cohorts:** {m['activeStartups']} startups across {m['activeCohorts']} cohorts\n"
            f"- **Mentor Network / Sessions:** {m['mentorNetwork']} mentors, {m['mentorshipSessions']} sessions\n"
            f"- **Avg MVP Build Progress:** {m['mvpCompletionAvg']}% | **Funding Readiness:** {m['fundingReadinessAvg']}%\n\n"
            f"**Note:** MVP build progress does not imply market validation, and funding readiness is distinct from capital raised."
        )

    return {
        "reply": llm_reply,
        "mode": mode,
        "role": role,
        "evidenceUsed": [
            f"Incubator: {inc['name']}",
            f"Role Scope: {role}",
            f"Active Startups: {m['activeStartups']}",
            f"Mentorship Sessions: {m['mentorshipSessions']}",
        ],
    }
