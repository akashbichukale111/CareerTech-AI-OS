from typing import Any, TypedDict
import uuid
import httpx
from langgraph.graph import END, START, StateGraph
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.logging import get_logger
from app.core.security import assert_agent_tool_allowed, sanitize_user_prompt
from app.db.models import AIAgentRun, AssessmentSession, User
from app.rag.pipeline import retrieve_relevant_chunks
from app.schemas.clarity import (
    AgentErrorDTO,
    AgentOutputDTO,
    AgentReviewDTO,
    AgentReviewRequest,
    AgentRunDTO,
    AgentStepDTO,
    EvidenceSourceDTO,
)
from app.services.audit_service import log_audit
from app.services.memory_service import format_memory_context
from app.services.intelligence_service import (
    analyze_transition,
    compute_career_matches,
    get_skill_gaps,
    list_careers,
    list_roadmaps,
)
from app.services.profile_service import build_profile_dto

logger = get_logger(__name__)


class ClarityAgentState(TypedDict, total=False):
    user: User
    db: Session
    requested_agent: str
    message: str
    context: dict[str, Any]
    flagged_injection: bool
    profile_summary: str
    assessment_summary: str
    top_matches: list[dict[str, Any]]
    skill_gaps_summary: str
    roadmap_summary: str
    rag_sources: list[dict[str, Any]]
    steps: list[dict[str, Any]]
    final_text: str
    execution_mode: str
    requires_review: bool


def _append_step(state: ClarityAgentState, step_id: str, label: str, detail: str) -> list[dict[str, Any]]:
    steps = list(state.get("steps", []))
    steps.append({"id": step_id, "label": label, "status": "done", "detail": detail})
    return steps


def _call_optional_llm(prompt: str, context_text: str, system_override: str | None = None) -> tuple[str | None, str]:
    """Call configured LLM (Groq -> Gemini -> OpenAI) if API key is present; otherwise deterministic_fallback."""
    settings = get_settings()
    if settings.llm_provider == "none" and not (settings.groq_api_key or settings.gemini_api_key or settings.openai_api_key):
        return None, "deterministic_fallback"
    if settings.llm_provider == "none":
        return None, "deterministic_fallback"

    system_msg = system_override or (
        "You are CareerTech AI OS Career Copilot (Module 01 & Module 02). "
        "Personalize every response using the user's actual profile, skills, saved Career Memory, "
        "deterministic match scores, roadmaps, and RAG knowledge snippets. "
        "Be practical, encouraging, structured, and concise. "
        "Never invent fake job market statistics, fake qualifications, or claim clinical psychometric validity."
    )
    full_user = f"User request: {prompt}\n\nGrounded User & System Context:\n{context_text}"

    providers_to_try: list[str] = []
    if settings.llm_provider in ("groq", "gemini", "openai", "shakti_studio"):
        providers_to_try.append(settings.llm_provider)
    for p in ("groq", "gemini", "openai"):
        if p not in providers_to_try:
            providers_to_try.append(p)

    for prov in providers_to_try:
        try:
            if prov == "shakti_studio":
                from app.agents.providers import call_shakti_studio

                text = call_shakti_studio(system_msg, full_user)
                if text:
                    return text, f"live_llm:shakti_studio/{settings.shakti_studio_model}"
            if prov == "groq" and settings.groq_api_key:
                resp = httpx.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.groq_api_key}"},
                    json={
                        "model": settings.groq_model,
                        "messages": [
                            {"role": "system", "content": system_msg},
                            {"role": "user", "content": full_user},
                        ],
                        "temperature": 0.3,
                        "max_tokens": 900,
                    },
                    timeout=20.0,
                )
                resp.raise_for_status()
                text = resp.json()["choices"][0]["message"]["content"]
                return text, f"live_llm:groq/{settings.groq_model}"
            if prov == "gemini" and settings.gemini_api_key:
                resp = httpx.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent",
                    params={"key": settings.gemini_api_key},
                    json={"contents": [{"parts": [{"text": f"{system_msg}\n\n{full_user}"}]}]},
                    timeout=20.0,
                )
                resp.raise_for_status()
                text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                return text, f"live_llm:gemini/{settings.gemini_model}"
            if prov == "openai" and settings.openai_api_key:
                resp = httpx.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                    json={
                        "model": settings.openai_model,
                        "messages": [
                            {"role": "system", "content": system_msg},
                            {"role": "user", "content": full_user},
                        ],
                        "temperature": 0.3,
                    },
                    timeout=20.0,
                )
                resp.raise_for_status()
                text = resp.json()["choices"][0]["message"]["content"]
                return text, f"live_llm:openai/{settings.openai_model}"
        except Exception as exc:
            logger.warning("llm_call_failed_trying_next", provider=prov, error=str(exc))

    return None, "deterministic_fallback"


