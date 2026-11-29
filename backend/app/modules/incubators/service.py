import csv
import io
import re
import uuid
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Tenant, User
from app.modules.incubators.catalog import (
    APPLICATION_STATUSES,
    CAPABILITY_DOMAINS,
    INCUBATOR_ROLES,
    INCUBATOR_TYPES,
    MENTOR_EXPERTISE,
    METRIC_DEFINITIONS,
    PITCH_DECK_SECTIONS,
    SETUP_WIZARD_STEPS,
)
from app.modules.incubators.models import (
    IncubationProgram,
    IncubatorAuditEvent,
    IncubatorCohort,
    IncubatorMembership,
    IncubatorOrg,
    MentorProfile,
    MentorshipSession,
    ProductMilestone,
    StartupApplication,
    StartupCapability,
    StartupProfile,
    ValidationExperiment,
)
from app.modules.incubators.schemas import (
    ApplicationReviewRequest,
    ApplicationSubmitRequest,
    CapabilityUpsertRequest,
    CohortCreateRequest,
    ExperimentCreateRequest,
    IncubatorRegisterRequest,
    IncubatorSetupUpdateRequest,
    MentorCreateRequest,
    MentorshipRequestCreate,
    MilestoneCreateRequest,
    ProgramCreateRequest,
    StaffInviteRequest,
    StartupFundingUpdateRequest,
)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
ADMIN_ROLES = {"platform_super_admin", "incubator_owner", "incubator_admin"}
MANAGER_ROLES = ADMIN_ROLES | {"program_manager"}
REVIEWER_ROLES = MANAGER_ROLES | {"selection_reviewer"}


def _parse_uuid(value: str | None, field: str = "id") -> uuid.UUID | None:
    if not value:
        return None
    try:
        return uuid.UUID(str(value))
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid {field}")


def _slugify(text: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60] or "incubator"
    return f"{base}-{uuid.uuid4().hex[:6]}"


def _sanitize_csv_cell(val: object) -> str:
    s = str(val or "")
    if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + s
    return s


def _audit(
    db: Session,
    incubator_id: uuid.UUID,
    actor_user_id: uuid.UUID | None,
    action: str,
    resource_type: str = "incubator",
    resource_id: str = "",
    details: dict | None = None,
) -> None:
    db.add(
        IncubatorAuditEvent(
            incubator_id=incubator_id,
            actor_user_id=actor_user_id,
            action=action,
            resource_type=resource_type,
            resource_id=str(resource_id),
            details_json=details or {},
        )
    )


def _require_membership(
    db: Session,
    user: User,
    incubator_id: str,
    allowed_roles: set[str] | None = None,
) -> tuple[IncubatorOrg, IncubatorMembership]:
    iid = _parse_uuid(incubator_id, "incubator_id")
    inc = db.scalar(select(IncubatorOrg).where(IncubatorOrg.id == iid))
    if not inc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied for this incubator")
    mem = db.scalar(
        select(IncubatorMembership).where(
            IncubatorMembership.incubator_id == inc.id,
            IncubatorMembership.user_id == user.id,
            IncubatorMembership.status == "active",
        )
    )
    if not mem:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied for this incubator")
    if allowed_roles and mem.role not in allowed_roles:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient incubator role permissions")
    return inc, mem


def list_catalog() -> dict:
    return {
        "incubatorTypes": INCUBATOR_TYPES,
        "roles": INCUBATOR_ROLES,
        "capabilityDomains": CAPABILITY_DOMAINS,
        "mentorExpertise": MENTOR_EXPERTISE,
        "applicationStatuses": APPLICATION_STATUSES,
        "pitchDeckSections": PITCH_DECK_SECTIONS,
        "setupSteps": SETUP_WIZARD_STEPS,
        "metricDefinitions": METRIC_DEFINITIONS,
    }


