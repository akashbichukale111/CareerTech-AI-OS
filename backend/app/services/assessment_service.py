from collections import defaultdict
from datetime import datetime, timezone
import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import (
    AssessmentQuestion,
    AssessmentResponse,
    AssessmentResult,
    AssessmentSession,
    AssessmentTemplate,
    ProfileSkill,
    Skill,
    User,
)
from app.schemas.clarity import (
    AssessmentDTO,
    AssessmentQuestionDTO,
    AssessmentResultsDTO,
    AssessmentSectionDTO,
    AssessmentSummaryDTO,
    QuestionOptionDTO,
    ResultDimensionDTO,
    SaveResponsesRequest,
    SaveResponsesResultDTO,
    ScaleMetaDTO,
)
from app.services.audit_service import log_audit
from app.services.profile_service import get_or_create_profile

DIMENSION_LABELS = {
    "investigative": ("Investigative & Analytical", "Enjoyment of research, analysis, and debugging."),
    "realistic": ("Hands-on Building", "Preference for engineering reliable systems and tools."),
    "artistic": ("Design & Creative Thinking", "Affinity for visual craft, UX, and ideation."),
    "social": ("Collaboration & Mentoring", "Energy from helping, teaching, and aligning people."),
    "enterprising": ("Leadership & Strategy", "Drive to lead initiatives and shape product direction."),
    "conventional": ("Structured Systems", "Comfort with process, reliability, and organization."),
    "analytical": ("Analytical Reasoning", "Structured root-cause diagnosis and trade-off thinking."),
    "quantitative": ("Quantitative Interpretation", "Precision with metrics, evaluation, and probability."),
    "systems": ("Systems Thinking", "Breaking ambiguous problems into modular components."),
    "structured": ("Structured Execution", "Preference for clear specifications and standards."),
    "collaborative": ("Cross-Functional Collaboration", "Working fluidly across technical and product teams."),
    "autonomy": ("Deep Focus & Autonomy", "Sustained independent problem-solving."),
    "python": ("Python Programming", "Self-rated proficiency in Python."),
    "sql": ("SQL & Databases", "Self-rated proficiency in SQL and relational modeling."),
    "ml-fundamentals": ("ML Fundamentals", "Self-rated proficiency in machine learning."),
    "llm-engineering": ("LLM & RAG Engineering", "Self-rated proficiency in LLM/RAG systems."),
    "react-ts": ("React & TypeScript", "Self-rated proficiency in modern frontend engineering."),
}


def _session_to_dto(session: AssessmentSession) -> AssessmentDTO:
    tpl = session.template
    q_by_section: dict[str, list[AssessmentQuestionDTO]] = defaultdict(list)
    for q in tpl.questions:
        q_by_section[q.section_id].append(
            AssessmentQuestionDTO(
                id=q.question_key,
                prompt=q.prompt,
                help=q.help_text,
                kind=q.kind,  # type: ignore[arg-type]
                required=q.required,
                options=[QuestionOptionDTO(**o) for o in q.options] if q.options else None,
                scale=ScaleMetaDTO(**q.scale_meta) if q.scale_meta else None,
                min_length=q.min_length,
                max_length=q.max_length,
            )
        )

    sections = [
        AssessmentSectionDTO(
            id=sec["id"],
            title=sec["title"],
            description=sec.get("description"),
            questions=q_by_section.get(sec["id"], []),
        )
        for sec in tpl.sections_meta
    ]

    responses = {r.question_key: r.value_json.get("value") for r in session.responses}
    results_dto = None
    if session.result:
        results_dto = AssessmentResultsDTO(
            dimensions=[ResultDimensionDTO(**d) for d in session.result.dimensions],
            summary=session.result.summary,
            methodology=session.result.methodology,
            generated_at=session.result.generated_at.isoformat(),
        )

    return AssessmentDTO(
        id=str(session.id),
        type=session.assessment_type,  # type: ignore[arg-type]
        title=tpl.title,
        description=tpl.description,
        status=session.status,  # type: ignore[arg-type]
        sections=sections,
        responses=responses,
        updated_at=session.updated_at.isoformat(),
        results=results_dto,
    )