# ---- 5 Specialized LangGraph Nodes ----

def node_career_discovery(state: ClarityAgentState) -> ClarityAgentState:
    assert_agent_tool_allowed("career_discovery", "read_profile")
    assert_agent_tool_allowed("career_discovery", "rag_search")
    db = state["db"]
    user = state["user"]
    profile = build_profile_dto(db, user)
    careers = list_careers(db)
    rag_hits = retrieve_relevant_chunks(db, state["message"], top_k=3)

    skills_str = ", ".join(f"{s.name} (L{s.level})" for s in profile.skills[:5]) or "none recorded yet"
    summary = (
        f"{profile.display_name} ({profile.education_level or 'Education not set'}) — "
        f"Skills: {skills_str}. Catalog size: {len(careers)} occupations."
    )
    sources = [
        {"id": r.chunk_id, "title": f"{r.document_title} (v{r.version})", "url": r.source_url, "snippet": r.snippet}
        for r in rag_hits
    ]
    return {
        "profile_summary": summary,
        "rag_sources": sources,
        "steps": _append_step(
            state,
            "step-discovery",
            "Career Discovery Agent",
            f"Inspected profile ({len(profile.skills)} skills) and retrieved {len(sources)} RAG evidence chunks.",
        ),
    }


def node_psychometric_support(state: ClarityAgentState) -> ClarityAgentState:
    assert_agent_tool_allowed("psychometric_support", "read_assessments")
    db = state["db"]
    user = state["user"]
    sessions = db.scalars(select(AssessmentSession).where(AssessmentSession.user_id == user.id)).all()
    completed = [s for s in sessions if s.status == "completed"]
    in_prog = [s for s in sessions if s.status == "in_progress"]
    detail = f"{len(completed)} completed, {len(in_prog)} in-progress assessment(s)."
    return {
        "assessment_summary": detail,
        "steps": _append_step(state, "step-psychometric", "Psychometric Assessment Support Agent", detail),
    }


def node_career_matching(state: ClarityAgentState) -> ClarityAgentState:
    assert_agent_tool_allowed("career_matching", "compute_matches")
    matches_resp = compute_career_matches(state["db"], state["user"])
    top = [
        {
            "careerId": m.career_id,
            "title": m.title,
            "score": m.score,
            "explanation": m.explanation,
        }
        for m in matches_resp.matches[:3]
    ]
    top_names = ", ".join(f"{m['title']} ({m['score']}%)" if m["score"] is not None else m["title"] for m in top)
    return {
        "top_matches": top,
        "steps": _append_step(state, "step-matching", "Career Matching Agent", f"Ranked top roles: {top_names}"),
    }


def node_skill_gap_analysis(state: ClarityAgentState) -> ClarityAgentState:
    assert_agent_tool_allowed("skill_gap_analysis", "compute_skill_gaps")
    ctx = state.get("context") or {}
    target_id = ctx.get("targetCareerId") or ctx.get("careerId")
    if not target_id and state.get("top_matches"):
        target_id = state["top_matches"][0]["careerId"]
    gap_report = get_skill_gaps(state["db"], state["user"], career_id=target_id)
    open_gaps = [g for g in gap_report.items if g.current_level < g.required_level]
    summary = (
        f"Target: {gap_report.career_title}. "
        f"Open gaps ({len(open_gaps)}): "
        + (", ".join(f"{g.name} ({g.current_level}/{g.required_level}, {g.priority})" for g in open_gaps[:4]) or "None")
    )
    return {
        "skill_gaps_summary": summary,
        "steps": _append_step(state, "step-gaps", "Skill Gap Analysis Agent", summary),
    }


