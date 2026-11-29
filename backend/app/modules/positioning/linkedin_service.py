import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.positioning.models import LinkedInDraft
from app.modules.positioning.schemas import LinkedInAnalyzeRequest, LinkedInDraftDTO, UpdateLinkedInDraftRequest
from app.services.audit_service import log_audit
from app.services.profile_service import build_profile_dto


def _draft_to_dto(d: LinkedInDraft) -> LinkedInDraftDTO:
    return LinkedInDraftDTO(
        id=str(d.id),
        target_role=d.target_role,
        headline=d.headline,
        about_section=d.about_section,
        experience_bullets=d.experience_bullets,
        suggested_keywords=d.suggested_keywords,
        branding_narrative=d.branding_narrative,
        analysis_feedback=d.analysis_feedback,
        approved=d.approved,
        updated_at=d.updated_at.isoformat(),
    )


def analyze_and_create_draft(db: Session, user: User, payload: LinkedInAnalyzeRequest) -> LinkedInDraftDTO:
    profile = build_profile_dto(db, user)
    skill_names = [s.name for s in profile.skills[:6]]
    skills_line = ", ".join(skill_names) if skill_names else "Software Engineering & Problem Solving"

    headline = f"{profile.display_name} | {payload.target_role} | {' · '.join(skill_names[:3]) or 'Building Reliable Systems'}"
    about = (
        f"I am a {profile.current_status or 'technology professional'} focused on {payload.target_role}. "
        f"With hands-on experience in {skills_line}, I build practical, well-tested solutions and continuously bridge "
        f"real-world engineering with clear user impact."
    )
    bullets = [
        f"Applied {skill_names[0] if skill_names else 'core engineering'} to deliver structured, tested modules.",
        f"Collaborated across design and engineering to turn requirements into measurable outcomes.",
    ]
    narrative = (
        f"Positioning Narrative for {profile.display_name}: Focus on {payload.target_role} by leading with "
        f"verified projects in {skills_line}."
    )
    feedback = {
        "headlineLengthOk": len(headline) <= 220,
        "hasTargetRoleInHeadline": payload.target_role.lower() in (payload.current_headline or "").lower(),
        "aboutWordCount": len((payload.current_about or "").split()),
        "guidance": "Copy and paste approved drafts directly into your LinkedIn profile. CareerTech AI OS never requests your LinkedIn password.",
    }

    draft = LinkedInDraft(
        user_id=user.id,
        target_role=payload.target_role.strip(),
        headline=headline[:260],
        about_section=about,
        experience_bullets=bullets,
        suggested_keywords=skill_names + [payload.target_role],
        branding_narrative=narrative,
        analysis_feedback=feedback,
        approved=False,
    )
    db.add(draft)
    log_audit(db, user_id=user.id, action="positioning.linkedin_draft_created", resource_type="linkedin_draft", resource_id=str(draft.id))
    db.commit()
    db.refresh(draft)
    return _draft_to_dto(draft)


def list_linkedin_drafts(db: Session, user: User) -> list[LinkedInDraftDTO]:
    rows = db.scalars(select(LinkedInDraft).where(LinkedInDraft.user_id == user.id).order_by(desc(LinkedInDraft.updated_at))).all()
    return [_draft_to_dto(d) for d in rows]


def update_linkedin_draft(db: Session, user: User, draft_id: str, payload: UpdateLinkedInDraftRequest) -> LinkedInDraftDTO:
    try:
        did = uuid.UUID(draft_id)
    except ValueError:
        raise AppError(404, "DRAFT_NOT_FOUND", "LinkedIn draft not found.")
    draft = db.scalar(select(LinkedInDraft).where(LinkedInDraft.id == did, LinkedInDraft.user_id == user.id))
    if draft is None:
        raise AppError(404, "DRAFT_NOT_FOUND", "LinkedIn draft not found.")

    if payload.headline is not None:
        draft.headline = payload.headline.strip()
    if payload.about_section is not None:
        draft.about_section = payload.about_section.strip()
    if payload.experience_bullets is not None:
        draft.experience_bullets = payload.experience_bullets
    if payload.branding_narrative is not None:
        draft.branding_narrative = payload.branding_narrative.strip()
    if payload.approved is not None:
        draft.approved = payload.approved

    db.commit()
    db.refresh(draft)
    return _draft_to_dto(draft)
