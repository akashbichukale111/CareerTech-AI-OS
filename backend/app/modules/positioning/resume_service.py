import io
import uuid
from docx import Document as DocxDocument
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.agents.workflow import _call_optional_llm
from app.core.errors import AppError
from app.db.models import User
from app.modules.positioning.models import Resume, ResumeVersion
from app.modules.positioning.schemas import (
    CreateResumeRequest,
    ResumeAssistRequest,
    ResumeAssistReviewRequest,
    ResumeDTO,
    ResumeVersionDTO,
    UpdateResumeRequest,
)
from app.services.audit_service import log_audit
from app.services.memory_service import upsert_memory
from app.services.profile_service import build_profile_dto

DEFAULT_SECTIONS = [
    {"id": "personal", "title": "Personal Information", "visible": True, "order": 0},
    {"id": "summary", "title": "Professional Summary", "visible": True, "order": 1},
    {"id": "skills", "title": "Technical & Soft Skills", "visible": True, "order": 2},
    {"id": "experience", "title": "Work Experience & Internships", "visible": True, "order": 3},
    {"id": "projects", "title": "Projects", "visible": True, "order": 4},
    {"id": "education", "title": "Education", "visible": True, "order": 5},
    {"id": "certifications", "title": "Certifications & Achievements", "visible": True, "order": 6},
]


def _default_content_from_profile(db: Session, user: User, target_role: str | None) -> dict:
    profile = build_profile_dto(db, user)
    return {
        "personal": {
            "fullName": profile.display_name,
            "email": profile.verified_email or user.email,
            "phone": profile.mobile_number or "",
            "location": profile.location or "",
            "headline": profile.headline or target_role or "",
        },
        "summary": profile.headline or f"Focused candidate preparing for {target_role or profile.target_role or 'software engineering'} roles.",
        "skills": {
            "technical": [s.name for s in profile.skills],
            "soft": ["Structured Problem Solving", "Cross-functional Communication"],
        },
        "experience": (
            [{"role": profile.current_role.title, "company": profile.current_role.industry or "Organization", "duration": "Current", "bullets": []}]
            if profile.current_role
            else []
        ),
        "internships": [],
        "projects": [],
        "education": (
            [{"degree": profile.education_level or "", "institution": profile.institution or "", "year": str(profile.graduation_year or "")}]
            if profile.education_level or profile.institution
            else []
        ),
        "certifications": [],
        "achievements": [],
        "publications": [],
        "languages": ["English"],
        "custom": [],
    }


def _resume_to_dto(r: Resume) -> ResumeDTO:
    return ResumeDTO(
        id=str(r.id),
        title=r.title,
        target_role=r.target_role,
        template_id=r.template_id,
        active_version_id=str(r.active_version_id) if r.active_version_id else None,
        updated_at=r.updated_at.isoformat(),
        versions=[
            ResumeVersionDTO(
                id=str(v.id),
                version_number=v.version_number,
                label=v.label,
                sections=v.sections,
                content=v.content,
                ai_pending_review=v.ai_pending_review,
                created_at=v.created_at.isoformat(),
            )
            for v in r.versions
        ],
    )


def list_resumes(db: Session, user: User) -> list[ResumeDTO]:
    rows = db.scalars(select(Resume).where(Resume.user_id == user.id).order_by(desc(Resume.updated_at))).all()
    return [_resume_to_dto(r) for r in rows]


def _get_owned_resume(db: Session, user: User, resume_id: str) -> Resume:
    try:
        rid = uuid.UUID(resume_id)
    except ValueError:
        raise AppError(404, "RESUME_NOT_FOUND", "Resume not found.")
    r = db.scalar(select(Resume).where(Resume.id == rid, Resume.user_id == user.id))
    if r is None:
        raise AppError(404, "RESUME_NOT_FOUND", "Resume not found.")
    return r


def get_resume(db: Session, user: User, resume_id: str) -> ResumeDTO:
    return _resume_to_dto(_get_owned_resume(db, user, resume_id))


def create_resume(db: Session, user: User, payload: CreateResumeRequest) -> ResumeDTO:
    r = Resume(user_id=user.id, title=payload.title.strip(), target_role=payload.target_role, template_id=payload.template_id)
    db.add(r)
    db.flush()

    content = payload.content or _default_content_from_profile(db, user, payload.target_role)
    v = ResumeVersion(
        resume_id=r.id,
        version_number=1,
        label="v1 — Initial Draft",
        sections=DEFAULT_SECTIONS,
        content=content,
    )
    db.add(v)
    db.flush()
    r.active_version_id = v.id
    log_audit(db, user_id=user.id, action="positioning.resume_created", resource_type="resume", resource_id=str(r.id))
    db.commit()
    db.refresh(r)
    upsert_memory(db, user, category="draft_style", memory_key="Preferred Resume Template", memory_value=r.template_id, source="auto_captured")
    return _resume_to_dto(r)


def update_resume(db: Session, user: User, resume_id: str, payload: UpdateResumeRequest) -> ResumeDTO:
    r = _get_owned_resume(db, user, resume_id)
    if payload.title is not None:
        r.title = payload.title.strip()
    if payload.target_role is not None:
        r.target_role = payload.target_role.strip() or None
    if payload.template_id is not None:
        r.template_id = payload.template_id

    latest_v = r.versions[0] if r.versions else None
    next_sections = [s.model_dump() for s in payload.sections] if payload.sections is not None else (latest_v.sections if latest_v else DEFAULT_SECTIONS)
    next_content = payload.content if payload.content is not None else (latest_v.content if latest_v else {})

    if payload.save_as_version_label:
        next_num = (latest_v.version_number + 1) if latest_v else 1
        new_v = ResumeVersion(
            resume_id=r.id,
            version_number=next_num,
            label=payload.save_as_version_label.strip(),
            sections=next_sections,
            content=next_content,
        )
        db.add(new_v)
        db.flush()
        r.active_version_id = new_v.id
    elif latest_v:
        latest_v.sections = next_sections
        latest_v.content = next_content

    db.commit()
    db.refresh(r)
    return _resume_to_dto(r)