def node_career_roadmap(state: ClarityAgentState) -> ClarityAgentState:
    assert_agent_tool_allowed("career_roadmap", "generate_roadmap")
    db = state["db"]
    user = state["user"]
    ctx = state.get("context") or {}
    target_id = ctx.get("targetCareerId") or ctx.get("careerId")
    if not target_id and state.get("top_matches"):
        target_id = state["top_matches"][0]["careerId"]

    roadmaps = list_roadmaps(db, user)
    if state.get("requested_agent") == "transition_planner" and target_id:
        trans = analyze_transition(db, user, target_id)
        rm_summary = (
            f"Transition from '{trans.current_role}' -> '{trans.target_career_title}'. "
            f"Transferable: {', '.join(trans.transferable_skills[:3]) or 'foundational habits'}. "
            f"Stages: " + " | ".join(f"Stage {s.stage}: {s.title}" for s in trans.stages)
        )
        requires_review = True
    else:
        rm_summary = f"{len(roadmaps)} active roadmap(s) tracked."
        requires_review = bool(state.get("flagged_injection")) or state.get("requested_agent") == "career_roadmap"

    return {
        "roadmap_summary": rm_summary,
        "requires_review": requires_review,
        "steps": _append_step(state, "step-roadmap", "Career Roadmap Agent", rm_summary),
    }


def node_synthesize_response(state: ClarityAgentState) -> ClarityAgentState:
    mem_ctx = format_memory_context(state["db"], state["user"])
    grounded_ctx = "\n".join(
        [
            f"Saved Career Memory: {mem_ctx}",
            f"Profile: {state.get('profile_summary', '')}",
            f"Assessments: {state.get('assessment_summary', '')}",
            f"Top Matches: {state.get('top_matches', [])}",
            f"Skill Gaps: {state.get('skill_gaps_summary', '')}",
            f"Roadmap/Transition: {state.get('roadmap_summary', '')}",
            f"RAG Sources: {[s['title'] + ': ' + (s['snippet'] or '') for s in state.get('rag_sources', [])]}",
        ]
    )

    llm_text, mode = _call_optional_llm(state["message"], grounded_ctx)
    if llm_text is not None:
        final_text = llm_text
    else:
        top_matches = state.get("top_matches") or []
        top_line = (
            f"Top career alignment: **{top_matches[0]['title']}**"
            + (f" (baseline score: {top_matches[0]['score']}%)" if top_matches[0].get("score") is not None else "")
            if top_matches
            else "Complete an assessment or add skills to unlock ranked matches."
        )
        final_text = (
            f"[Deterministic Fallback — No live LLM key configured]\n\n"
            f"Based on your Career Clarity profile ({state.get('assessment_summary', '')}):\n"
            f"- Remembered context: {mem_ctx}\n"
            f"- {top_line}\n"
            f"- {state.get('skill_gaps_summary', '')}\n"
            f"- {state.get('roadmap_summary', '')}\n\n"
            f"Guidance note: Assessment insights are structured self-reflection aids, not clinically validated psychometric diagnoses."
        )
        if state.get("flagged_injection"):
            final_text += "\n\nNote: Potentially unsafe prompt instructions were ignored."

    return {
        "final_text": final_text,
        "execution_mode": mode,
        "steps": _append_step(state, "step-synthesize", "Master Orchestrator", f"Synthesized response ({mode})."),
    }


def _build_master_graph():
    graph = StateGraph(ClarityAgentState)
    graph.add_node("career_discovery", node_career_discovery)
    graph.add_node("psychometric_support", node_psychometric_support)
    graph.add_node("career_matching", node_career_matching)
    graph.add_node("skill_gap_analysis", node_skill_gap_analysis)
    graph.add_node("career_roadmap", node_career_roadmap)
    graph.add_node("synthesize", node_synthesize_response)

    graph.add_edge(START, "career_discovery")
    graph.add_edge("career_discovery", "psychometric_support")
    graph.add_edge("psychometric_support", "career_matching")
    graph.add_edge("career_matching", "skill_gap_analysis")
    graph.add_edge("skill_gap_analysis", "career_roadmap")
    graph.add_edge("career_roadmap", "synthesize")
    graph.add_edge("synthesize", END)
    return graph.compile()


MASTER_GRAPH = _build_master_graph()