def list_my_incubators(db: Session, user: User) -> list[dict]:
    mems = db.scalars(
        select(IncubatorMembership).where(
            IncubatorMembership.user_id == user.id,
            IncubatorMembership.status == "active",
        )
    ).all()
    if not mems:
        return []
    incs = {i.id: i for i in db.scalars(select(IncubatorOrg).where(IncubatorOrg.id.in_([m.incubator_id for m in mems]))).all()}
    out = []
    for m in mems:
        inc = incs.get(m.incubator_id)
        if not inc:
            continue
        out.append(
            {
                "id": str(inc.id),
                "tenantId": str(inc.tenant_id),
                "name": inc.name,
                "slug": inc.slug,
                "orgType": inc.org_type,
                "setupStep": inc.setup_step,
                "setupCompleted": inc.setup_completed,
                "myRole": m.role,
            }
        )
    return out


def register_incubator(db: Session, user: User, payload: IncubatorRegisterRequest) -> dict:
    if not EMAIL_RE.match(payload.official_email.strip()):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid official email")
    slug = _slugify(payload.name)
    tenant = Tenant(name=payload.name.strip(), slug=slug, plan="b2b_incubator")
    db.add(tenant)
    db.flush()

    inc = IncubatorOrg(
        tenant_id=tenant.id,
        name=payload.name.strip(),
        slug=slug,
        org_type=payload.org_type.strip(),
        official_email=payload.official_email.strip().lower(),
        website=payload.website.strip(),
        operating_location=payload.operating_location.strip(),
        sector_focus=payload.sector_focus,
        capacity=payload.capacity,
        contact_person=user.profile.display_name if user.profile and user.profile.display_name else user.email,
        setup_step=2,
        setup_completed=False,
    )
    db.add(inc)
    db.flush()
    db.add(IncubatorMembership(incubator_id=inc.id, user_id=user.id, role="incubator_admin", status="active"))
    _audit(db, inc.id, user.id, "incubator_registered", "incubator", str(inc.id))
    db.commit()
    return get_dashboard(db, user, str(inc.id))


def update_setup(db: Session, user: User, incubator_id: str, payload: IncubatorSetupUpdateRequest) -> dict:
    inc, _ = _require_membership(db, user, incubator_id, MANAGER_ROLES)
    inc.setup_step = payload.setup_step
    inc.setup_completed = payload.setup_completed
    _audit(db, inc.id, user.id, "setup_updated", "incubator", str(inc.id), {"step": payload.setup_step})
    db.commit()
    return get_dashboard(db, user, incubator_id)


def invite_staff(db: Session, user: User, incubator_id: str, payload: StaffInviteRequest) -> dict:
    inc, _ = _require_membership(db, user, incubator_id, ADMIN_ROLES)
    valid_roles = {r["key"] for r in INCUBATOR_ROLES} - {"platform_super_admin"}
    if payload.role not in valid_roles:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid incubator role")
    target = db.scalar(select(User).where(User.email == payload.email.strip().lower()))
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User must register on CareerTech first")
    mem = db.scalar(
        select(IncubatorMembership).where(
            IncubatorMembership.incubator_id == inc.id,
            IncubatorMembership.user_id == target.id,
        )
    )
    if mem:
        mem.role = payload.role
        mem.status = "active"
    else:
        mem = IncubatorMembership(incubator_id=inc.id, user_id=target.id, role=payload.role, status="active")
        db.add(mem)
    _audit(db, inc.id, user.id, "staff_role_assigned", "membership", str(target.id), {"role": payload.role})
    db.commit()
    return {"userId": str(target.id), "email": target.email, "role": mem.role}


def create_program(db: Session, user: User, incubator_id: str, payload: ProgramCreateRequest) -> dict:
    inc, _ = _require_membership(db, user, incubator_id, MANAGER_ROLES)
    prog = IncubationProgram(
        incubator_id=inc.id,
        name=payload.name.strip(),
        description=payload.description.strip(),
        focus_sectors=payload.focus_sectors,
        eligibility=payload.eligibility.strip(),
        duration_weeks=payload.duration_weeks,
    )
    db.add(prog)
    _audit(db, inc.id, user.id, "program_created", "program", prog.name)
    db.commit()
    db.refresh(prog)
    return {"id": str(prog.id), "name": prog.name, "durationWeeks": prog.duration_weeks}


