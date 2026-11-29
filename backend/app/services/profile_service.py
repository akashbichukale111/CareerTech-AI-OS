import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import (
    AIAgentRun,
    AssessmentSession,
    CareerProfile,
    Interest,
    ProfileInterest,
    ProfileSkill,
    Roadmap,
    Skill,
    User,
)
from app.schemas.clarity import (
    ActivityItemDTO,
    AssessmentSummaryDTO,
    ClarityProfileDTO,
    CurrentRoleDTO,
    MissingProfileFieldDTO,
    ProfileCompletionDTO,
    ProfileSkillDTO,
    UpdateProfileRequest,
)
from app.services.audit_service import log_audit
from app.services.memory_service import upsert_memory


def get_or_create_profile(db: Session, user: User) -> CareerProfile:
    profile = db.scalar(select(CareerProfile).where(CareerProfile.user_id == user.id))
    if profile is None:
        profile = CareerProfile(
            user_id=user.id,
            tenant_id=user.tenant_id,
            display_name=user.email.split("@")[0].replace(".", " ").title(),
            preferences={},
        )
        db.add(profile)
        db.flush()
    return profile


def build_profile_dto(db: Session, user: User) -> ClarityProfileDTO:
    profile = get_or_create_profile(db, user)
    skills_dtos = [
        ProfileSkillDTO(
            id=ps.skill.slug,
            name=ps.skill.name,
            level=ps.level,
            source=ps.source,  # type: ignore[arg-type]
        )
        for ps in profile.profile_skills
    ]
    interests_list = [pi.interest.slug for pi in profile.profile_interests]

    sessions = db.scalars(
        select(AssessmentSession)
        .where(AssessmentSession.user_id == user.id)
        .order_by(desc(AssessmentSession.updated_at))
    ).all()

    assessment_summaries: list[AssessmentSummaryDTO] = []
    for sess in sessions:
        total_q = len(sess.template.questions) if sess.template else 0
        assessment_summaries.append(
            AssessmentSummaryDTO(
                id=str(sess.id),
                type=sess.assessment_type,  # type: ignore[arg-type]
                status=sess.status,  # type: ignore[arg-type]
                answered=len(sess.responses),
                total=total_q,
                updated_at=sess.updated_at.isoformat(),
                submitted_at=sess.submitted_at.isoformat() if sess.submitted_at else None,
            )
        )

    missing: list[MissingProfileFieldDTO] = []
    checks = [
        ("headline", "Add a career headline", bool(profile.headline)),
        ("educationLevel", "Add your education level", bool(profile.education_level)),
        ("currentStatus", "Select your current career status", bool(profile.current_status)),
        ("targetRole", "Set your target role", bool(profile.target_role)),
        ("skills", "Add at least 3 skills", len(skills_dtos) >= 3),
        ("assessment", "Complete at least 1 assessment", any(s.status == "completed" for s in sessions)),
    ]
    completed_count = sum(1 for _, _, ok in checks if ok)
    for key, label, ok in checks:
        if not ok:
            missing.append(MissingProfileFieldDTO(key=key, label=label))
    percent = round((completed_count / len(checks)) * 100)

    activities: list[ActivityItemDTO] = []
    for sess in sessions[:5]:
        activities.append(
            ActivityItemDTO(
                id=f"act-assess-{sess.id}",
                kind="assessment",
                title=f"{sess.assessment_type.title()} assessment ({sess.status.replace('_', ' ')})",
                at=sess.updated_at.isoformat(),
            )
        )
    roadmaps = db.scalars(select(Roadmap).where(Roadmap.user_id == user.id).order_by(desc(Roadmap.updated_at))).all()
    for rm in roadmaps[:3]:
        activities.append(
            ActivityItemDTO(
                id=f"act-rm-{rm.id}",
                kind="roadmap",
                title=f"Roadmap: {rm.title}",
                at=rm.updated_at.isoformat(),
            )
        )
    runs = db.scalars(select(AIAgentRun).where(AIAgentRun.user_id == user.id).order_by(desc(AIAgentRun.created_at))).all()
    for run in runs[:3]:
        activities.append(
            ActivityItemDTO(
                id=f"act-run-{run.id}",
                kind="copilot",
                title=f"AI Copilot ({run.agent_name}) — {run.status}",
                at=run.created_at.isoformat(),
            )
        )
    activities.sort(key=lambda a: a.at, reverse=True)

    current_role = None
    if profile.current_role_title:
        current_role = CurrentRoleDTO(
            title=profile.current_role_title,
            industry=profile.current_role_industry,
            years_experience=profile.years_experience,
            skills=skills_dtos,
        )

    return ClarityProfileDTO(
        id=str(profile.id),
        display_name=profile.display_name,
        verified_email=user.email if user.email_verified_at else None,
        headline=profile.headline,
        mobile_number=profile.mobile_number,
        avatar_url=profile.avatar_url,
        date_of_birth=profile.date_of_birth,
        education_level=profile.education_level,
        institution=profile.institution,
        graduation_year=profile.graduation_year,
        current_status=profile.current_status,
        target_role=profile.target_role,
        location=profile.location,
        guardian_consent=profile.guardian_consent,
        onboarding_completed=profile.onboarding_completed,
        interests=interests_list,
        preferences=profile.preferences or {},
        completion=ProfileCompletionDTO(percent=percent, missing=missing),
        skills=skills_dtos,
        current_role=current_role,
        assessments=assessment_summaries,
        activities=activities[:10],
    )


