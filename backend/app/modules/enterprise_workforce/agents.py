"""Enterprise Workforce AI Copilot with strict tenant/role isolation, responsible AI guardrails, and deterministic fallback."""

from sqlalchemy.orm import Session

from app.agents.workflow import _call_optional_llm
from app.db.models import User
from app.modules.enterprise_workforce.service import get_dashboard
from app.services.memory_service import format_memory_context


def ask_workforce_copilot(db: Session, user: User, org_id: str, message: str) -> dict:
    dash = get_dashboard(db, user, org_id)
    org = dash["organization"]
    m = dash["metrics"]
    role = dash["myRole"]

    memory_ctx = format_memory_context(db, user)
    system_prompt = (
        "You are the CareerTech AI OS Enterprise Workforce Copilot. "
        "You must ONLY use authorized organization and employee records provided in this prompt. "
        "Never rank employees for termination, never recommend layoffs, and never make autonomous hiring or promotion decisions. "
        "Distinguish verified skill evidence from self-declared skills, and keep human decision-makers responsible."
    )
    user_prompt = (
        f"Organization: {org['name']} ({org['industry']})\n"
        f"Caller Role: {role}\n"
        f"Authorized Metrics: Employees={m['totalEmployees']}, Departments={m['departmentsCount']}, "
        f"Verified Skills={m['verifiedSkillsCount']}, Self-Declared Skills={m['declaredSkillsCount']}, "
        f"IDPs={m['activeDevelopmentPlans']}, Open Internal Roles={m['openInternalOpportunities']}, "
        f"Reskilling Programs={m['reskillingPrograms']}\n"
        f"Memory Context:\n{memory_ctx}\n\n"
        f"Question: {message.strip()}"
    )

    llm_reply = _call_optional_llm(system_prompt, user_prompt)
    mode = "live_llm" if llm_reply else "deterministic_demo"
    if not llm_reply:
        if role == "employee":
            llm_reply = (
                f"### Employee Career & Mobility Guidance ({org['name']})\n\n"
                f"**Verified Context:** You have access to **{m['openInternalOpportunities']}** open internal opportunities "
                f"and **{m['reskillingPrograms']}** reskilling programs.\n\n"
                f"**Recommended Next Steps:**\n"
                f"- Request manager or assessment validation for your self-declared skills.\n"
                f"- Explore internal role match explanations in **Internal Career Mobility** and build an Individual Development Plan."
            )
        else:
            llm_reply = (
                f"### Enterprise Workforce Intelligence — {org['name']} ({role.replace('_', ' ').title()})\n\n"
                f"**Authorized Metrics:**\n"
                f"- **Employees in Scope:** {m['totalEmployees']} across {m['departmentsCount']} departments\n"
                f"- **Skill Evidence:** {m['verifiedSkillsCount']} verified skills vs. {m['declaredSkillsCount']} self-declared skills\n"
                f"- **Active IDPs:** {m['activeDevelopmentPlans']} | **Open Internal Roles:** {m['openInternalOpportunities']} | **Reskilling Programs:** {m['reskillingPrograms']}\n\n"
                f"**Responsible AI Note:** All mobility, reskilling, and talent decisions remain under human HR/manager review."
            )

    return {
        "reply": llm_reply,
        "mode": mode,
        "role": role,
        "evidenceUsed": [
            f"Organization: {org['name']}",
            f"Role Scope: {role}",
            f"Employees in Scope: {m['totalEmployees']}",
            f"Verified Skills: {m['verifiedSkillsCount']}",
        ],
    }
