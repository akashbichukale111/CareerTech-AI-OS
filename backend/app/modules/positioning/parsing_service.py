import hashlib
import io
from pathlib import Path
import re
import uuid
from docx import Document as DocxDocument
from pypdf import PdfReader
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import ProfileSkill, Skill, User
from app.modules.positioning.models import ParsedResumeData, ResumeUpload
from app.modules.positioning.schemas import ImportParsedResumeRequest, ParsedResumeDTO
from app.services.audit_service import log_audit
from app.services.profile_service import get_or_create_profile

UPLOAD_DIR = Path(__file__).resolve().parents[3] / "uploads" / "resumes"
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_EXTS = {".pdf", ".docx"}

KNOWN_SKILL_KEYWORDS = {
    "python": "python",
    "sql": "sql",
    "postgresql": "sql",
    "machine learning": "ml-fundamentals",
    "rag": "llm-engineering",
    "llm": "llm-engineering",
    "langgraph": "llm-engineering",
    "system design": "system-design",
    "fastapi": "api-design",
    "rest api": "api-design",
    "react": "react-ts",
    "typescript": "react-ts",
    "next.js": "react-ts",
    "docker": "cloud-infra",
    "aws": "cloud-infra",
    "kubernetes": "cloud-infra",
    "statistics": "statistics",
    "product strategy": "product-strategy",
    "user research": "user-research",
    "security": "security-ops",
}


def _extract_pdf_text(raw_bytes: bytes) -> tuple[str, list[str]]:
    warnings: list[str] = []
    try:
        reader = PdfReader(io.BytesIO(raw_bytes))
    except Exception:
        raise AppError(422, "CORRUPTED_PDF", "Uploaded PDF file appears corrupted or unreadable.")
    pages_text = []
    for page in reader.pages:
        txt = page.extract_text() or ""
        pages_text.append(txt)
    full_text = "\n".join(pages_text).strip()
    if not full_text:
        warnings.append("No selectable text found (this may be a scanned/image PDF; OCR is not enabled in this environment).")
    return full_text, warnings


def _extract_docx_text(raw_bytes: bytes) -> tuple[str, list[str]]:
    try:
        doc = DocxDocument(io.BytesIO(raw_bytes))
    except Exception:
        raise AppError(422, "CORRUPTED_DOCX", "Uploaded DOCX file appears corrupted or unreadable.")
    lines = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    for tbl in doc.tables:
        for row in tbl.rows:
            row_txt = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_txt:
                lines.append(row_txt)
    full_text = "\n".join(lines).strip()
    warnings: list[str] = []
    if not full_text:
        warnings.append("The uploaded DOCX document contains no readable text.")
    return full_text, warnings


