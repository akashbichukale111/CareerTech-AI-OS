import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.positioning.models import InterviewAnswer, InterviewEvaluation, InterviewQuestion, InterviewSession
from app.modules.positioning.schemas import (
    CreateInterviewRequest,
    InterviewEvaluationDTO,
    InterviewQuestionDTO,
    InterviewSessionDTO,
    SubmitInterviewAnswerRequest,
)
from app.services.audit_service import log_audit
from app.services.profile_service import build_profile_dto


def _build_questions(interview_type: str, target_role: str, skills: list[str]) -> list[dict]:
    top_skill = skills[0] if skills else "Python"
    if interview_type == "hr":
        return [
            {"category": "Motivation", "prompt": f"Why are you targeting the {target_role} role at this stage of your career?", "concepts": ["goal", "alignment", "growth"]},
            {"category": "Collaboration", "prompt": "Describe a time you resolved a disagreement or blocker in a team.", "concepts": ["communication", "listening", "outcome"]},
        ]
    if interview_type == "behavioral":
        return [
            {"category": "STAR — Ownership", "prompt": "Tell me about a challenging deadline you met using the STAR method (Situation, Task, Action, Result).", "concepts": ["situation", "action", "result"]},
            {"category": "STAR — Learning", "prompt": "Describe a mistake or bug you caught and how you prevented it from recurring.", "concepts": ["root cause", "testing", "prevention"]},
        ]
    if interview_type == "project_based":
        return [
            {"category": "Architecture", "prompt": f"Walk through the architecture and trade-offs of your strongest {target_role} project.", "concepts": ["architecture", "trade-off", "testing"]},
            {"category": "Reliability", "prompt": "How did you validate correctness, edge cases, and security in that project?", "concepts": ["validation", "edge case", "security"]},
        ]
    if interview_type == "resume_based":
        return [
            {"category": "Resume Deep-Dive", "prompt": f"Looking at your {top_skill} experience, what was the hardest technical decision you made?", "concepts": ["decision", "trade-off", "impact"]},
            {"category": "Impact", "prompt": "How do you measure success for the work listed on your resume?", "concepts": ["metrics", "quality", "outcome"]},
        ]
    # technical / role_specific
    return [
        {"category": "Core Technical", "prompt": f"In {target_role} systems, how do you design clean APIs, handle validation errors, and protect user data?", "concepts": ["validation", "authentication", "isolation"]},
        {"category": "Debugging & Scale", "prompt": f"If a {top_skill} service slows down under load, how do you diagnose and fix the bottleneck?", "concepts": ["profiling", "indexing", "caching"]},
        {"category": "Testing", "prompt": "What testing layers do you write before shipping a feature to production?", "concepts": ["unit", "integration", "regression"]},
    ]


def _session_to_dto(s: InterviewSession) -> InterviewSessionDTO:
    return InterviewSessionDTO(
        id=str(s.id),
        interview_type=s.interview_type,  # type: ignore[arg-type]
        target_role=s.target_role,
        difficulty=s.difficulty,
        status=s.status,
        overall_score=s.overall_score,
        created_at=s.created_at.isoformat(),
        questions=[
            InterviewQuestionDTO(
                id=str(q.id),
                order_index=q.order_index,
                category=q.category,
                prompt=q.prompt,
                expected_concepts=q.expected_concepts,
                answer_text=q.answer.answer_text if q.answer else None,
                evaluation=(
                    InterviewEvaluationDTO(
                        score=q.answer.evaluation.score,
                        clarity_feedback=q.answer.evaluation.clarity_feedback,
                        missing_concepts=q.answer.evaluation.missing_concepts,
                        suggested_improvement=q.answer.evaluation.suggested_improvement,
                    )
                    if q.answer and q.answer.evaluation
                    else None
                ),
            )
            for q in s.questions
        ],
    )