def create_or_resume_assessment(db: Session, user: User, assessment_type: str) -> AssessmentSummaryDTO:
    tpl = db.scalar(select(AssessmentTemplate).where(AssessmentTemplate.assessment_type == assessment_type))
    if tpl is None:
        raise AppError(404, "TEMPLATE_NOT_FOUND", f"No assessment template for '{assessment_type}'")

    existing = db.scalar(
        select(AssessmentSession)
        .where(
            AssessmentSession.user_id == user.id,
            AssessmentSession.assessment_type == assessment_type,
            AssessmentSession.status.in_(["not_started", "in_progress"]),
        )
        .order_by(desc(AssessmentSession.updated_at))
    )
    if existing is None:
        existing = AssessmentSession(
            user_id=user.id,
            template_id=tpl.id,
            assessment_type=assessment_type,
            status="not_started",
        )
        db.add(existing)
        db.flush()
        log_audit(
            db,
            user_id=user.id,
            action="assessment.created",
            resource_type="assessment_session",
            resource_id=str(existing.id),
            details={"type": assessment_type},
        )
        db.commit()
        db.refresh(existing)

    return AssessmentSummaryDTO(
        id=str(existing.id),
        type=existing.assessment_type,  # type: ignore[arg-type]
        status=existing.status,  # type: ignore[arg-type]
        answered=len(existing.responses),
        total=len(tpl.questions),
        updated_at=existing.updated_at.isoformat(),
        submitted_at=existing.submitted_at.isoformat() if existing.submitted_at else None,
    )


def _get_owned_session(db: Session, user: User, session_id: str) -> AssessmentSession:
    try:
        sid = uuid.UUID(session_id)
    except ValueError:
        raise AppError(404, "ASSESSMENT_NOT_FOUND", "Assessment not found.")
    session = db.scalar(
        select(AssessmentSession).where(AssessmentSession.id == sid, AssessmentSession.user_id == user.id)
    )
    if session is None:
        raise AppError(404, "ASSESSMENT_NOT_FOUND", "Assessment not found.")
    return session


def get_assessment(db: Session, user: User, session_id: str) -> AssessmentDTO:
    session = _get_owned_session(db, user, session_id)
    return _session_to_dto(session)


def list_assessment_history(db: Session, user: User) -> list[AssessmentDTO]:
    sessions = db.scalars(
        select(AssessmentSession)
        .where(AssessmentSession.user_id == user.id)
        .order_by(desc(AssessmentSession.updated_at))
    ).all()
    return [_session_to_dto(s) for s in sessions]


def save_responses(
    db: Session, user: User, session_id: str, payload: SaveResponsesRequest
) -> SaveResponsesResultDTO:
    session = _get_owned_session(db, user, session_id)
    if session.status == "completed":
        raise AppError(409, "ASSESSMENT_LOCKED", "Completed assessments cannot be modified.")

    valid_keys = {q.question_key for q in session.template.questions}
    existing_map = {r.question_key: r for r in session.responses}

    for item in payload.responses:
        if item.question_id not in valid_keys:
            raise AppError(422, "UNKNOWN_QUESTION", f"Unknown question '{item.question_id}'")
        if item.question_id in existing_map:
            existing_map[item.question_id].value_json = {"value": item.value}
        else:
            db.add(
                AssessmentResponse(
                    session_id=session.id,
                    question_key=item.question_id,
                    value_json={"value": item.value},
                )
            )

    if session.status == "not_started" and payload.responses:
        session.status = "in_progress"
    session.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(session)

    return SaveResponsesResultDTO(saved_at=session.updated_at.isoformat(), answered=len(session.responses))


def _validate_question_answer(q: AssessmentQuestion, val: object) -> str | None:
    if val is None or val == "" or (isinstance(val, list) and len(val) == 0):
        return "This question is required." if q.required else None

    if q.kind == "scale" and q.scale_meta:
        if not isinstance(val, (int, float)):
            return "Please select a numeric rating."
        if val < q.scale_meta["min"] or val > q.scale_meta["max"]:
            return f"Value must be between {q.scale_meta['min']} and {q.scale_meta['max']}."
    elif q.kind == "text" and isinstance(val, str):
        if q.min_length and len(val.strip()) < q.min_length:
            return f"Please enter at least {q.min_length} characters."
        if q.max_length and len(val) > q.max_length:
            return f"Please keep your answer under {q.max_length} characters."
    elif q.kind == "single_choice" and q.options:
        valid_ids = {o["id"] for o in q.options}
        if val not in valid_ids:
            return "Invalid option selected."
    elif q.kind == "multi_choice" and q.options:
        valid_ids = {o["id"] for o in q.options}
        if not isinstance(val, list) or any(v not in valid_ids for v in val):
            return "Invalid option(s) selected."
    return None


