"""AI Professional & Founder Growth Copilot backed by Groq/Gemini + user memory + deterministic fallback."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.workflow import _call_optional_llm
from app.db.models import User
from app.modules.founder_growth.models import StartupIdea
from app.modules.founder_growth.service import get_growth_profile
from app.services.memory_service import format_memory_context


def ask_growth_copilot(db: Session, user: User, message: str) -> dict:
    prof = get_growth_profile(db, user)
    ideas = []
    if prof:
        ideas = [i.title for i in db.scalars(select(StartupIdea).where(StartupIdea.profile_id == prof.id)).all()]

    memory_ctx = format_memory_context(db, user)
    system_prompt = (
        "You are the CareerTech AI OS Professional & Founder Growth Copilot. "
        "Advise professionals, CXOs, and founders using only verified profile and venture data. "
        "Never invent startup traction, revenue, valuation, or executive achievements. "
        "Clearly separate verified facts from founder/career assumptions and recommendations."
    )
    user_prompt = (
        f"Category: {prof.user_category if prof else 'Professional'}\n"
        f"Current Role: {prof.current_role if prof else 'Not set'} | Target: {prof.target_role if prof else 'Not set'}\n"
        f"Goals: {', '.join(prof.selected_goals) if prof else 'Not set'}\n"
        f"Startup Ideas: {', '.join(ideas) or 'None yet'}\n"
        f"Memory Context:\n{memory_ctx}\n\n"
        f"Question: {message.strip()}"
    )

    llm_reply = _call_optional_llm(system_prompt, user_prompt)
    mode = "live_llm" if llm_reply else "deterministic_demo"
    if not llm_reply:
        llm_reply = (
            f"### Strategic Guidance ({prof.user_category if prof else 'Professional & Founder'})\n\n"
            f"**Verified Context:** Current Role: **{prof.current_role if prof else 'Not set'}** | Target: **{prof.target_role if prof else 'Not set'}** | Ideas: **{len(ideas)}**.\n\n"
            f"**Recommended Next Steps:**\n"
            f"- For career transition or leadership: run a **Career Transition Analysis** and practice scenarios in the **Leadership Simulation Lab**.\n"
            f"- For venture building: document your problem assumptions, customer personas, Business Model Canvas, and MVP experiments in the **Venture Lab** before pitching."
        )

    return {
        "reply": llm_reply,
        "mode": mode,
        "evidenceUsed": [
            f"Category: {prof.user_category if prof else 'Professional'}",
            f"Goals: {', '.join(prof.selected_goals) if prof else 'None'}",
            f"Startup Ideas: {len(ideas)}",
        ],
    }
