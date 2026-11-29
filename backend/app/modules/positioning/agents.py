from typing import Any, TypedDict
import uuid
from langgraph.graph import END, START, StateGraph
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.agents.workflow import _call_optional_llm
from app.core.errors import AppError
from app.core.security import sanitize_user_prompt
from app.db.models import User
from app.modules.positioning.models import ATSReport, InterviewSession, JobMatch, LinkedInDraft, PositioningAgentRun, Resume
from app.modules.positioning.schemas import PositioningAgentReviewRequest, PositioningAgentRunDTO, PositioningAgentRunRequest
from app.services.audit_service import log_audit
from app.services.memory_service import format_memory_context
from app.services.profile_service import build_profile_dto

POS_TOOL_PERMISSIONS: dict[str, set[str]] = {
    "resume_intelligence": {"read_profile", "read_resumes"},
    "ats_evaluation": {"read_resumes", "read_ats"},
    "job_matching": {"read_profile", "read_job_matches"},
    "linkedin_optimization": {"read_profile", "read_linkedin"},
    "interview_coach": {"read_profile", "read_interviews"},
}


def _assert_pos_tool(agent_name: str, tool_name: str) -> None:
    if tool_name not in POS_TOOL_PERMISSIONS.get(agent_name, set()):
        raise PermissionError(f"Positioning agent '{agent_name}' cannot call '{tool_name}'")


class PositioningAgentState(TypedDict, total=False):
    user: User
    db: Session
    requested_agent: str
    message: str
    flagged_injection: bool
    resume_ctx: str
    ats_ctx: str
    job_ctx: str
    linkedin_ctx: str
    interview_ctx: str
    steps: list[dict[str, Any]]
    final_text: str
    execution_mode: str


def _add_step(state: PositioningAgentState, sid: str, label: str, detail: str) -> list[dict[str, Any]]:
    steps = list(state.get("steps", []))
    steps.append({"id": sid, "label": label, "status": "done", "detail": detail})
    return steps


def node_resume_intelligence(state: PositioningAgentState) -> PositioningAgentState:
    _assert_pos_tool("resume_intelligence", "read_resumes")
    resumes = state["db"].scalars(select(Resume).where(Resume.user_id == state["user"].id)).all()
    detail = f"{len(resumes)} resume(s) available."
    return {"resume_ctx": detail, "steps": _add_step(state, "p-resume", "Resume Intelligence Agent", detail)}


def node_ats_evaluation(state: PositioningAgentState) -> PositioningAgentState:
    _assert_pos_tool("ats_evaluation", "read_ats")
    reps = state["db"].scalars(select(ATSReport).where(ATSReport.user_id == state["user"].id).order_by(desc(ATSReport.created_at))).all()
    detail = f"Latest ATS score: {reps[0].overall_score}/100" if reps else "No ATS analysis run yet."
    return {"ats_ctx": detail, "steps": _add_step(state, "p-ats", "ATS Evaluation Agent", detail)}


def node_job_matching(state: PositioningAgentState) -> PositioningAgentState:
    _assert_pos_tool("job_matching", "read_job_matches")
    jm = state["db"].scalars(select(JobMatch).where(JobMatch.user_id == state["user"].id).order_by(desc(JobMatch.created_at))).all()
    detail = f"{len(jm)} JD match report(s); latest match {jm[0].match_score}%." if jm else "No JD matches run yet."
    return {"job_ctx": detail, "steps": _add_step(state, "p-job", "Job Matching Agent", detail)}


def node_linkedin_optimization(state: PositioningAgentState) -> PositioningAgentState:
    _assert_pos_tool("linkedin_optimization", "read_linkedin")
    ld = state["db"].scalars(select(LinkedInDraft).where(LinkedInDraft.user_id == state["user"].id)).all()
    detail = f"{len(ld)} LinkedIn draft(s); approved={sum(1 for d in ld if d.approved)}."
    return {"linkedin_ctx": detail, "steps": _add_step(state, "p-linkedin", "LinkedIn Optimization Agent", detail)}


def node_interview_coach(state: PositioningAgentState) -> PositioningAgentState:
    _assert_pos_tool("interview_coach", "read_interviews")
    ivs = state["db"].scalars(select(InterviewSession).where(InterviewSession.user_id == state["user"].id)).all()
    detail = f"{len(ivs)} mock interview session(s)."
    return {"interview_ctx": detail, "steps": _add_step(state, "p-interview", "Interview Coach Agent", detail)}