def create_interview_session(db: Session, user: User, payload: CreateInterviewRequest) -> InterviewSessionDTO:
    profile = build_profile_dto(db, user)
    skills = [s.name for s in profile.skills]
    sess = InterviewSession(
        user_id=user.id,
        interview_type=payload.interview_type,
        target_role=payload.target_role.strip(),
        difficulty=payload.difficulty,
        status="in_progress",
    )
    db.add(sess)
    db.flush()

    for idx, q in enumerate(_build_questions(payload.interview_type, payload.target_role, skills)):
        db.add(
            InterviewQuestion(
                session_id=sess.id,
                order_index=idx,
                category=q["category"],
                prompt=q["prompt"],
                expected_concepts=q["concepts"],
            )
        )

    log_audit(db, user_id=user.id, action="positioning.interview_started", resource_type="interview_session", resource_id=str(sess.id))
    db.commit()
    db.refresh(sess)
    return _session_to_dto(sess)


def list_interview_sessions(db: Session, user: User) -> list[InterviewSessionDTO]:
    rows = db.scalars(select(InterviewSession).where(InterviewSession.user_id == user.id).order_by(desc(InterviewSession.created_at))).all()
    return [_session_to_dto(s) for s in rows]


def _get_owned_session(db: Session, user: User, session_id: str) -> InterviewSession:
    try:
        sid = uuid.UUID(session_id)
    except ValueError:
        raise AppError(404, "SESSION_NOT_FOUND", "Interview session not found.")
    sess = db.scalar(select(InterviewSession).where(InterviewSession.id == sid, InterviewSession.user_id == user.id))
    if sess is None:
        raise AppError(404, "SESSION_NOT_FOUND", "Interview session not found.")
    return sess


def submit_answer(db: Session, user: User, session_id: str, payload: SubmitInterviewAnswerRequest) -> InterviewSessionDTO:
    sess = _get_owned_session(db, user, session_id)
    try:
        qid = uuid.UUID(payload.question_id)
    except ValueError:
        raise AppError(404, "QUESTION_NOT_FOUND", "Interview question not found.")

    q = db.scalar(select(InterviewQuestion).where(InterviewQuestion.id == qid, InterviewQuestion.session_id == sess.id))
    if q is None:
        raise AppError(404, "QUESTION_NOT_FOUND", "Interview question not found.")

    ans = db.scalar(select(InterviewAnswer).where(InterviewAnswer.question_id == q.id))
    if ans is None:
        ans = InterviewAnswer(question_id=q.id, answer_text=payload.answer_text.strip())
        db.add(ans)
        db.flush()
    else:
        ans.answer_text = payload.answer_text.strip()

    # Deterministic structured evaluation
    low = ans.answer_text.lower()
    word_count = len(ans.answer_text.split())
    expected = q.expected_concepts or []
    matched = [c for c in expected if c.lower() in low]
    missing = [c for c in expected if c.lower() not in low]

    concept_pts = (len(matched) / max(1, len(expected))) * 60.0
    depth_pts = min(40.0, (word_count / 35.0) * 40.0)
    score = round(min(100.0, max(15.0, concept_pts + depth_pts)), 1)

    clarity = (
        "Clear, well-structured response with concrete detail."
        if word_count >= 25
        else "Response is brief; expand with a specific example and measurable outcome."
    )
    suggestion = (
        f"Structure your answer with Context → Action → Measurable Result"
        + (f", and explicitly address: {', '.join(missing)}." if missing else ".")
    )

    ev = db.scalar(select(InterviewEvaluation).where(InterviewEvaluation.answer_id == ans.id))
    if ev is None:
        db.add(
            InterviewEvaluation(
                answer_id=ans.id,
                score=score,
                clarity_feedback=clarity,
                missing_concepts=missing,
                suggested_improvement=suggestion,
            )
        )
    else:
        ev.score = score
        ev.clarity_feedback = clarity
        ev.missing_concepts = missing
        ev.suggested_improvement = suggestion

    db.commit()
    db.refresh(sess)
    return _session_to_dto(sess)


def finalize_interview_evaluation(db: Session, user: User, session_id: str) -> InterviewSessionDTO:
    sess = _get_owned_session(db, user, session_id)
    scores = [q.answer.evaluation.score for q in sess.questions if q.answer and q.answer.evaluation]
    if not scores:
        raise AppError(422, "NO_ANSWERS", "Please submit at least one answer before finalizing evaluation.")
    sess.overall_score = round(sum(scores) / len(scores), 1)
    sess.status = "completed"
    db.commit()
    db.refresh(sess)
    return _session_to_dto(sess)