def create_cohort(db: Session, user: User, incubator_id: str, payload: CohortCreateRequest) -> dict:
    inc, _ = _require_membership(db, user, incubator_id, MANAGER_ROLES)
    prog_id = _parse_uuid(payload.program_id, "program_id")
    cohort = IncubatorCohort(
        incubator_id=inc.id,
        program_id=prog_id,
        name=payload.name.strip(),
        start_date=payload.start_date.strip(),
        end_date=payload.end_date.strip(),
    )
    db.add(cohort)
    _audit(db, inc.id, user.id, "cohort_created", "cohort", cohort.name)
    db.commit()
    db.refresh(cohort)
    return {"id": str(cohort.id), "name": cohort.name, "status": cohort.status}


def submit_application(db: Session, user: User, incubator_id: str, payload: ApplicationSubmitRequest) -> dict:
    iid = _parse_uuid(incubator_id, "incubator_id")
    inc = db.scalar(select(IncubatorOrg).where(IncubatorOrg.id == iid))
    if not inc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incubator not found")

    prog_id = _parse_uuid(payload.program_id, "program_id")
    app_row = StartupApplication(
        incubator_id=inc.id,
        program_id=prog_id,
        applicant_user_id=user.id,
        startup_name=payload.startup_name.strip(),
        founder_name=payload.founder_name.strip(),
        founder_email=payload.founder_email.strip().lower(),
        problem_statement=payload.problem_statement.strip(),
        proposed_solution=payload.proposed_solution.strip(),
        target_customers=payload.target_customers.strip(),
        industry=payload.industry.strip(),
        startup_stage=payload.startup_stage.strip(),
        business_model=payload.business_model.strip(),
        validation_evidence=payload.validation_evidence.strip(),
        status="submitted",
    )
    db.add(app_row)
    _audit(db, inc.id, user.id, "application_submitted", "application", app_row.startup_name)
    db.commit()
    db.refresh(app_row)
    return {"id": str(app_row.id), "startupName": app_row.startup_name, "status": app_row.status}


def review_application(
    db: Session,
    user: User,
    incubator_id: str,
    application_id: str,
    payload: ApplicationReviewRequest,
) -> dict:
    inc, _ = _require_membership(db, user, incubator_id, REVIEWER_ROLES)
    if payload.status not in APPLICATION_STATUSES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid application status")
    aid = _parse_uuid(application_id, "application_id")
    app_row = db.scalar(
        select(StartupApplication).where(
            StartupApplication.id == aid,
            StartupApplication.incubator_id == inc.id,
        )
    )
    if not app_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    app_row.status = payload.status
    app_row.review_notes = payload.review_notes.strip()
    startup_id = None

    if payload.status == "accepted":
        cohort_id = _parse_uuid(payload.cohort_id, "cohort_id")
        if not cohort_id:
            first_cohort = db.scalar(select(IncubatorCohort).where(IncubatorCohort.incubator_id == inc.id))
            cohort_id = first_cohort.id if first_cohort else None
        existing_startup = db.scalar(
            select(StartupProfile).where(
                StartupProfile.incubator_id == inc.id,
                StartupProfile.name == app_row.startup_name,
            )
        )
        if not existing_startup:
            st = StartupProfile(
                incubator_id=inc.id,
                cohort_id=cohort_id,
                founder_user_id=app_row.applicant_user_id,
                name=app_row.startup_name,
                industry=app_row.industry,
                stage=app_row.startup_stage,
                problem_statement=app_row.problem_statement,
                value_proposition=app_row.proposed_solution,
            )
            db.add(st)
            db.flush()
            startup_id = str(st.id)
        else:
            startup_id = str(existing_startup.id)

        if app_row.applicant_user_id:
            mem = db.scalar(
                select(IncubatorMembership).where(
                    IncubatorMembership.incubator_id == inc.id,
                    IncubatorMembership.user_id == app_row.applicant_user_id,
                )
            )
            if not mem:
                db.add(
                    IncubatorMembership(
                        incubator_id=inc.id,
                        user_id=app_row.applicant_user_id,
                        role="founder",
                        status="active",
                    )
                )

    _audit(db, inc.id, user.id, "application_reviewed", "application", str(app_row.id), {"status": payload.status})
    db.commit()
    return {"id": str(app_row.id), "status": app_row.status, "startupId": startup_id}