def generate_ai_assist(db: Session, user: User, resume_id: str, payload: ResumeAssistRequest) -> ResumeDTO:
    """Propose an AI-improved text suggestion that MUST be reviewed by the user before saving."""
    r = _get_owned_resume(db, user, resume_id)
    latest_v = r.versions[0] if r.versions else None
    if latest_v is None:
        raise AppError(404, "VERSION_NOT_FOUND", "No resume version found.")

    orig = payload.text.strip()
    llm_suggestion, mode = _call_optional_llm(
        f"Rewrite this resume '{payload.section}' text with goal '{payload.goal}'. Keep only truthful facts, do not invent employers or metrics. Return ONLY the improved text.\n\nOriginal:\n{orig}",
        f"Target Role: {r.target_role or 'Software/AI'}",
        system_override="You are a concise, truthful Resume Writing Assistant. Never invent qualifications, employers, or fake numbers.",
    )
    if llm_suggestion:
        suggestion = llm_suggestion.strip()
    elif payload.goal == "quantify":
        suggestion = f"{orig.rstrip('.')} — measurably improving reliability, turnaround time, or user outcomes (verify and insert your exact metric)."
    elif payload.goal == "grammar":
        suggestion = orig[0].upper() + orig[1:] if orig else orig
        if not suggestion.endswith("."):
            suggestion += "."
    elif payload.goal == "summary":
        suggestion = f"Results-driven {r.target_role or 'technology'} professional: {orig}"
    else:
        suggestion = f"Designed and delivered {orig[0].lower() + orig[1:] if len(orig) > 1 else orig}"

    latest_v.ai_pending_review = {
        "section": payload.section,
        "goal": payload.goal,
        "originalText": orig,
        "proposedText": suggestion,
        "mode": mode,
        "requiresUserReview": True,
    }
    db.commit()
    db.refresh(r)
    return _resume_to_dto(r)


def review_ai_assist(db: Session, user: User, resume_id: str, payload: ResumeAssistReviewRequest) -> ResumeDTO:
    r = _get_owned_resume(db, user, resume_id)
    latest_v = r.versions[0] if r.versions else None
    if latest_v is None or not latest_v.ai_pending_review:
        raise AppError(404, "NO_PENDING_ASSIST", "No pending AI suggestion to review.")

    if payload.decision == "approved":
        sec = latest_v.ai_pending_review.get("section")
        proposed = latest_v.ai_pending_review.get("proposedText", "")
        content_copy = dict(latest_v.content)
        if sec == "summary":
            content_copy["summary"] = proposed
        latest_v.content = content_copy

    latest_v.ai_pending_review = None
    db.commit()
    db.refresh(r)
    return _resume_to_dto(r)


def export_resume_bytes(db: Session, user: User, resume_id: str, fmt: str) -> tuple[bytes, str, str]:
    r = _get_owned_resume(db, user, resume_id)
    v = r.versions[0] if r.versions else None
    content = v.content if v else {}
    personal = content.get("personal", {})
    name = personal.get("fullName") or r.title
    email = personal.get("email") or user.email
    summary = content.get("summary") or ""
    tech_skills = content.get("skills", {}).get("technical", [])

    if fmt == "docx":
        doc = DocxDocument()
        doc.add_heading(name, level=1)
        doc.add_paragraph(f"{email} | {personal.get('phone', '')} | {personal.get('location', '')}")
        if summary:
            doc.add_heading("Professional Summary", level=2)
            doc.add_paragraph(summary)
        if tech_skills:
            doc.add_heading("Skills", level=2)
            doc.add_paragraph(", ".join(tech_skills))
        for edu in content.get("education", []):
            doc.add_heading("Education", level=2)
            doc.add_paragraph(f"{edu.get('degree', '')} — {edu.get('institution', '')} ({edu.get('year', '')})")
        for exp in content.get("experience", []):
            doc.add_heading("Experience", level=2)
            doc.add_paragraph(f"{exp.get('role', '')} at {exp.get('company', '')} ({exp.get('duration', '')})")
        buf = io.BytesIO()
        doc.save(buf)
        return buf.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document", f"{r.title.replace(' ', '_')}.docx"

    # Default PDF export
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    y = 800
    c.setFont("Helvetica-Bold", 16)
    c.drawString(48, y, str(name)[:80])
    y -= 20
    c.setFont("Helvetica", 10)
    c.drawString(48, y, f"{email} | {personal.get('location', '')}"[:90])
    y -= 28
    if summary:
        c.setFont("Helvetica-Bold", 12)
        c.drawString(48, y, "Professional Summary")
        y -= 16
        c.setFont("Helvetica", 10)
        c.drawString(48, y, str(summary)[:95])
        y -= 24
    if tech_skills:
        c.setFont("Helvetica-Bold", 12)
        c.drawString(48, y, "Skills")
        y -= 16
        c.setFont("Helvetica", 10)
        c.drawString(48, y, ", ".join(str(s) for s in tech_skills)[:95])
        y -= 24
    c.save()
    return buf.getvalue(), "application/pdf", f"{r.title.replace(' ', '_')}.pdf"
