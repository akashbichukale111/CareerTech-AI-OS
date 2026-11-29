from datetime import datetime, timezone
import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import (
    AssessmentSession,
    CareerMatch,
    CareerOccupation,
    CareerShortlist,
    LearningResource,
    Roadmap,
    RoadmapMilestone,
    SkillGap,
    User,
)
from app.schemas.clarity import (
    CareerDTO,
    CareerMatchDTO,
    CareerMatchesResponseDTO,
    CompetencyDTO,
    LearningRecommendationDTO,
    MatchedItemDTO,
    MilestoneDTO,
    MissingItemDTO,
    ProjectIdeaDTO,
    RoadmapDTO,
    RoadmapTaskDTO,
    SkillGapItemDTO,
    SkillGapReportDTO,
    SkillHistoryPointDTO,
    TransitionAnalysisDTO,
    TransitionStageDTO,
    UpdateMilestoneRequest,
)
from app.services.audit_service import log_audit
from app.services.profile_service import get_or_create_profile


def _occupation_to_dto(occ: CareerOccupation) -> CareerDTO:
    return CareerDTO(
        id=occ.slug,
        title=occ.title,
        category=occ.category,
        description=occ.description,
        responsibilities=occ.responsibilities or [],
        competencies=[CompetencyDTO(**c) for c in occ.competencies],
        education_requirements=occ.education_requirements or [],
        industries=occ.industries or [],
        industry_notes=occ.industry_notes,
    )


def list_careers(db: Session, category: str | None = None, q: str | None = None) -> list[CareerDTO]:
    rows = db.scalars(select(CareerOccupation).order_by(CareerOccupation.title)).all()
    out: list[CareerDTO] = []
    q_low = q.strip().lower() if q else None
    cat_low = category.strip().lower() if category else None
    for occ in rows:
        if cat_low and occ.category.lower() != cat_low:
            continue
        if q_low and q_low not in occ.title.lower() and q_low not in occ.description.lower() and q_low not in occ.category.lower():
            continue
        out.append(_occupation_to_dto(occ))
    return out


def get_career(db: Session, slug: str) -> CareerDTO:
    occ = db.scalar(select(CareerOccupation).where(CareerOccupation.slug == slug))
    if occ is None:
        raise AppError(404, "CAREER_NOT_FOUND", f"Career '{slug}' not found.")
    return _occupation_to_dto(occ)


def get_shortlisted_ids(db: Session, user: User) -> list[str]:
    rows = db.scalars(select(CareerShortlist).where(CareerShortlist.user_id == user.id)).all()
    return [r.career_slug for r in rows]


def add_to_shortlist(db: Session, user: User, career_slug: str) -> list[str]:
    get_career(db, career_slug)
    existing = db.scalar(
        select(CareerShortlist).where(CareerShortlist.user_id == user.id, CareerShortlist.career_slug == career_slug)
    )
    if existing is None:
        db.add(CareerShortlist(user_id=user.id, career_slug=career_slug))
        log_audit(db, user_id=user.id, action="career.shortlisted", resource_type="career", resource_id=career_slug)
        db.commit()
    return get_shortlisted_ids(db, user)


def remove_from_shortlist(db: Session, user: User, career_slug: str) -> list[str]:
    existing = db.scalar(
        select(CareerShortlist).where(CareerShortlist.user_id == user.id, CareerShortlist.career_slug == career_slug)
    )
    if existing is not None:
        db.delete(existing)
        db.commit()
    return get_shortlisted_ids(db, user)