def _require_startup_access(db: Session, user: User, inc: IncubatorOrg, mem: IncubatorMembership, startup_id: str) -> StartupProfile:
    sid = _parse_uuid(startup_id, "startup_id")
    st = db.scalar(select(StartupProfile).where(StartupProfile.id == sid, StartupProfile.incubator_id == inc.id))
    if not st:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup not found")
    if mem.role in {"founder", "co_founder", "startup_member"} and st.founder_user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot access another founder's confidential startup")
    return st


def upsert_capability(db: Session, user: User, incubator_id: str, payload: CapabilityUpsertRequest) -> dict:
    inc, mem = _require_membership(db, user, incubator_id)
    st = _require_startup_access(db, user, inc, mem, payload.startup_id)
    if payload.verified and mem.role not in (MANAGER_ROLES | {"mentor"}):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only mentors or program managers can verify capabilities")

    cap = StartupCapability(
        incubator_id=inc.id,
        startup_id=st.id,
        domain=payload.domain,
        capability_name=payload.capability_name.strip(),
        proficiency=payload.proficiency,
        evidence=payload.evidence.strip(),
        verified=payload.verified,
    )
    db.add(cap)
    db.commit()
    db.refresh(cap)
    return {
        "id": str(cap.id),
        "domain": cap.domain,
        "capabilityName": cap.capability_name,
        "proficiency": cap.proficiency,
        "verified": cap.verified,
    }


def add_experiment(db: Session, user: User, incubator_id: str, payload: ExperimentCreateRequest) -> dict:
    inc, mem = _require_membership(db, user, incubator_id)
    st = _require_startup_access(db, user, inc, mem, payload.startup_id)
    exp = ValidationExperiment(
        incubator_id=inc.id,
        startup_id=st.id,
        hypothesis=payload.hypothesis.strip(),
        validation_method=payload.validation_method.strip(),
        evidence=payload.evidence.strip(),
        findings=payload.findings.strip(),
        confidence_level=payload.confidence_level,
        status=payload.status,
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)
    return {"id": str(exp.id), "hypothesis": exp.hypothesis, "status": exp.status}


def add_milestone(db: Session, user: User, incubator_id: str, payload: MilestoneCreateRequest) -> dict:
    inc, mem = _require_membership(db, user, incubator_id)
    st = _require_startup_access(db, user, inc, mem, payload.startup_id)
    ms = ProductMilestone(
        incubator_id=inc.id,
        startup_id=st.id,
        title=payload.title.strip(),
        phase=payload.phase.strip(),
        owner=payload.owner.strip(),
        target_date=payload.target_date.strip(),
    )
    db.add(ms)
    db.commit()
    db.refresh(ms)
    return {"id": str(ms.id), "title": ms.title, "phase": ms.phase, "status": ms.status}


def add_mentor(db: Session, user: User, incubator_id: str, payload: MentorCreateRequest) -> dict:
    inc, _ = _require_membership(db, user, incubator_id, MANAGER_ROLES)
    linked = db.scalar(select(User).where(User.email == payload.email.strip().lower())) if payload.email else None
    if linked:
        mem = db.scalar(
            select(IncubatorMembership).where(
                IncubatorMembership.incubator_id == inc.id,
                IncubatorMembership.user_id == linked.id,
            )
        )
        if not mem:
            db.add(IncubatorMembership(incubator_id=inc.id, user_id=linked.id, role="mentor", status="active"))
    mentor = MentorProfile(
        incubator_id=inc.id,
        user_id=linked.id if linked else None,
        name=payload.name.strip(),
        expertise_categories=payload.expertise_categories,
        industry=payload.industry.strip(),
        availability=payload.availability.strip(),
        bio=payload.bio.strip(),
    )
    db.add(mentor)
    db.commit()
    db.refresh(mentor)
    return {"id": str(mentor.id), "name": mentor.name, "expertiseCategories": mentor.expertise_categories}