def update_profile(db: Session, user: User, payload: UpdateProfileRequest) -> ClarityProfileDTO:
    profile = get_or_create_profile(db, user)
    if payload.display_name is not None:
        profile.display_name = payload.display_name.strip()
    if payload.headline is not None:
        profile.headline = payload.headline.strip() or None
    if payload.mobile_number is not None:
        profile.mobile_number = payload.mobile_number.strip() or None
    if payload.avatar_url is not None:
        profile.avatar_url = payload.avatar_url.strip() or None
    if payload.date_of_birth is not None:
        profile.date_of_birth = payload.date_of_birth.strip() or None
    if payload.education_level is not None:
        profile.education_level = payload.education_level.strip() or None
    if payload.institution is not None:
        profile.institution = payload.institution.strip() or None
    if payload.graduation_year is not None:
        profile.graduation_year = payload.graduation_year
    if payload.current_status is not None:
        profile.current_status = payload.current_status.strip() or None
    if payload.target_role is not None:
        profile.target_role = payload.target_role.strip() or None
    if payload.location is not None:
        profile.location = payload.location.strip() or None
    if payload.current_role_title is not None:
        profile.current_role_title = payload.current_role_title.strip() or None
    if payload.current_role_industry is not None:
        profile.current_role_industry = payload.current_role_industry.strip() or None
    if payload.years_experience is not None:
        profile.years_experience = payload.years_experience
    if payload.guardian_consent is not None:
        profile.guardian_consent = payload.guardian_consent
    if payload.onboarding_completed is not None:
        profile.onboarding_completed = payload.onboarding_completed
    if payload.preferences is not None:
        profile.preferences = payload.preferences

    if payload.skills is not None:
        existing = {ps.skill.slug: ps for ps in profile.profile_skills}
        for sk_in in payload.skills:
            skill_row = db.scalar(select(Skill).where(Skill.slug == sk_in.id))
            if skill_row is None:
                raise AppError(422, "UNKNOWN_SKILL", f"Unknown skill '{sk_in.id}'")
            if sk_in.id in existing:
                existing[sk_in.id].level = sk_in.level
                existing[sk_in.id].source = sk_in.source
            else:
                db.add(
                    ProfileSkill(
                        profile_id=profile.id,
                        skill_id=skill_row.id,
                        level=sk_in.level,
                        source=sk_in.source,
                    )
                )

    if payload.interests is not None:
        for old_pi in list(profile.profile_interests):
            db.delete(old_pi)
        db.flush()
        for islg in payload.interests:
            interest_row = db.scalar(select(Interest).where(Interest.slug == islg))
            if interest_row:
                db.add(ProfileInterest(profile_id=profile.id, interest_id=interest_row.id, affinity=4))

    log_audit(db, user_id=user.id, action="profile.updated", resource_type="career_profile", resource_id=str(profile.id))
    db.commit()
    db.refresh(profile)
    if profile.target_role:
        upsert_memory(db, user, category="goal", memory_key="Target Role", memory_value=profile.target_role, source="auto_captured")
    if profile.location:
        upsert_memory(db, user, category="preference", memory_key="Preferred Location", memory_value=profile.location, source="auto_captured")
    if profile.current_status:
        upsert_memory(db, user, category="skill_context", memory_key="Career Stage", memory_value=profile.current_status, source="auto_captured")
    return build_profile_dto(db, user)


def delete_user_account_and_data(db: Session, user: User) -> None:
    uid = user.id
    log_audit(db, user_id=None, action="user.data_deleted", resource_type="user", resource_id=str(uid))
    db.delete(user)
    db.commit()