def _run_to_dto(run: AIAgentRun) -> AgentRunDTO:
    return AgentRunDTO(
        id=str(run.id),
        agent=run.agent_name,
        status=run.status,  # type: ignore[arg-type]
        execution_mode=run.execution_mode,
        created_at=run.created_at.isoformat(),
        steps=[AgentStepDTO(**s) for s in run.steps],
        output=(
            AgentOutputDTO(
                text=run.output_payload.get("text", ""),
                sources=[EvidenceSourceDTO(**src) for src in run.output_payload.get("sources", [])],
            )
            if run.output_payload
            else None
        ),
        review=AgentReviewDTO(state=run.review_state, note=run.review_note),  # type: ignore[arg-type]
        error=AgentErrorDTO(**run.error_payload) if run.error_payload else None,
    )


def execute_agent_run(db: Session, user: User, agent_name: str, input_payload: dict[str, Any]) -> AgentRunDTO:
    raw_msg = str(input_payload.get("message", "")).strip()
    if not raw_msg:
        raise AppError(422, "EMPTY_MESSAGE", "Please enter a question or goal for the AI Career Copilot.")
    cleaned_msg, flagged = sanitize_user_prompt(raw_msg)
    ctx = input_payload.get("context") if isinstance(input_payload.get("context"), dict) else {}

    run = AIAgentRun(
        user_id=user.id,
        agent_name=agent_name,
        status="running",
        input_payload={"message": cleaned_msg, "context": ctx},
        steps=[],
        review_state="not_required",
    )
    db.add(run)
    db.flush()

    try:
        final_state = MASTER_GRAPH.invoke(
            {
                "user": user,
                "db": db,
                "requested_agent": agent_name,
                "message": cleaned_msg,
                "context": ctx,
                "flagged_injection": flagged,
                "steps": [],
            }
        )
        requires_review = bool(final_state.get("requires_review", False))
        run.status = "awaiting_review" if requires_review else "completed"
        run.review_state = "pending" if requires_review else "not_required"
        run.execution_mode = final_state.get("execution_mode", "deterministic_fallback")
        run.steps = final_state.get("steps", [])
        run.output_payload = {
            "text": final_state.get("final_text", ""),
            "sources": final_state.get("rag_sources", []),
        }
    except Exception as exc:
        logger.error("agent_run_failed", error=str(exc), agent=agent_name)
        run.status = "failed"
        run.error_payload = {"code": "AGENT_EXECUTION_ERROR", "message": str(exc)}

    log_audit(
        db,
        user_id=user.id,
        action="agent.run_executed",
        resource_type="ai_agent_run",
        resource_id=str(run.id),
        details={"agent": agent_name, "status": run.status, "mode": run.execution_mode},
    )
    db.commit()
    db.refresh(run)
    return _run_to_dto(run)


def get_agent_run(db: Session, user: User, run_id: str) -> AgentRunDTO:
    try:
        rid = uuid.UUID(run_id)
    except ValueError:
        raise AppError(404, "AGENT_RUN_NOT_FOUND", "Agent run not found.")
    run = db.scalar(select(AIAgentRun).where(AIAgentRun.id == rid, AIAgentRun.user_id == user.id))
    if run is None:
        raise AppError(404, "AGENT_RUN_NOT_FOUND", "Agent run not found.")
    return _run_to_dto(run)


def review_agent_run(db: Session, user: User, run_id: str, payload: AgentReviewRequest) -> AgentRunDTO:
    try:
        rid = uuid.UUID(run_id)
    except ValueError:
        raise AppError(404, "AGENT_RUN_NOT_FOUND", "Agent run not found.")
    run = db.scalar(select(AIAgentRun).where(AIAgentRun.id == rid, AIAgentRun.user_id == user.id))
    if run is None:
        raise AppError(404, "AGENT_RUN_NOT_FOUND", "Agent run not found.")

    run.review_state = payload.decision
    run.review_note = payload.note
    if run.status == "awaiting_review":
        run.status = "completed"

    log_audit(
        db,
        user_id=user.id,
        action="agent.run_reviewed",
        resource_type="ai_agent_run",
        resource_id=str(run.id),
        details={"decision": payload.decision},
    )
    db.commit()
    db.refresh(run)
    return _run_to_dto(run)
