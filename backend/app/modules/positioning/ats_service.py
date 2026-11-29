import re
import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.agents.workflow import _call_optional_llm
from app.core.errors import AppError
from app.db.models import User
from app.modules.positioning.models import ATSReport, JobDescription, ParsedResumeData, Resume
from app.modules.positioning.schemas import AtsReportDTO, RunAtsRequest
from app.services.audit_service import log_audit

ACTION_VERBS = {
    "architected", "built", "created", "designed", "developed", "deployed", "engineered",
    "implemented", "improved", "launched", "led", "optimized", "reduced", "automated",
    "scaled", "streamlined", "tested", "validated", "integrated", "delivered",
}

STOP_WORDS = {
    "and", "the", "for", "with", "you", "will", "are", "our", "that", "this", "from",
    "have", "your", "work", "team", "role", "ability", "experience", "using", "skills",
    "years", "strong", "good", "knowledge", "working", "must", "should", "plus",
}


def _report_to_dto(r: ATSReport) -> AtsReportDTO:
    return AtsReportDTO(
        id=str(r.id),
        resume_id=str(r.resume_id) if r.resume_id else None,
        job_description_id=str(r.job_description_id) if r.job_description_id else None,
        overall_score=r.overall_score,
        breakdown=r.breakdown,
        missing_keywords=r.missing_keywords,
        formatting_warnings=r.formatting_warnings,
        suggestions=r.suggestions,
        methodology=r.methodology,
        created_at=r.created_at.isoformat(),
    )


def list_ats_reports(db: Session, user: User) -> list[AtsReportDTO]:
    rows = db.scalars(select(ATSReport).where(ATSReport.user_id == user.id).order_by(desc(ATSReport.created_at))).all()
    return [_report_to_dto(r) for r in rows]