def _parse_structured_fields(text: str) -> dict:
    low = text.lower()
    emails = re.findall(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    phones = re.findall(r"(?:\+?\d{1,3}[\s-]?)?\d{10}", text)

    detected_skills: list[str] = []
    for kw, slug in KNOWN_SKILL_KEYWORDS.items():
        if kw in low and slug not in detected_skills:
            detected_skills.append(slug)

    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    sections_found: dict[str, list[str]] = {
        "education": [],
        "experience": [],
        "projects": [],
        "certifications": [],
    }
    current_sec: str | None = None
    for ln in lines:
        l_low = ln.lower()
        if any(h in l_low for h in ("education", "academic", "degree")) and len(ln) < 40:
            current_sec = "education"
            continue
        if any(h in l_low for h in ("experience", "employment", "internship")) and len(ln) < 40:
            current_sec = "experience"
            continue
        if any(h in l_low for h in ("project", "portfolio")) and len(ln) < 40:
            current_sec = "projects"
            continue
        if any(h in l_low for h in ("certification", "license", "award")) and len(ln) < 40:
            current_sec = "certifications"
            continue
        if current_sec and len(sections_found[current_sec]) < 8:
            sections_found[current_sec].append(ln)

    return {
        "contact": {
            "email": emails[0] if emails else None,
            "phone": phones[0] if phones else None,
        },
        "skills": detected_skills,
        "education": sections_found["education"],
        "experience": sections_found["experience"],
        "projects": sections_found["projects"],
        "certifications": sections_found["certifications"],
    }


def upload_and_parse_resume(
    db: Session,
    user: User,
    *,
    filename: str,
    content_type: str,
    raw_bytes: bytes,
) -> ParsedResumeDTO:
    safe_name = Path(filename or "resume").name
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTS:
        raise AppError(415, "UNSUPPORTED_FILE_TYPE", "Only PDF and DOCX resume files are supported.")
    if not raw_bytes:
        raise AppError(422, "EMPTY_FILE", "Uploaded file is empty.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise AppError(413, "FILE_TOO_LARGE", "Resume file exceeds the 5 MB limit.")

    # Basic magic-byte validation
    if ext == ".pdf" and not raw_bytes.startswith(b"%PDF"):
        raise AppError(422, "INVALID_PDF_HEADER", "File does not have a valid PDF signature.")
    if ext == ".docx" and not raw_bytes.startswith(b"PK"):
        raise AppError(422, "INVALID_DOCX_HEADER", "File does not have a valid DOCX archive signature.")

    user_dir = UPLOAD_DIR / str(user.id)
    user_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}{ext}"
    stored_path = user_dir / stored_name
    stored_path.write_bytes(raw_bytes)

    sha256 = hashlib.sha256(raw_bytes).hexdigest()
    if ext == ".pdf":
        raw_text, warnings = _extract_pdf_text(raw_bytes)
    else:
        raw_text, warnings = _extract_docx_text(raw_bytes)

    structured = _parse_structured_fields(raw_text) if raw_text else {"contact": {}, "skills": [], "education": [], "experience": [], "projects": [], "certifications": []}

    upload = ResumeUpload(
        user_id=user.id,
        original_filename=safe_name,
        stored_path=str(stored_path),
        mime_type=content_type or "application/octet-stream",
        file_size_bytes=len(raw_bytes),
        sha256_hash=sha256,
        parse_status="parsed_with_warnings" if warnings else "parsed",
    )
    db.add(upload)
    db.flush()

    parsed = ParsedResumeData(
        upload_id=upload.id,
        user_id=user.id,
        raw_text=raw_text,
        structured_data=structured,
        warnings=warnings,
        reviewed_and_imported=False,
    )
    db.add(parsed)
    log_audit(db, user_id=user.id, action="positioning.resume_uploaded", resource_type="resume_upload", resource_id=str(upload.id))
    db.commit()
    db.refresh(parsed)

    return ParsedResumeDTO(
        upload_id=str(upload.id),
        original_filename=upload.original_filename,
        parse_status=upload.parse_status,
        warnings=warnings,
        raw_text_preview=raw_text[:1200],
        structured_data=structured,
        reviewed_and_imported=parsed.reviewed_and_imported,
    )


def import_parsed_resume(db: Session, user: User, payload: ImportParsedResumeRequest) -> dict:
    try:
        uid = uuid.UUID(payload.upload_id)
    except ValueError:
        raise AppError(404, "UPLOAD_NOT_FOUND", "Resume upload not found.")

    parsed = db.scalar(select(ParsedResumeData).where(ParsedResumeData.upload_id == uid, ParsedResumeData.user_id == user.id))
    if parsed is None:
        raise AppError(404, "UPLOAD_NOT_FOUND", "Parsed resume not found.")

    if payload.import_to_profile:
        profile = get_or_create_profile(db, user)
        existing_slugs = {ps.skill.slug for ps in profile.profile_skills}
        for slug in parsed.structured_data.get("skills", []):
            if slug not in existing_slugs:
                sk = db.scalar(select(Skill).where(Skill.slug == slug))
                if sk:
                    db.add(ProfileSkill(profile_id=profile.id, skill_id=sk.id, level=3, source="self_reported"))

    parsed.reviewed_and_imported = True
    log_audit(db, user_id=user.id, action="positioning.parsed_resume_imported", resource_type="resume_upload", resource_id=str(uid))
    db.commit()
    return {"imported": True, "uploadId": str(uid), "skillsImported": parsed.structured_data.get("skills", [])}