def request_mentorship(db: Session, user: User, incubator_id: str, payload: MentorshipRequestCreate) -> dict:
    inc, mem = _require_membership(db, user, incubator_id)
    st = _require_startup_access(db, user, inc, mem, payload.startup_id)
    mid = _parse_uuid(payload.mentor_id, "mentor_id")
    mentor = db.scalar(select(MentorProfile).where(MentorProfile.id == mid, MentorProfile.incubator_id == inc.id))
    if not mentor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Mentor not found")
    sess = MentorshipSession(
        incubator_id=inc.id,
        startup_id=st.id,
        mentor_id=mentor.id,
        topic=payload.topic.strip(),
        scheduled_date=payload.scheduled_date.strip(),
        status="requested",
        action_items=payload.action_items,
    )
    db.add(sess)
    db.commit()
    db.refresh(sess)
    return {"id": str(sess.id), "topic": sess.topic, "status": sess.status}


def update_startup_funding(
    db: Session,
    user: User,
    incubator_id: str,
    startup_id: str,
    payload: StartupFundingUpdateRequest,
) -> dict:
    inc, mem = _require_membership(db, user, incubator_id)
    st = _require_startup_access(db, user, inc, mem, startup_id)
    if payload.mvp_status is not None:
        st.mvp_status = payload.mvp_status
    if payload.mvp_completion_pct is not None:
        st.mvp_completion_pct = payload.mvp_completion_pct
    if payload.funding_readiness_pct is not None:
        st.funding_readiness_pct = payload.funding_readiness_pct
    if payload.pitch_deck_sections is not None:
        st.pitch_deck_sections = payload.pitch_deck_sections
    db.commit()
    return {
        "id": str(st.id),
        "mvpStatus": st.mvp_status,
        "mvpCompletionPct": st.mvp_completion_pct,
        "fundingReadinessPct": st.funding_readiness_pct,
    }


def export_report_csv(db: Session, user: User, incubator_id: str) -> str:
    inc, _ = _require_membership(db, user, incubator_id, MANAGER_ROLES)
    startups = db.scalars(select(StartupProfile).where(StartupProfile.incubator_id == inc.id)).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Startup Name", "Industry", "Stage", "MVP Status", "MVP Completion %", "Funding Readiness %"])
    for s in startups:
        writer.writerow([
            _sanitize_csv_cell(s.name),
            _sanitize_csv_cell(s.industry),
            _sanitize_csv_cell(s.stage),
            _sanitize_csv_cell(s.mvp_status),
            s.mvp_completion_pct,
            s.funding_readiness_pct,
        ])
    _audit(db, inc.id, user.id, "incubator_report_exported", "report", "csv", {"rows": len(startups)})
    db.commit()
    return buf.getvalue()