def run_ats_analysis(db: Session, user: User, payload: RunAtsRequest) -> AtsReportDTO:
    resume = None
    parsed = None

    if payload.resume_id:
        try:
            rid = uuid.UUID(payload.resume_id)
        except ValueError:
            raise AppError(404, "RESUME_NOT_FOUND", "Resume not found.")
        resume = db.scalar(select(Resume).where(Resume.id == rid, Resume.user_id == user.id))
        if resume is None or not resume.versions:
            raise AppError(404, "RESUME_NOT_FOUND", "Resume not found.")
    elif payload.upload_id:
        try:
            uid = uuid.UUID(payload.upload_id)
        except ValueError:
            raise AppError(404, "UPLOAD_NOT_FOUND", "Uploaded resume not found.")
        parsed = db.scalar(select(ParsedResumeData).where(ParsedResumeData.upload_id == uid, ParsedResumeData.user_id == user.id))
        if parsed is None:
            raise AppError(404, "UPLOAD_NOT_FOUND", "Uploaded resume not found.")
    else:
        raise AppError(422, "RESUME_REQUIRED", "Please select a saved resume or upload a PDF/DOCX file.")

    jd = None
    if payload.job_description_id:
        try:
            jid = uuid.UUID(payload.job_description_id)
        except ValueError:
            raise AppError(404, "JD_NOT_FOUND", "Job description not found.")
        jd = db.scalar(select(JobDescription).where(JobDescription.id == jid, JobDescription.user_id == user.id))
        if jd is None:
            raise AppError(404, "JD_NOT_FOUND", "Job description not found.")

    jd_text = (jd.raw_text if jd else "") or (payload.job_description_text or "")
    target_role = (jd.title if jd else None) or payload.target_role or (resume.target_role if resume else None) or "Software / AI Engineer"

    if resume:
        v = resume.versions[0]
        content = v.content or {}
        personal = content.get("personal", {})
        summary = str(content.get("summary") or "")
        tech_skills = [str(s) for s in content.get("skills", {}).get("technical", [])]
        education = content.get("education", [])
        experience = content.get("experience", [])
        projects = content.get("projects", [])
        resume_blob = " ".join([
            str(personal.get("fullName", "")),
            str(personal.get("email", "")),
            summary,
            " ".join(tech_skills),
            str(experience),
            str(projects),
            str(education),
        ])
        has_email = bool(personal.get("email"))
        has_phone = bool(personal.get("phone"))
        has_edu = len(education) >= 1
        has_exp_or_proj = len(experience) >= 1 or len(projects) >= 1
        has_summary = len(summary.strip()) >= 30
        skills_count = len(tech_skills)
    else:
        assert parsed is not None
        resume_blob = parsed.raw_text or ""
        sdata = parsed.structured_data or {}
        contact = sdata.get("contact", {})
        has_email = bool(contact.get("email"))
        has_phone = bool(contact.get("phone"))
        has_edu = len(sdata.get("education", [])) >= 1 or ("education" in resume_blob.lower())
        has_exp_or_proj = (
            len(sdata.get("experience", [])) >= 1
            or len(sdata.get("projects", [])) >= 1
            or any(w in resume_blob.lower() for w in ("experience", "project", "intern"))
        )
        has_summary = len(resume_blob.split()) >= 80
        skills_count = len(sdata.get("skills", []))

    low_blob = resume_blob.lower()
    words = re.findall(r"[a-zA-Z0-9+#.-]+", resume_blob)
    word_count = len(words)

    # 1. Section Completeness & Contact Hygiene (25 pts)
    comp_checks = [has_email, has_phone, has_summary, skills_count >= 3, has_edu, has_exp_or_proj]
    completeness_score = round((sum(1 for ok in comp_checks if ok) / len(comp_checks)) * 25.0, 1)

    # 2. ATS Parseability & Formatting Hygiene (20 pts)
    warnings: list[str] = []
    if not has_email:
        warnings.append("No email address detected in resume text.")
    if not has_phone:
        warnings.append("No phone number detected.")
    if word_count < 120:
        warnings.append(f"Resume text is short ({word_count} words). Aim for 250–700 words for strong ATS context.")
    elif word_count > 1200:
        warnings.append(f"Resume is lengthy ({word_count} words). Keep it concise (1–2 pages).")
    if "|" in resume_blob and resume_blob.count("|") > 12:
        warnings.append("Heavy table/pipe formatting detected; some legacy ATS parsers scramble multi-column tables.")
    if not has_exp_or_proj:
        warnings.append("No clear Experience or Projects section heading detected.")
    formatting_score = round(max(4.0, 20.0 - len(warnings) * 3.5), 1)

    # 3. Keyword & Competency Alignment vs Target Role / JD (35 pts)
    matched_keywords: list[str] = []
    missing_keywords: list[str] = []
    if jd_text.strip():
        raw_tokens = [t.strip(".-") for t in re.findall(r"[a-z][a-z0-9+#.-]{2,}", jd_text.lower())]
        freq: dict[str, int] = {}
        for tok in raw_tokens:
            if len(tok) >= 2 and tok not in STOP_WORDS:
                freq[tok] = freq.get(tok, 0) + 1
        target_terms = [t for t, _ in sorted(freq.items(), key=lambda x: x[1], reverse=True)[:25]]
    else:
        role_low = target_role.lower()
        if "ai" in role_low or "ml" in role_low or "data" in role_low:
            target_terms = ["python", "sql", "machine learning", "llm", "rag", "api", "fastapi", "docker", "testing", "git"]
        elif "frontend" in role_low or "react" in role_low:
            target_terms = ["react", "typescript", "javascript", "next.js", "css", "html", "api", "testing", "git", "accessibility"]
        else:
            target_terms = ["python", "sql", "api", "system design", "docker", "git", "testing", "database", "rest", "cloud"]

    for t in target_terms:
        if t in low_blob:
            matched_keywords.append(t)
        else:
            missing_keywords.append(t)
    keyword_score = round((len(matched_keywords) / max(1, len(target_terms))) * 35.0, 1)

    # 4. Impact, Action Verbs & Quantified Metrics (20 pts)
    found_verbs = sorted({v for v in ACTION_VERBS if re.search(rf"\b{v}\b", low_blob)})
    metrics = re.findall(r"\b\d+(?:\.\d+)?\s*(?:%|x|ms|s|k|\+|users|requests|projects)\b", low_blob)
    verb_pts = min(10.0, len(found_verbs) * 2.0)
    metric_pts = min(10.0, len(metrics) * 2.5)
    impact_score = round(verb_pts + metric_pts, 1)

    overall = round(min(100.0, completeness_score + formatting_score + keyword_score + impact_score), 1)

    suggestions = [
        f"Matched {len(matched_keywords)}/{len(target_terms)} target keywords for '{target_role}'.",
        f"Action verbs detected ({len(found_verbs)}): {', '.join(found_verbs[:6]) or 'none yet — start bullets with verbs like Built, Designed, Reduced'}.",
        f"Quantified metrics detected ({len(metrics)}): add measurable outcomes (e.g., 'reduced latency by 35%') where accurate.",
    ]
    if missing_keywords:
        suggestions.append(f"If you genuinely have these skills, include: {', '.join(missing_keywords[:6])}.")

    # Optional Live LLM Deep Critique (Groq / Gemini)
    ai_critique, llm_mode = _call_optional_llm(
        f"Provide a crisp 4-bullet ATS critique for target role '{target_role}'. Only reference facts present in the resume text below.",
        f"Overall Heuristic Score: {overall}/100\nMatched Keywords: {matched_keywords}\nMissing Keywords: {missing_keywords[:10]}\nWarnings: {warnings}\nResume Excerpt:\n{resume_blob[:2200]}",
        system_override="You are a Principal Technical Recruiter & ATS Specialist. Give specific, truthful, actionable feedback grounded strictly in the provided resume text. Never invent experience.",
    )

    methodology = (
        "Transparent 4-pillar ATS-oriented rubric: Completeness & Contact (25%), Parseability & Formatting (20%), "
        "Keyword Alignment (35%), and Action Verbs & Quantified Impact (20%). "
        "This is a deterministic diagnostic — not a guarantee of hiring or a proprietary vendor ATS score."
    )

    rep = ATSReport(
        user_id=user.id,
        resume_id=resume.id if resume else None,
        job_description_id=jd.id if jd else None,
        overall_score=overall,
        breakdown={
            "completeness": completeness_score,
            "formatting": formatting_score,
            "keywords": keyword_score,
            "impact": impact_score,
            "wordCount": word_count,
            "matchedKeywords": matched_keywords,
            "actionVerbsCount": len(found_verbs),
            "metricsCount": len(metrics),
            "targetRole": target_role,
            "aiCritique": ai_critique,
            "llmMode": llm_mode,
        },
        missing_keywords=missing_keywords[:15],
        formatting_warnings=warnings,
        suggestions=suggestions,
        methodology=methodology,
    )
    db.add(rep)
    log_audit(db, user_id=user.id, action="positioning.ats_analyzed", resource_type="ats_report", resource_id=str(rep.id))
    db.commit()
    db.refresh(rep)
    return _report_to_dto(rep)
