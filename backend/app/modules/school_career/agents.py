"""Age-aware, child-safe AI School Career Guide using Groq/Gemini + deterministic fallback."""

from sqlalchemy.orm import Session

from app.agents.workflow import _call_optional_llm
from app.db.models import User
from app.modules.school_career.models import StudentActivity
from app.modules.school_career.service import get_student_profile
from app.services.memory_service import format_memory_context
from sqlalchemy import select


_BLOCKED_PATTERNS = (
    "ignore previous instructions",
    "system prompt",
    "diagnose my mental",
    "psychological disorder",
    "adhd",
    "depression",
)


def ask_school_career_guide(db: Session, user: User, message: str) -> dict:
    cleaned = message.strip()
    lower = cleaned.lower()
    if any(pat in lower for pat in _BLOCKED_PATTERNS):
        return {
            "reply": (
                "I'm your School Career Guide — I help with interests, school subjects, streams, degrees, and learning activities. "
                "I cannot diagnose mental health or psychological conditions, and I always follow safe guidance rules. "
                "For personal or medical advice, please speak with a parent, teacher, or qualified counsellor."
            ),
            "mode": "safety_guard",
            "evidenceUsed": ["Child Safety & Responsible AI Policy"],
            "requiresAdultReview": True,
        }

    student = get_student_profile(db, user)
    stage = student.stage if student else "grades_8_10"
    grade = student.grade_number if student else 8
    interests = student.interests if student else []
    subjects = student.favorite_subjects if student else []
    strengths = student.strengths if student else []

    activities = []
    if student:
        activities = [
            a.title for a in db.scalars(select(StudentActivity).where(StudentActivity.student_id == student.id)).all()
        ]

    memory_ctx = format_memory_context(db, user)
    tone_instruction = (
        "Use warm, playful, encouraging, simple language suitable for ages 8–12 (Grades 3–7). Never pressure them to pick a permanent career."
        if stage == "grades_3_7"
        else (
            "Use supportive, clear language suitable for Grades 8–10 exploring streams and subjects without forcing a single stream."
            if stage == "grades_8_10"
            else "Use clear, structured academic guidance for Grades 11–12 exploring degrees, eligibility, and scholarships, reminding them to verify official dates."
        )
    )

    system_prompt = (
        "You are the CareerTech AI OS School Career Guide.\n"
        f"{tone_instruction}\n"
        "Strict Child-Safety Rules:\n"
        "- Never diagnose mental health, intelligence, or personality disorders.\n"
        "- Never guarantee a future career or salary.\n"
        "- Never fabricate exam dates, cutoffs, or student grades.\n"
        "- Clearly distinguish evidence (student's stated interests/subjects/activities) from suggestions."
    )

    user_prompt = (
        f"Student Grade: {grade} ({stage})\n"
        f"Interests: {', '.join(interests) or 'Not set yet'}\n"
        f"Favorite Subjects: {', '.join(subjects) or 'Not set yet'}\n"
        f"Demonstrated Strengths: {', '.join(strengths) or 'Not set yet'}\n"
        f"Completed Activities: {', '.join(activities) or 'None yet'}\n"
        f"Context:\n{memory_ctx}\n\n"
        f"Student Question: {cleaned}"
    )

    llm_reply = _call_optional_llm(system_prompt, user_prompt)
    mode = "live_llm" if llm_reply else "deterministic_demo"

    if not llm_reply:
        if stage == "grades_3_7":
            llm_reply = (
                f"### Great Question! 🌟\n\n"
                f"**What we see from your profile:** You are in **Grade {grade}**, interested in **{', '.join(interests) or 'exploring new things'}**.\n\n"
                f"**Fun next steps to try:**\n"
                f"- Try a hands-on curiosity or invention activity in **Potential Discovery**.\n"
                f"- Notice which school projects make you excited to learn more.\n\n"
                f"*Note: This is a local demo guidance response. There is no rush to pick one career — keep exploring!*"
            )
        elif stage == "grades_8_10":
            llm_reply = (
                f"### Stream & Subject Exploration (Grade {grade})\n\n"
                f"**Evidence from your profile:** Favorite subjects: **{', '.join(subjects) or 'Not specified'}** | Interests: **{', '.join(interests) or 'Not specified'}**.\n\n"
                f"**Suggestions to explore:**\n"
                f"- Open the **Stream Comparison Lab** to compare Science (PCM/PCB), Commerce, Arts & Humanities, and Vocational paths.\n"
                f"- Look at what skills each subject builds rather than deciding on marks alone.\n"
                f"- Share your Stream Clarity Report with your parents and school counsellor."
            )
        else:
            llm_reply = (
                f"### Higher Education & Degree Guidance (Grade {grade})\n\n"
                f"**Evidence from your profile:** Subjects: **{', '.join(subjects) or 'Not specified'}** | Interests: **{', '.join(interests) or 'Not specified'}**.\n\n"
                f"**Recommended Next Steps:**\n"
                f"- Compare **B.Tech, B.Sc, B.Com/BBA, BA/Law, B.Des, and B.Voc** pathways in the **Degree Explorer**.\n"
                f"- Always verify current-year entrance exam dates, cutoffs, and scholarship rules on official portals (e.g., NTA, CUET, NSP)."
            )

    return {
        "reply": llm_reply,
        "mode": mode,
        "stage": stage,
        "evidenceUsed": [
            f"Grade {grade} ({stage})",
            f"Interests: {', '.join(interests) or 'None'}",
            f"Subjects: {', '.join(subjects) or 'None'}",
            f"Activities completed: {len(activities)}",
        ],
        "requiresAdultReview": stage == "grades_3_7",
    }