def compute_career_matches(db: Session, user: User) -> CareerMatchesResponseDTO:
    profile = get_or_create_profile(db, user)
    skill_levels = {ps.skill.slug: ps.level for ps in profile.profile_skills}
    interest_affinities = {pi.interest.slug: pi.affinity / 5.0 for pi in profile.profile_interests}

    completed_sessions = db.scalars(
        select(AssessmentSession).where(
            AssessmentSession.user_id == user.id,
            AssessmentSession.status == "completed",
        )
    ).all()
    based_on_ids = [str(s.id) for s in completed_sessions]

    # Incorporate assessment dimension signals into interest & aptitude maps
    aptitude_signals: dict[str, float] = {}
    for sess in completed_sessions:
        if not sess.result:
            continue
        for dim in sess.result.dimensions:
            ratio = min(1.0, float(dim["value"]) / max(1.0, float(dim["max"])))
            key = dim["key"]
            if sess.assessment_type == "interest":
                interest_affinities[key] = max(interest_affinities.get(key, 0.0), ratio)
            elif sess.assessment_type == "aptitude":
                aptitude_signals[key] = max(aptitude_signals.get(key, 0.0), ratio)

    has_signal = bool(skill_levels) or bool(completed_sessions)
    occupations = db.scalars(select(CareerOccupation)).all()
    pref_industries = set(profile.preferences.get("industries", []) if profile.preferences else [])
    edu_text = (profile.education_level or "").lower()

    scored_rows: list[tuple[float, CareerOccupation, list[MatchedItemDTO], list[MissingItemDTO], str]] = []
    for occ in occupations:
        # 1. Skill compatibility (50% weight)
        comp_list = occ.competencies or []
        skill_score_acc = 0.0
        strengths: list[MatchedItemDTO] = []
        missing: list[MissingItemDTO] = []
        for comp in comp_list:
            cid = comp["id"]
            req = int(comp["requiredLevel"])
            cur = skill_levels.get(cid, 0)
            ratio = min(1.0, cur / max(1, req))
            skill_score_acc += ratio
            if cur >= req:
                strengths.append(MatchedItemDTO(name=comp["name"], detail=f"Level {cur}/{req} met"))
            elif cur >= max(1, req - 1):
                strengths.append(MatchedItemDTO(name=comp["name"], detail=f"Transferable (Level {cur}/{req})"))
            else:
                imp = comp.get("importance", "important")
                prio = "high" if imp == "core" else ("medium" if imp == "important" else "low")
                missing.append(MissingItemDTO(name=comp["name"], priority=prio))  # type: ignore[arg-type]
        skill_component = skill_score_acc / max(1, len(comp_list))

        # 2. Interest alignment (25% weight)
        int_weights = occ.interest_weights or {}
        if interest_affinities and int_weights:
            int_component = sum(interest_affinities.get(k, 0.3) * w for k, w in int_weights.items())
        else:
            int_component = 0.5

        # 3. Aptitude alignment (15% weight)
        apt_weights = occ.aptitude_weights or {}
        if aptitude_signals and apt_weights:
            apt_component = sum(aptitude_signals.get(k, 0.4) * w for k, w in apt_weights.items())
        else:
            apt_component = 0.5

        # 4. Education & preference alignment (10% weight)
        edu_match = 0.8 if any(tok in edu_text for tok in ("mca", "b.tech", "cs", "computer", "master")) else 0.55
        ind_overlap = 1.0 if (pref_industries & set(occ.industries or [])) else 0.6
        context_component = 0.5 * edu_match + 0.5 * ind_overlap

        total_score = round((0.50 * skill_component + 0.25 * int_component + 0.15 * apt_component + 0.10 * context_component) * 100, 1)

        strength_names = ", ".join(s.name for s in strengths[:2]) or "foundational profile"
        gap_names = ", ".join(m.name for m in missing[:2]) or "minor specialization depth"
        explanation = (
            f"Ranked using deterministic skill, interest, aptitude, and education weights. "
            f"Strongest alignment in {strength_names}; primary growth area in {gap_names}."
        )
        scored_rows.append((total_score, occ, strengths, missing, explanation))

    scored_rows.sort(key=lambda r: r[0], reverse=True)

    # Persist snapshot to career_matches
    for old in db.scalars(select(CareerMatch).where(CareerMatch.user_id == user.id)).all():
        db.delete(old)
    db.flush()

    matches_dto: list[CareerMatchDTO] = []
    now_iso = datetime.now(timezone.utc).isoformat()
    for rank, (score_val, occ, strengths, missing, explanation) in enumerate(scored_rows, start=1):
        final_score = score_val if has_signal else None
        db.add(
            CareerMatch(
                user_id=user.id,
                career_slug=occ.slug,
                rank=rank,
                score=final_score,
                explanation=explanation,
                strengths=[s.model_dump() for s in strengths],
                missing=[m.model_dump() for m in missing],
                based_on_assessment_ids=based_on_ids,
            )
        )
        matches_dto.append(
            CareerMatchDTO(
                career_id=occ.slug,
                rank=rank,
                title=occ.title,
                category=occ.category,
                summary=occ.description,
                score=final_score,
                explanation=explanation,
                strengths=strengths,
                missing=missing,
            )
        )

    db.commit()
    return CareerMatchesResponseDTO(
        generated_at=now_iso,
        based_on_assessment_ids=based_on_ids,
        matches=matches_dto,
    )


