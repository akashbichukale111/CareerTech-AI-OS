import io
import uuid
from docx import Document as DocxDocument
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.positioning.models import CoverLetter, JobDescription, Resume
from app.modules.positioning.schemas import CoverLetterDTO, CreateCoverLetterRequest, UpdateCoverLetterRequest
from app.services.memory_service import upsert_memory
from app.services.profile_service import build_profile_dto


def _cl_to_dto(cl: CoverLetter) -> CoverLetterDTO:
    return CoverLetterDTO(
        id=str(cl.id),
        title=cl.title,
        company=cl.company,
        target_role=cl.target_role,
        tone=cl.tone,
        content=cl.content,
        updated_at=cl.updated_at.isoformat(),
    )


def create_cover_letter(db: Session, user: User, payload: CreateCoverLetterRequest) -> CoverLetterDTO:
    profile = build_profile_dto(db, user)
    skills = ", ".join(s.name for s in profile.skills[:5]) or "software engineering"
    comp_name = payload.company or "your engineering team"

    opening = (
        f"Dear Hiring Team at {comp_name},\n\n"
        if payload.tone != "enthusiastic"
        else f"Dear Hiring Team at {comp_name},\n\nI am excited to apply for the {payload.target_role} position! "
    )
    body = (
        f"As a {profile.current_status or 'dedicated candidate'} with a background in {profile.education_level or 'Computer Applications'} "
        f"and hands-on skills in {skills}, I am eager to contribute to {comp_name} as a {payload.target_role}.\n\n"
        f"My experience focuses on building clean, maintainable, and thoroughly tested solutions. "
        f"I welcome the opportunity to discuss how my background aligns with your team's goals.\n\n"
        f"Sincerely,\n{profile.display_name}\n{profile.verified_email or user.email}"
    )

    cl = CoverLetter(
        user_id=user.id,
        title=payload.title.strip(),
        company=payload.company.strip() if payload.company else None,
        target_role=payload.target_role.strip(),
        tone=payload.tone,
        content=opening + body,
        resume_id=uuid.UUID(payload.resume_id) if payload.resume_id else None,
        job_description_id=uuid.UUID(payload.job_description_id) if payload.job_description_id else None,
    )
    db.add(cl)
    db.commit()
    db.refresh(cl)
    upsert_memory(db, user, category="draft_style", memory_key="Preferred Cover Letter Tone", memory_value=cl.tone, source="auto_captured")
    return _cl_to_dto(cl)


def list_cover_letters(db: Session, user: User) -> list[CoverLetterDTO]:
    rows = db.scalars(select(CoverLetter).where(CoverLetter.user_id == user.id).order_by(desc(CoverLetter.updated_at))).all()
    return [_cl_to_dto(c) for c in rows]


def update_cover_letter(db: Session, user: User, letter_id: str, payload: UpdateCoverLetterRequest) -> CoverLetterDTO:
    try:
        lid = uuid.UUID(letter_id)
    except ValueError:
        raise AppError(404, "COVER_LETTER_NOT_FOUND", "Cover letter not found.")
    cl = db.scalar(select(CoverLetter).where(CoverLetter.id == lid, CoverLetter.user_id == user.id))
    if cl is None:
        raise AppError(404, "COVER_LETTER_NOT_FOUND", "Cover letter not found.")
    if payload.title is not None:
        cl.title = payload.title.strip()
    if payload.content is not None:
        cl.content = payload.content.strip()
    db.commit()
    db.refresh(cl)
    return _cl_to_dto(cl)


def export_cover_letter_bytes(db: Session, user: User, letter_id: str, fmt: str) -> tuple[bytes, str, str]:
    try:
        lid = uuid.UUID(letter_id)
    except ValueError:
        raise AppError(404, "COVER_LETTER_NOT_FOUND", "Cover letter not found.")
    cl = db.scalar(select(CoverLetter).where(CoverLetter.id == lid, CoverLetter.user_id == user.id))
    if cl is None:
        raise AppError(404, "COVER_LETTER_NOT_FOUND", "Cover letter not found.")

    if fmt == "docx":
        doc = DocxDocument()
        doc.add_heading(cl.title, level=1)
        for para in cl.content.split("\n\n"):
            doc.add_paragraph(para)
        buf = io.BytesIO()
        doc.save(buf)
        return buf.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document", f"{cl.title.replace(' ', '_')}.docx"

    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    y = 780
    c.setFont("Helvetica-Bold", 14)
    c.drawString(48, y, cl.title[:80])
    y -= 28
    c.setFont("Helvetica", 10)
    for line in cl.content.splitlines():
        c.drawString(48, y, line[:95])
        y -= 16
        if y < 60:
            break
    c.save()
    return buf.getvalue(), "application/pdf", f"{cl.title.replace(' ', '_')}.pdf"