def get_dashboard(db: Session, user: User, incubator_id: str) -> dict:
    inc, mem = _require_membership(db, user, incubator_id)
    programs = db.scalars(select(IncubationProgram).where(IncubationProgram.incubator_id == inc.id)).all()
    cohorts = db.scalars(select(IncubatorCohort).where(IncubatorCohort.incubator_id == inc.id)).all()
    apps = db.scalars(select(StartupApplication).where(StartupApplication.incubator_id == inc.id)).all()
    all_startups = db.scalars(select(StartupProfile).where(StartupProfile.incubator_id == inc.id)).all()
    mentors = db.scalars(select(MentorProfile).where(MentorProfile.incubator_id == inc.id)).all()
    sessions = db.scalars(select(MentorshipSession).where(MentorshipSession.incubator_id == inc.id)).all()

    if mem.role in {"founder", "co_founder", "startup_member"}:
        visible_apps = [a for a in apps if a.applicant_user_id == user.id]
        visible_startups = [s for s in all_startups if s.founder_user_id == user.id]
    else:
        visible_apps = apps
        visible_startups = all_startups

    startup_ids = {s.id for s in visible_startups}
    caps = db.scalars(select(StartupCapability).where(StartupCapability.incubator_id == inc.id)).all()
    exps = db.scalars(select(ValidationExperiment).where(ValidationExperiment.incubator_id == inc.id)).all()
    milestones = db.scalars(select(ProductMilestone).where(ProductMilestone.incubator_id == inc.id)).all()

    visible_caps = [c for c in caps if c.startup_id in startup_ids]
    visible_exps = [e for e in exps if e.startup_id in startup_ids]
    visible_milestones = [m for m in milestones if m.startup_id in startup_ids]
    visible_sessions = [sn for sn in sessions if sn.startup_id in startup_ids]

    mvp_avg = round(sum(s.mvp_completion_pct for s in visible_startups) / len(visible_startups)) if visible_startups else 0
    fund_avg = round(sum(s.funding_readiness_pct for s in visible_startups) / len(visible_startups)) if visible_startups else 0

    return {
        "incubator": {
            "id": str(inc.id),
            "tenantId": str(inc.tenant_id),
            "name": inc.name,
            "slug": inc.slug,
            "orgType": inc.org_type,
            "officialEmail": inc.official_email,
            "operatingLocation": inc.operating_location,
            "capacity": inc.capacity,
            "setupStep": inc.setup_step,
            "setupCompleted": inc.setup_completed,
        },
        "myRole": mem.role,
        "metrics": {
            "totalApplications": len(visible_apps),
            "acceptedStartups": sum(1 for a in visible_apps if a.status == "accepted"),
            "activeStartups": len(visible_startups),
            "activePrograms": len(programs),
            "activeCohorts": len(cohorts),
            "mentorNetwork": len(mentors),
            "mentorshipSessions": len(visible_sessions),
            "mvpCompletionAvg": mvp_avg,
            "fundingReadinessAvg": fund_avg,
        },
        "programs": [{"id": str(p.id), "name": p.name, "durationWeeks": p.duration_weeks, "eligibility": p.eligibility} for p in programs],
        "cohorts": [{"id": str(c.id), "name": c.name, "status": c.status, "programId": str(c.program_id) if c.program_id else None} for c in cohorts],
        "applications": [
            {
                "id": str(a.id),
                "startupName": a.startup_name,
                "founderName": a.founder_name,
                "industry": a.industry,
                "startupStage": a.startup_stage,
                "status": a.status,
            }
            for a in visible_apps
        ],
        "startups": [
            {
                "id": str(s.id),
                "name": s.name,
                "industry": s.industry,
                "stage": s.stage,
                "mvpStatus": s.mvp_status,
                "mvpCompletionPct": s.mvp_completion_pct,
                "fundingReadinessPct": s.funding_readiness_pct,
            }
            for s in visible_startups
        ],
        "capabilities": [
            {"id": str(c.id), "startupId": str(c.startup_id), "domain": c.domain, "capabilityName": c.capability_name, "proficiency": c.proficiency, "verified": c.verified}
            for c in visible_caps
        ],
        "experiments": [
            {"id": str(e.id), "startupId": str(e.startup_id), "hypothesis": e.hypothesis, "validationMethod": e.validation_method, "confidenceLevel": e.confidence_level, "status": e.status}
            for e in visible_exps
        ],
        "milestones": [
            {"id": str(m.id), "startupId": str(m.startup_id), "title": m.title, "phase": m.phase, "status": m.status}
            for m in visible_milestones
        ],
        "mentors": [
            {"id": str(m.id), "name": m.name, "expertiseCategories": m.expertise_categories or [], "industry": m.industry, "availability": m.availability}
            for m in mentors
        ],
        "mentorshipSessions": [
            {"id": str(sn.id), "startupId": str(sn.startup_id), "mentorId": str(sn.mentor_id), "topic": sn.topic, "status": sn.status}
            for sn in visible_sessions
        ],
    }