def get_skill_gaps(db: Session, user: User, career_id: str | None = None) -> SkillGapReportDTO:
    profile = get_or_create_profile(db, user)
    skill_levels = {ps.skill.slug: ps.level for ps in profile.profile_skills}

    target_slug = career_id
    if not target_slug:
        matches = compute_career_matches(db, user)
        if not matches.matches:
            raise AppError(404, "NO_CAREER_MATCH", "No career available to compare.")
        target_slug = matches.matches[0].career_id

    occ = db.scalar(select(CareerOccupation).where(CareerOccupation.slug == target_slug))
    if occ is None:
        raise AppError(404, "CAREER_NOT_FOUND", f"Career '{target_slug}' not found.")

    resources = db.scalars(select(LearningResource)).all()
    now_iso = datetime.now(timezone.utc).isoformat()

    # Clear previous gap rows for this user + career
    for old_gap in db.scalars(
        select(SkillGap).where(SkillGap.user_id == user.id, SkillGap.career_slug == occ.slug)
    ).all():
        db.delete(old_gap)
    db.flush()

    items: list[SkillGapItemDTO] = []
    for comp in occ.competencies or []:
        sid = comp["id"]
        cur = skill_levels.get(sid, 0)
        req = int(comp["requiredLevel"])
        deficit = req - cur
        if deficit >= 2 or (deficit == 1 and comp.get("importance") == "core"):
            prio = "high"
        elif deficit == 1:
            prio = "medium"
        else:
            prio = "low"

        matching_res = [r.slug for r in resources if sid in (r.skills or [])]
        history = [{"at": now_iso, "level": cur}]
        db.add(
            SkillGap(
                user_id=user.id,
                career_slug=occ.slug,
                skill_slug=sid,
                skill_name=comp["name"],
                category=occ.category,
                current_level=cur,
                required_level=req,
                priority=prio,
                history=history,
                resource_ids=matching_res,
            )
        )
        items.append(
            SkillGapItemDTO(
                skill_id=sid,
                name=comp["name"],
                category=occ.category,
                current_level=cur,
                required_level=req,
                priority=prio,  # type: ignore[arg-type]
                history=[SkillHistoryPointDTO(**h) for h in history],
                resource_ids=matching_res,
            )
        )

    db.commit()
    return SkillGapReportDTO(
        career_id=occ.slug,
        career_title=occ.title,
        generated_at=now_iso,
        items=items,
    )


def _roadmap_to_dto(rm: Roadmap) -> RoadmapDTO:
    return RoadmapDTO(
        id=str(rm.id),
        career_id=rm.career_slug,
        title=rm.title,
        created_at=rm.created_at.isoformat(),
        milestones=[
            MilestoneDTO(
                id=str(m.id),
                title=m.title,
                description=m.description,
                horizon=m.horizon,  # type: ignore[arg-type]
                target_label=m.target_label,
                status=m.status,  # type: ignore[arg-type]
                depends_on_milestone_id=str(m.depends_on_milestone_id) if m.depends_on_milestone_id else None,
                tasks=[RoadmapTaskDTO(**t) for t in m.tasks],
                projects=[ProjectIdeaDTO(**p) for p in m.projects] if m.projects else None,
            )
            for m in rm.milestones
        ],
    )


def list_roadmaps(db: Session, user: User) -> list[RoadmapDTO]:
    rms = db.scalars(select(Roadmap).where(Roadmap.user_id == user.id).order_by(desc(Roadmap.created_at))).all()
    return [_roadmap_to_dto(r) for r in rms]