def node_pos_synthesize(state: PositioningAgentState) -> PositioningAgentState:
    profile = build_profile_dto(state["db"], state["user"])
    mem_ctx = format_memory_context(state["db"], state["user"])
    ctx = "\n".join([
        f"Saved Career Memory: {mem_ctx}",
        f"User: {profile.display_name} | Target: {profile.target_role or 'Not set'}",
        f"Resume: {state.get('resume_ctx', '')}",
        f"ATS: {state.get('ats_ctx', '')}",
        f"Job Match: {state.get('job_ctx', '')}",
        f"LinkedIn: {state.get('linkedin_ctx', '')}",
        f"Interview: {state.get('interview_ctx', '')}",
    ])
    llm_text, mode = _call_optional_llm(state["message"], ctx)
    if llm_text is not None:
        text = llm_text
    else:
        text = (
            f"[Deterministic Fallback — No live LLM key configured]\n\n"
            f"Professional Positioning Summary for {profile.display_name}:\n"
            f"- Remembered context: {mem_ctx}\n"
            f"- Resume Intelligence: {state.get('resume_ctx', '')}\n"
            f"- ATS Evaluation: {state.get('ats_ctx', '')}\n"
            f"- Job Matching: {state.get('job_ctx', '')}\n"
            f"- LinkedIn Optimization: {state.get('linkedin_ctx', '')}\n"
            f"- Interview Coach: {state.get('interview_ctx', '')}\n\n"
            f"All AI-suggested edits require your explicit review before saving."
        )
    return {
        "final_text": text,
        "execution_mode": mode,
        "steps": _add_step(state, "p-synth", "Positioning Orchestrator", f"Completed ({mode})."),
    }


def _build_pos_graph():
    g = StateGraph(PositioningAgentState)
    g.add_node("resume_intelligence", node_resume_intelligence)
    g.add_node("ats_evaluation", node_ats_evaluation)
    g.add_node("job_matching", node_job_matching)
    g.add_node("linkedin_optimization", node_linkedin_optimization)
    g.add_node("interview_coach", node_interview_coach)
    g.add_node("synthesize", node_pos_synthesize)
    g.add_edge(START, "resume_intelligence")
    g.add_edge("resume_intelligence", "ats_evaluation")
    g.add_edge("ats_evaluation", "job_matching")
    g.add_edge("job_matching", "linkedin_optimization")
    g.add_edge("linkedin_optimization", "interview_coach")
    g.add_edge("interview_coach", "synthesize")
    g.add_edge("synthesize", END)
    return g.compile()


POS_GRAPH = _build_pos_graph()


def _run_to_dto(r: PositioningAgentRun) -> PositioningAgentRunDTO:
    return PositioningAgentRunDTO(
        id=str(r.id),
        agent=r.agent_name,
        status=r.status,
        execution_mode=r.execution_mode,
        created_at=r.created_at.isoformat(),
        steps=r.steps,
        output=r.output_payload,
        review={"state": r.review_state, "note": r.review_note},
    )


def execute_positioning_agent(db: Session, user: User, payload: PositioningAgentRunRequest) -> PositioningAgentRunDTO:
    cleaned, flagged = sanitize_user_prompt(payload.message)
    run = PositioningAgentRun(
        user_id=user.id,
        agent_name=payload.agent,
        status="running",
        input_payload={"message": cleaned, "context": payload.context},
        steps=[],
        review_state="pending",
    )
    db.add(run)
    db.flush()

    final = POS_GRAPH.invoke({
        "user": user,
        "db": db,
        "requested_agent": payload.agent,
        "message": cleaned,
        "flagged_injection": flagged,
        "steps": [],
    })
    run.status = "awaiting_review"
    run.execution_mode = final.get("execution_mode", "deterministic_fallback")
    run.steps = final.get("steps", [])
    run.output_payload = {"text": final.get("final_text", "")}
    log_audit(db, user_id=user.id, action="positioning.agent_run", resource_type="pos_agent_run", resource_id=str(run.id))
    db.commit()
    db.refresh(run)
    return _run_to_dto(run)


def review_positioning_agent(db: Session, user: User, run_id: str, payload: PositioningAgentReviewRequest) -> PositioningAgentRunDTO:
    try:
        rid = uuid.UUID(run_id)
    except ValueError:
        raise AppError(404, "RUN_NOT_FOUND", "Agent run not found.")
    run = db.scalar(select(PositioningAgentRun).where(PositioningAgentRun.id == rid, PositioningAgentRun.user_id == user.id))
    if run is None:
        raise AppError(404, "RUN_NOT_FOUND", "Agent run not found.")
    run.review_state = payload.decision
    run.review_note = payload.note
    run.status = "completed"
    db.commit()
    db.refresh(run)
    return _run_to_dto(run)