def submit_assessment(db: Session, user: User, session_id: str) -> AssessmentDTO:
    session = _get_owned_session(db, user, session_id)
    if session.status == "completed" and session.result:
        return _session_to_dto(session)

    responses = {r.question_key: r.value_json.get("value") for r in session.responses}
    field_errors: dict[str, str] = {}
    for q in session.template.questions:
        err = _validate_question_answer(q, responses.get(q.question_key))
        if err:
            field_errors[q.question_key] = err

    if field_errors:
        raise AppError(
            422,
            "ASSESSMENT_INCOMPLETE",
            "Please complete all required questions before submitting.",
            field_errors=field_errors,
        )

    dim_totals: dict[str, float] = defaultdict(float)
    dim_max: dict[str, float] = defaultdict(float)

    for q in session.template.questions:
        val = responses.get(q.question_key)
        weights = q.scoring_weights or {}
        if q.kind == "scale" and isinstance(val, (int, float)):
            scale_max = float(q.scale_meta["max"]) if q.scale_meta else 5.0
            for dim_key, w in weights.items():
                dim_totals[dim_key] += float(val) * float(w)
                dim_max[dim_key] += scale_max * float(w)
        elif q.kind == "single_choice" and isinstance(val, str):
            opt_weights = weights.get(val, {})
            if isinstance(opt_weights, dict):
                for dim_key, pts in opt_weights.items():
                    dim_totals[dim_key] += float(pts)
                    dim_max[dim_key] += 5.0
        elif q.kind == "multi_choice" and isinstance(val, list):
            for chosen in val:
                opt_weights = weights.get(chosen, {})
                if isinstance(opt_weights, dict):
                    for dim_key, pts in opt_weights.items():
                        dim_totals[dim_key] += float(pts)
                        dim_max[dim_key] += 3.0

    # Ensure every dimension has a sensible max
    dimensions: list[dict] = []
    for key, total in sorted(dim_totals.items(), key=lambda kv: kv[1], reverse=True):
        label, desc_text = DIMENSION_LABELS.get(key, (key.replace("-", " ").title(), ""))
        max_val = max(dim_max.get(key, 5.0), total, 1.0)
        dimensions.append(
            {
                "key": key,
                "label": label,
                "value": round(total, 2),
                "max": round(max_val, 2),
                "description": desc_text,
            }
        )

    # Sync technical skill self-audit back to ProfileSkill
    if session.assessment_type == "technical":
        profile = get_or_create_profile(db, user)
        existing_ps = {ps.skill.slug: ps for ps in profile.profile_skills}
        for dim_key, raw_val in dim_totals.items():
            skill_row = db.scalar(select(Skill).where(Skill.slug == dim_key))
            if skill_row:
                lvl = max(1, min(5, round(raw_val)))
                if dim_key in existing_ps:
                    existing_ps[dim_key].level = lvl
                    existing_ps[dim_key].source = "assessment"
                else:
                    db.add(ProfileSkill(profile_id=profile.id, skill_id=skill_row.id, level=lvl, source="assessment"))

    now = datetime.now(timezone.utc)
    top_labels = ", ".join(d["label"] for d in dimensions[:3]) if dimensions else "Balanced profile"
    result = AssessmentResult(
        session_id=session.id,
        dimensions=dimensions,
        summary=f"Strongest signals in {top_labels}.",
        methodology=(
            "Deterministic weighted scoring across your submitted responses. "
            "This is a structured self-reflection tool, not a clinically validated psychometric instrument."
        ),
        generated_at=now,
    )
    db.add(result)
    session.status = "completed"
    session.submitted_at = now
    session.updated_at = now

    log_audit(
        db,
        user_id=user.id,
        action="assessment.submitted",
        resource_type="assessment_session",
        resource_id=str(session.id),
        details={"type": session.assessment_type, "dimensions": len(dimensions)},
    )
    db.commit()
    db.refresh(session)
    return _session_to_dto(session)