def create_roadmap(db: Session, user: User, career_id: str) -> RoadmapDTO:
    occ = db.scalar(select(CareerOccupation).where(CareerOccupation.slug == career_id))
    if occ is None:
        raise AppError(404, "CAREER_NOT_FOUND", f"Career '{career_id}' not found.")

    gap_report = get_skill_gaps(db, user, career_id=career_id)
    high_gaps = [g for g in gap_report.items if g.priority == "high"]
    med_gaps = [g for g in gap_report.items if g.priority == "medium"]
    focus_short = high_gaps[0].name if high_gaps else (gap_report.items[0].name if gap_report.items else occ.title)
    focus_med = med_gaps[0].name if med_gaps else (high_gaps[1].name if len(high_gaps) > 1 else occ.title)

    rm = Roadmap(user_id=user.id, career_slug=occ.slug, title=f"{occ.title} Readiness Roadmap")
    db.add(rm)
    db.flush()

    m1 = RoadmapMilestone(
        roadmap_id=rm.id,
        order_index=0,
        title=f"Close core foundation gap: {focus_short}",
        description=f"Build hands-on proficiency in {focus_short} to meet baseline {occ.title} expectations.",
        horizon="short",
        target_label="Weeks 1–4",
        status="in_progress",
        tasks=[
            {"id": f"t-{uuid.uuid4().hex[:8]}", "title": f"Complete structured module on {focus_short}", "type": "learn", "done": False},
            {"id": f"t-{uuid.uuid4().hex[:8]}", "title": f"Solve 5 practical exercises in {focus_short}", "type": "practice", "done": False},
        ],
        projects=[
            {"id": f"p-{uuid.uuid4().hex[:8]}", "title": f"{focus_short} Mini-Lab", "description": f"Create a small, tested repository demonstrating {focus_short}."},
        ],
    )
    db.add(m1)
    db.flush()

    m2 = RoadmapMilestone(
        roadmap_id=rm.id,
        order_index=1,
        title=f"Applied {occ.title} Project & {focus_med}",
        description="Integrate multiple competencies into a production-style project with tests and documentation.",
        horizon="medium",
        target_label="Months 2–3",
        status="not_started",
        depends_on_milestone_id=m1.id,
        tasks=[
            {"id": f"t-{uuid.uuid4().hex[:8]}", "title": f"Deepen {focus_med} skills", "type": "learn", "done": False},
            {"id": f"t-{uuid.uuid4().hex[:8]}", "title": f"Ship end-to-end {occ.title} capstone project", "type": "project", "done": False},
        ],
        projects=[
            {"id": f"p-{uuid.uuid4().hex[:8]}", "title": f"{occ.title} Capstone", "description": "Build, test, and document an end-to-end solution aligned with industry responsibilities."},
        ],
    )
    db.add(m2)
    db.flush()

    m3 = RoadmapMilestone(
        roadmap_id=rm.id,
        order_index=2,
        title=f"Readiness & Transition for {occ.title}",
        description="Validate your portfolio, review skill progression, and prepare for real-world role evaluations.",
        horizon="long",
        target_label="Months 4–6",
        status="not_started",
        depends_on_milestone_id=m2.id,
        tasks=[
            {"id": f"t-{uuid.uuid4().hex[:8]}", "title": "Conduct self-audit and update skill levels", "type": "reflect", "done": False},
            {"id": f"t-{uuid.uuid4().hex[:8]}", "title": "Document architecture & trade-offs for your capstone", "type": "project", "done": False},
        ],
        projects=[],
    )
    db.add(m3)

    log_audit(db, user_id=user.id, action="roadmap.created", resource_type="roadmap", resource_id=str(rm.id), details={"career": occ.slug})
    db.commit()
    db.refresh(rm)
    return _roadmap_to_dto(rm)


def update_milestone(
    db: Session, user: User, roadmap_id: str, milestone_id: str, payload: UpdateMilestoneRequest
) -> MilestoneDTO:
    try:
        rm_uuid = uuid.UUID(roadmap_id)
        ms_uuid = uuid.UUID(milestone_id)
    except ValueError:
        raise AppError(404, "MILESTONE_NOT_FOUND", "Roadmap or milestone not found.")

    rm = db.scalar(select(Roadmap).where(Roadmap.id == rm_uuid, Roadmap.user_id == user.id))
    if rm is None:
        raise AppError(404, "ROADMAP_NOT_FOUND", "Roadmap not found.")

    ms = db.scalar(select(RoadmapMilestone).where(RoadmapMilestone.id == ms_uuid, RoadmapMilestone.roadmap_id == rm.id))
    if ms is None:
        raise AppError(404, "MILESTONE_NOT_FOUND", "Milestone not found.")

    if payload.tasks is not None:
        updates = {t.id: t.done for t in payload.tasks}
        new_tasks = []
        for t in ms.tasks:
            t_copy = dict(t)
            if t_copy["id"] in updates:
                t_copy["done"] = updates[t_copy["id"]]
            new_tasks.append(t_copy)
        ms.tasks = new_tasks

    if payload.status is not None:
        ms.status = payload.status

    db.commit()
    db.refresh(ms)
    return MilestoneDTO(
        id=str(ms.id),
        title=ms.title,
        description=ms.description,
        horizon=ms.horizon,  # type: ignore[arg-type]
        target_label=ms.target_label,
        status=ms.status,  # type: ignore[arg-type]
        depends_on_milestone_id=str(ms.depends_on_milestone_id) if ms.depends_on_milestone_id else None,
        tasks=[RoadmapTaskDTO(**t) for t in ms.tasks],
        projects=[ProjectIdeaDTO(**p) for p in ms.projects] if ms.projects else None,
    )


def get_learning_recommendations(db: Session, user: User) -> list[LearningRecommendationDTO]:
    resources = db.scalars(select(LearningResource)).all()
    try:
        gaps = get_skill_gaps(db, user)
        gap_map = {g.skill_id: g for g in gaps.items if g.current_level < g.required_level}
    except AppError:
        gap_map = {}

    scored: list[tuple[int, LearningResource, str | None]] = []
    for res in resources:
        matched_gaps = [gap_map[s] for s in (res.skills or []) if s in gap_map]
        prio_score = sum(3 if g.priority == "high" else (2 if g.priority == "medium" else 1) for g in matched_gaps)
        reason = None
        if matched_gaps:
            names = ", ".join(g.name for g in matched_gaps[:2])
            reason = f"Closes your {matched_gaps[0].priority}-priority gap in {names}."
        scored.append((prio_score, res, reason))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [
        LearningRecommendationDTO(
            id=r.slug,
            kind=r.kind,  # type: ignore[arg-type]
            title=r.title,
            provider=r.provider,
            description=r.description,
            url=r.url,
            skills=r.skills or [],
            level=r.level,  # type: ignore[arg-type]
            duration_label=r.duration_label,
            reason=reason,
        )
        for _, r, reason in scored
    ]


def analyze_transition(db: Session, user: User, target_career_id: str) -> TransitionAnalysisDTO:
    profile = get_or_create_profile(db, user)
    occ = db.scalar(select(CareerOccupation).where(CareerOccupation.slug == target_career_id))
    if occ is None:
        raise AppError(404, "CAREER_NOT_FOUND", f"Career '{target_career_id}' not found.")

    gap_report = get_skill_gaps(db, user, career_id=target_career_id)
    transferable = [
        f"{g.name} (Level {g.current_level}/{g.required_level})"
        for g in gap_report.items
        if g.current_level >= max(1, g.required_level - 1)
    ]
    missing_gaps = [g for g in gap_report.items if g.current_level < g.required_level]

    stages = [
        TransitionStageDTO(
            stage=1,
            title="Leverage Transferable Strengths",
            focus="Bridge your current role experience into the target domain.",
            actions=[
                f"Highlight transferable competencies: {', '.join(transferable[:3]) or 'core engineering habits'}.",
                "Map past deliverables to target role responsibilities.",
            ],
        ),
        TransitionStageDTO(
            stage=2,
            title="Close High-Priority Skill Gaps",
            focus="Targeted upskilling on core missing competencies.",
            actions=[
                f"Prioritize: {', '.join(g.name for g in missing_gaps[:3]) or 'advanced specialization'}.",
                "Complete 1–2 focused learning resources and practice exercises.",
            ],
        ),
        TransitionStageDTO(
            stage=3,
            title="Build Proof-of-Work & Transition",
            focus="Demonstrate readiness with a verifiable capstone.",
            actions=[
                f"Ship a portfolio project aligned with {occ.title}.",
                "Generate and track your Career Roadmap milestones.",
            ],
        ),
    ]

    return TransitionAnalysisDTO(
        current_role=profile.current_role_title or "Current Background",
        target_career_id=occ.slug,
        target_career_title=occ.title,
        transferable_skills=transferable,
        missing_gaps=missing_gaps,
        stages=stages,
    )
