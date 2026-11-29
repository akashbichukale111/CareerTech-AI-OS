import csv
import io
import re
import uuid
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Tenant, User
from app.modules.enterprise_workforce.catalog import (
    ENTERPRISE_ROLES,
    EVIDENCE_TYPES,
    METRIC_DEFINITIONS,
    MOBILITY_STATUSES,
    OPPORTUNITY_TYPES,
    PROFICIENCY_LEVELS,
    SETUP_WIZARD_STEPS,
    SKILL_CATEGORIES,
)
from app.modules.enterprise_workforce.models import (
    BusinessUnit,
    DevelopmentPlan,
    EmployeeRecord,
    EmployeeSkill,
    EnterpriseAuditEvent,
    EnterpriseDepartment,
    EnterpriseMembership,
    EnterpriseOrg,
    EnterpriseTeam,
    InternalMobilityApplication,
    InternalOpportunity,
    JobRole,
    OutplacementEnrollment,
    OutplacementProgram,
    ReskillingEnrollment,
    ReskillingProgram,
)
from app.modules.enterprise_workforce.schemas import (
    BusinessUnitCreateRequest,
    DepartmentCreateRequest,
    DevelopmentPlanCreateRequest,
    EmployeeCreateRequest,
    EmployeeCsvImportRequest,
    EmployeeSkillUpsertRequest,
    EnterpriseRegisterRequest,
    EnterpriseSetupUpdateRequest,
    InternalOpportunityCreateRequest,
    JobRoleCreateRequest,
    MobilityApplyRequest,
    OutplacementCreateRequest,
    ReskillingProgramCreateRequest,
    StaffInviteRequest,
    TeamCreateRequest,
)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
ADMIN_ROLES = {"platform_super_admin", "organization_owner", "enterprise_admin"}
HR_ROLES = ADMIN_ROLES | {"hr_admin", "hr_bp", "ld_manager"}
OUTPLACEMENT_ROLES = ADMIN_ROLES | {"hr_admin", "workforce_advisor"}
MANAGER_ROLES = HR_ROLES | {"department_manager", "team_lead"}


def _parse_uuid(value: str | None, field: str = "id") -> uuid.UUID | None:
    if not value:
        return None
    try:
        return uuid.UUID(str(value))
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid {field}")


def _slugify(text: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60] or "enterprise"
    return f"{base}-{uuid.uuid4().hex[:6]}"


def _sanitize_csv_cell(val: object) -> str:
    s = str(val or "")
    if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + s
    return s


def _audit(
    db: Session,
    org_id: uuid.UUID,
    actor_user_id: uuid.UUID | None,
    action: str,
    resource_type: str = "organization",
    resource_id: str = "",
    details: dict | None = None,
) -> None:
    db.add(
        EnterpriseAuditEvent(
            org_id=org_id,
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
    org_id: str,
    allowed_roles: set[str] | None = None,
) -> tuple[EnterpriseOrg, EnterpriseMembership]:
    oid = _parse_uuid(org_id, "org_id")
    org = db.scalar(select(EnterpriseOrg).where(EnterpriseOrg.id == oid))
    if not org:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied for this organization")
    mem = db.scalar(
        select(EnterpriseMembership).where(
            EnterpriseMembership.org_id == org.id,
            EnterpriseMembership.user_id == user.id,
            EnterpriseMembership.status == "active",
        )
    )
    if not mem:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied for this organization")
    if allowed_roles and mem.role not in allowed_roles:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient enterprise role permissions")
    return org, mem


def list_catalog() -> dict:
    return {
        "roles": ENTERPRISE_ROLES,
        "skillCategories": SKILL_CATEGORIES,
        "proficiencyLevels": PROFICIENCY_LEVELS,
        "evidenceTypes": EVIDENCE_TYPES,
        "mobilityStatuses": MOBILITY_STATUSES,
        "opportunityTypes": OPPORTUNITY_TYPES,
        "setupSteps": SETUP_WIZARD_STEPS,
        "metricDefinitions": METRIC_DEFINITIONS,
    }


def list_my_orgs(db: Session, user: User) -> list[dict]:
    mems = db.scalars(
        select(EnterpriseMembership).where(
            EnterpriseMembership.user_id == user.id,
            EnterpriseMembership.status == "active",
        )
    ).all()
    if not mems:
        return []
    orgs = {o.id: o for o in db.scalars(select(EnterpriseOrg).where(EnterpriseOrg.id.in_([m.org_id for m in mems]))).all()}
    out = []
    for m in mems:
        o = orgs.get(m.org_id)
        if not o:
            continue
        out.append(
            {
                "id": str(o.id),
                "tenantId": str(o.tenant_id),
                "name": o.name,
                "slug": o.slug,
                "industry": o.industry,
                "sizeRange": o.size_range,
                "setupStep": o.setup_step,
                "setupCompleted": o.setup_completed,
                "myRole": m.role,
                "myDepartmentId": str(m.department_id) if m.department_id else None,
            }
        )
    return out


def register_org(db: Session, user: User, payload: EnterpriseRegisterRequest) -> dict:
    if not EMAIL_RE.match(payload.official_email.strip()):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid official email")
    slug = _slugify(payload.name)
    tenant = Tenant(name=payload.name.strip(), slug=slug, plan="b2b_enterprise")
    db.add(tenant)
    db.flush()

    org = EnterpriseOrg(
        tenant_id=tenant.id,
        name=payload.name.strip(),
        slug=slug,
        industry=payload.industry.strip(),
        size_range=payload.size_range.strip(),
        official_email=payload.official_email.strip().lower(),
        website=payload.website.strip(),
        country=payload.country.strip(),
        locations=payload.locations or [payload.country.strip()],
        setup_step=2,
        setup_completed=False,
    )
    db.add(org)
    db.flush()

    db.add(
        EnterpriseMembership(
            org_id=org.id,
            user_id=user.id,
            role="enterprise_admin",
            status="active",
        )
    )
    db.add(BusinessUnit(org_id=org.id, name="Core Operations", code="CORE"))
    _audit(db, org.id, user.id, "enterprise_org_registered", "organization", str(org.id))
    db.commit()
    return get_dashboard(db, user, str(org.id))


def update_setup(db: Session, user: User, org_id: str, payload: EnterpriseSetupUpdateRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, ADMIN_ROLES | {"hr_admin"})
    org.setup_step = payload.setup_step
    org.setup_completed = payload.setup_completed
    _audit(db, org.id, user.id, "setup_updated", "organization", str(org.id), {"step": payload.setup_step})
    db.commit()
    return get_dashboard(db, user, org_id)


def create_business_unit(db: Session, user: User, org_id: str, payload: BusinessUnitCreateRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, HR_ROLES)
    bu = BusinessUnit(org_id=org.id, name=payload.name.strip(), code=payload.code.strip().upper())
    db.add(bu)
    db.commit()
    db.refresh(bu)
    return {"id": str(bu.id), "name": bu.name, "code": bu.code}


def create_department(db: Session, user: User, org_id: str, payload: DepartmentCreateRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, HR_ROLES)
    bu_id = _parse_uuid(payload.business_unit_id, "business_unit_id")
    dept = EnterpriseDepartment(
        org_id=org.id,
        business_unit_id=bu_id,
        name=payload.name.strip(),
        code=payload.code.strip().upper(),
    )
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return {"id": str(dept.id), "name": dept.name, "code": dept.code}


def create_team(db: Session, user: User, org_id: str, payload: TeamCreateRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, HR_ROLES | {"department_manager"})
    dept_id = _parse_uuid(payload.department_id, "department_id")
    team = EnterpriseTeam(org_id=org.id, department_id=dept_id, name=payload.name.strip())
    db.add(team)
    db.commit()
    db.refresh(team)
    return {"id": str(team.id), "name": team.name}


def create_job_role(db: Session, user: User, org_id: str, payload: JobRoleCreateRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, HR_ROLES)
    role = JobRole(
        org_id=org.id,
        job_family=payload.job_family.strip(),
        title=payload.title.strip(),
        required_skills=payload.required_skills,
        preferred_skills=payload.preferred_skills,
        critical_capabilities=payload.critical_capabilities,
    )
    db.add(role)
    db.commit()
    db.refresh(role)
    return {
        "id": str(role.id),
        "jobFamily": role.job_family,
        "title": role.title,
        "requiredSkills": role.required_skills,
    }


def invite_staff(db: Session, user: User, org_id: str, payload: StaffInviteRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, ADMIN_ROLES | {"hr_admin"})
    valid_roles = {r["key"] for r in ENTERPRISE_ROLES} - {"platform_super_admin"}
    if payload.role not in valid_roles:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid enterprise role")
    email_norm = payload.email.strip().lower()
    target = db.scalar(select(User).where(User.email == email_norm))
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User must register on CareerTech first")
    dept_id = _parse_uuid(payload.department_id, "department_id")
    mem = db.scalar(
        select(EnterpriseMembership).where(
            EnterpriseMembership.org_id == org.id,
            EnterpriseMembership.user_id == target.id,
        )
    )
    if mem:
        mem.role = payload.role
        mem.department_id = dept_id
        mem.status = "active"
    else:
        mem = EnterpriseMembership(
            org_id=org.id,
            user_id=target.id,
            role=payload.role,
            department_id=dept_id,
            status="active",
        )
        db.add(mem)
    _audit(db, org.id, user.id, "staff_role_assigned", "membership", str(target.id), {"role": payload.role})
    db.commit()
    return {"userId": str(target.id), "email": target.email, "role": mem.role}


def _enroll_employee_row(
    db: Session,
    org: EnterpriseOrg,
    full_name: str,
    email: str,
    employee_code: str = "",
    department_id: uuid.UUID | None = None,
    job_role_id: uuid.UUID | None = None,
    location: str = "",
    target_role: str = "",
    career_interests: list[str] | None = None,
) -> EmployeeRecord:
    email_norm = email.strip().lower()
    existing = db.scalar(
        select(EmployeeRecord).where(EmployeeRecord.org_id == org.id, EmployeeRecord.email == email_norm)
    )
    if existing:
        return existing

    linked = db.scalar(select(User).where(User.email == email_norm))
    if linked:
        existing_mem = db.scalar(
            select(EnterpriseMembership).where(
                EnterpriseMembership.org_id == org.id,
                EnterpriseMembership.user_id == linked.id,
            )
        )
        if not existing_mem:
            db.add(
                EnterpriseMembership(
                    org_id=org.id,
                    user_id=linked.id,
                    role="employee",
                    department_id=department_id,
                    status="active",
                )
            )
    emp = EmployeeRecord(
        org_id=org.id,
        user_id=linked.id if linked else None,
        full_name=full_name.strip(),
        email=email_norm,
        employee_code=employee_code.strip(),
        department_id=department_id,
        job_role_id=job_role_id,
        location=location.strip(),
        target_role=target_role.strip(),
        career_interests=career_interests or [],
    )
    db.add(emp)
    db.flush()
    return emp


def create_employee(db: Session, user: User, org_id: str, payload: EmployeeCreateRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, HR_ROLES)
    if not EMAIL_RE.match(payload.email.strip()):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid employee email")
    emp = _enroll_employee_row(
        db,
        org,
        full_name=payload.full_name,
        email=payload.email,
        employee_code=payload.employee_code,
        department_id=_parse_uuid(payload.department_id, "department_id"),
        job_role_id=_parse_uuid(payload.job_role_id, "job_role_id"),
        location=payload.location,
        target_role=payload.target_role,
        career_interests=payload.career_interests,
    )
    _audit(db, org.id, user.id, "employee_onboarded", "employee", str(emp.id))
    db.commit()
    db.refresh(emp)
    return _serialize_employee(emp)


def import_employees_csv(db: Session, user: User, org_id: str, payload: EmployeeCsvImportRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, HR_ROLES)
    dept_id = _parse_uuid(payload.department_id, "department_id")
    reader = csv.DictReader(io.StringIO(payload.csv_text.strip()))
    if not reader.fieldnames or "email" not in [f.strip().lower() for f in reader.fieldnames]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="CSV must include 'email' and 'full_name'")

    imported = 0
    skipped = 0
    for row in reader:
        norm = {(k or "").strip().lower(): (v or "").strip() for k, v in row.items()}
        email = norm.get("email", "").lower()
        full_name = norm.get("full_name") or norm.get("name") or ""
        if not email or not EMAIL_RE.match(email) or not full_name:
            skipped += 1
            continue
        exists = db.scalar(select(EmployeeRecord).where(EmployeeRecord.org_id == org.id, EmployeeRecord.email == email))
        if exists:
            skipped += 1
            continue
        _enroll_employee_row(
            db,
            org,
            full_name=full_name,
            email=email,
            employee_code=norm.get("employee_code", ""),
            department_id=dept_id,
            location=norm.get("location", ""),
            target_role=norm.get("target_role", ""),
        )
        imported += 1

    _audit(db, org.id, user.id, "employees_csv_imported", "employee", "", {"imported": imported, "skipped": skipped})
    db.commit()
    return {"imported": imported, "skipped": skipped}


def _serialize_employee(e: EmployeeRecord) -> dict:
    return {
        "id": str(e.id),
        "userId": str(e.user_id) if e.user_id else None,
        "fullName": e.full_name,
        "email": e.email,
        "employeeCode": e.employee_code,
        "departmentId": str(e.department_id) if e.department_id else None,
        "jobRoleId": str(e.job_role_id) if e.job_role_id else None,
        "location": e.location,
        "targetRole": e.target_role,
        "careerInterests": e.career_interests or [],
        "status": e.status,
    }


def list_employees(db: Session, user: User, org_id: str, search: str = "") -> list[dict]:
    org, mem = _require_membership(db, user, org_id)
    stmt = select(EmployeeRecord).where(EmployeeRecord.org_id == org.id)
    if mem.role == "employee":
        stmt = stmt.where(EmployeeRecord.user_id == user.id)
    elif mem.role in {"department_manager", "team_lead"} and mem.department_id:
        stmt = stmt.where(EmployeeRecord.department_id == mem.department_id)
    rows = db.scalars(stmt.order_by(EmployeeRecord.created_at.desc())).all()
    q = search.strip().lower()
    if q:
        rows = [r for r in rows if q in r.full_name.lower() or q in r.email.lower() or q in r.employee_code.lower()]
    return [_serialize_employee(r) for r in rows]


def upsert_skill(db: Session, user: User, org_id: str, payload: EmployeeSkillUpsertRequest) -> dict:
    org, mem = _require_membership(db, user, org_id)
    eid = _parse_uuid(payload.employee_id, "employee_id")
    emp = db.scalar(select(EmployeeRecord).where(EmployeeRecord.id == eid, EmployeeRecord.org_id == org.id))
    if not emp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
    if mem.role == "employee" and emp.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot edit another employee's skills")

    verified_types = {"assessment_supported", "manager_validated", "project_evidenced"}
    if payload.evidence_type in verified_types and mem.role not in MANAGER_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only authorized managers or HR can assign verified skill evidence",
        )

    skill = db.scalar(
        select(EmployeeSkill).where(
            EmployeeSkill.org_id == org.id,
            EmployeeSkill.employee_id == emp.id,
            EmployeeSkill.skill_name == payload.skill_name.strip(),
        )
    )
    if not skill:
        skill = EmployeeSkill(
            org_id=org.id,
            employee_id=emp.id,
            skill_name=payload.skill_name.strip(),
        )
        db.add(skill)
    skill.category = payload.category
    skill.proficiency = payload.proficiency
    skill.evidence_type = payload.evidence_type
    if payload.evidence_type in verified_types:
        skill.verified_by_user_id = user.id
    db.commit()
    db.refresh(skill)
    return {
        "id": str(skill.id),
        "employeeId": str(skill.employee_id),
        "skillName": skill.skill_name,
        "category": skill.category,
        "proficiency": skill.proficiency,
        "evidenceType": skill.evidence_type,
    }


def create_development_plan(db: Session, user: User, org_id: str, payload: DevelopmentPlanCreateRequest) -> dict:
    org, mem = _require_membership(db, user, org_id)
    eid = _parse_uuid(payload.employee_id, "employee_id")
    emp = db.scalar(select(EmployeeRecord).where(EmployeeRecord.id == eid, EmployeeRecord.org_id == org.id))
    if not emp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
    if mem.role == "employee" and emp.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot create IDP for another employee")

    plan = DevelopmentPlan(
        org_id=org.id,
        employee_id=emp.id,
        title=payload.title.strip(),
        objectives=payload.objectives.strip(),
        skills_to_improve=payload.skills_to_improve,
        learning_activities=payload.learning_activities,
        milestones=payload.milestones,
        review_date=payload.review_date.strip(),
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return {
        "id": str(plan.id),
        "employeeId": str(plan.employee_id),
        "title": plan.title,
        "objectives": plan.objectives,
        "skillsToImprove": plan.skills_to_improve,
        "progressPct": plan.progress_pct,
        "status": plan.status,
    }


def create_opportunity(db: Session, user: User, org_id: str, payload: InternalOpportunityCreateRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, HR_ROLES)
    dept_id = _parse_uuid(payload.department_id, "department_id")
    opp = InternalOpportunity(
        org_id=org.id,
        title=payload.title.strip(),
        opportunity_type=payload.opportunity_type.strip(),
        department_id=dept_id,
        required_skills=payload.required_skills,
        description=payload.description.strip(),
    )
    db.add(opp)
    db.commit()
    db.refresh(opp)
    return {
        "id": str(opp.id),
        "title": opp.title,
        "opportunityType": opp.opportunity_type,
        "requiredSkills": opp.required_skills,
        "status": opp.status,
    }


def apply_mobility(db: Session, user: User, org_id: str, opportunity_id: str, payload: MobilityApplyRequest) -> dict:
    org, mem = _require_membership(db, user, org_id)
    opp_id = _parse_uuid(opportunity_id, "opportunity_id")
    opp = db.scalar(select(InternalOpportunity).where(InternalOpportunity.id == opp_id, InternalOpportunity.org_id == org.id))
    if not opp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Internal opportunity not found")

    emp = db.scalar(select(EmployeeRecord).where(EmployeeRecord.org_id == org.id, EmployeeRecord.user_id == user.id))
    if not emp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee record not found for current user")

    if payload.status in {"approved", "not_selected"} and mem.role not in HR_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only authorized HR decision-makers can approve or reject internal mobility",
        )

    emp_skills = {
        s.skill_name.lower()
        for s in db.scalars(select(EmployeeSkill).where(EmployeeSkill.employee_id == emp.id)).all()
    }
    req_skills = opp.required_skills or []
    transferable = [s for s in req_skills if s.lower() in emp_skills]
    missing = [s for s in req_skills if s.lower() not in emp_skills]
    match_score = round((len(transferable) / len(req_skills)) * 100) if req_skills else 75

    app_row = db.scalar(
        select(InternalMobilityApplication).where(
            InternalMobilityApplication.opportunity_id == opp.id,
            InternalMobilityApplication.employee_id == emp.id,
        )
    )
    if not app_row:
        app_row = InternalMobilityApplication(
            org_id=org.id,
            opportunity_id=opp.id,
            employee_id=emp.id,
        )
        db.add(app_row)
    app_row.status = payload.status
    app_row.match_score = match_score
    app_row.transferable_skills = transferable
    app_row.missing_skills = missing
    if payload.human_reviewer_notes is not None and mem.role in HR_ROLES:
        app_row.human_reviewer_notes = payload.human_reviewer_notes
    db.commit()
    return {
        "opportunityId": str(opp.id),
        "employeeId": str(emp.id),
        "status": app_row.status,
        "matchScore": app_row.match_score,
        "transferableSkills": transferable,
        "missingSkills": missing,
    }


def create_reskilling_program(db: Session, user: User, org_id: str, payload: ReskillingProgramCreateRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, HR_ROLES)
    dept_id = _parse_uuid(payload.department_id, "department_id")
    prog = ReskillingProgram(
        org_id=org.id,
        title=payload.title.strip(),
        target_capabilities=payload.target_capabilities,
        department_id=dept_id,
        duration_weeks=payload.duration_weeks,
    )
    db.add(prog)
    db.flush()

    stmt = select(EmployeeRecord).where(EmployeeRecord.org_id == org.id, EmployeeRecord.status == "active")
    if dept_id:
        stmt = stmt.where(EmployeeRecord.department_id == dept_id)
    employees = db.scalars(stmt).all()
    for emp in employees:
        db.add(ReskillingEnrollment(org_id=org.id, program_id=prog.id, employee_id=emp.id, progress_pct=0))
    db.commit()
    return {"id": str(prog.id), "title": prog.title, "enrolledCount": len(employees)}


def create_outplacement_program(db: Session, user: User, org_id: str, payload: OutplacementCreateRequest) -> dict:
    org, _ = _require_membership(db, user, org_id, OUTPLACEMENT_ROLES)
    prog = OutplacementProgram(
        org_id=org.id,
        title=payload.title.strip(),
        support_resources=payload.support_resources or ["Career Transition Assessment", "Resume & LinkedIn Support", "Interview Prep"],
    )
    db.add(prog)
    db.flush()
    enrolled = 0
    for em in payload.employee_emails:
        emp = db.scalar(
            select(EmployeeRecord).where(EmployeeRecord.org_id == org.id, EmployeeRecord.email == em.strip().lower())
        )
        if emp:
            db.add(OutplacementEnrollment(org_id=org.id, program_id=prog.id, employee_id=emp.id))
            enrolled += 1
    _audit(db, org.id, user.id, "outplacement_program_created", "outplacement", str(prog.id), {"enrolled": enrolled})
    db.commit()
    return {"id": str(prog.id), "title": prog.title, "enrolledCount": enrolled}


def export_report_csv(db: Session, user: User, org_id: str) -> str:
    org, _ = _require_membership(db, user, org_id, HR_ROLES)
    employees = db.scalars(select(EmployeeRecord).where(EmployeeRecord.org_id == org.id)).all()
    depts = {d.id: d.name for d in db.scalars(select(EnterpriseDepartment).where(EnterpriseDepartment.org_id == org.id)).all()}
    skills = db.scalars(select(EmployeeSkill).where(EmployeeSkill.org_id == org.id)).all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Full Name", "Email", "Employee Code", "Department", "Location", "Target Role", "Declared Skills", "Verified Skills"])
    for e in employees:
        es = [s for s in skills if s.employee_id == e.id]
        declared = sum(1 for s in es if s.evidence_type in {"employee_declared", "expired"})
        verified = sum(1 for s in es if s.evidence_type in {"assessment_supported", "manager_validated", "project_evidenced"})
        writer.writerow([
            _sanitize_csv_cell(e.full_name),
            _sanitize_csv_cell(e.email),
            _sanitize_csv_cell(e.employee_code),
            _sanitize_csv_cell(depts.get(e.department_id, "Unassigned")),
            _sanitize_csv_cell(e.location),
            _sanitize_csv_cell(e.target_role),
            declared,
            verified,
        ])
    _audit(db, org.id, user.id, "workforce_report_exported", "report", "csv", {"rows": len(employees)})
    db.commit()
    return buf.getvalue()


def get_dashboard(db: Session, user: User, org_id: str) -> dict:
    org, mem = _require_membership(db, user, org_id)
    bus = db.scalars(select(BusinessUnit).where(BusinessUnit.org_id == org.id)).all()
    depts = db.scalars(select(EnterpriseDepartment).where(EnterpriseDepartment.org_id == org.id)).all()
    teams = db.scalars(select(EnterpriseTeam).where(EnterpriseTeam.org_id == org.id)).all()
    roles = db.scalars(select(JobRole).where(JobRole.org_id == org.id)).all()
    all_emps = db.scalars(select(EmployeeRecord).where(EmployeeRecord.org_id == org.id)).all()
    all_skills = db.scalars(select(EmployeeSkill).where(EmployeeSkill.org_id == org.id)).all()
    plans = db.scalars(select(DevelopmentPlan).where(DevelopmentPlan.org_id == org.id)).all()
    opps = db.scalars(select(InternalOpportunity).where(InternalOpportunity.org_id == org.id)).all()
    reskills = db.scalars(select(ReskillingProgram).where(ReskillingProgram.org_id == org.id)).all()

    # Role-scoped visibility
    if mem.role == "employee":
        visible_emps = [e for e in all_emps if e.user_id == user.id]
    elif mem.role in {"department_manager", "team_lead"} and mem.department_id:
        visible_emps = [e for e in all_emps if e.department_id == mem.department_id]
    else:
        visible_emps = all_emps

    visible_emp_ids = {e.id for e in visible_emps}
    visible_skills = [s for s in all_skills if s.employee_id in visible_emp_ids]
    visible_plans = [p for p in plans if p.employee_id in visible_emp_ids]

    # Strict Outplacement privacy: only OUTPLACEMENT_ROLES or the specific enrolled employee
    outplacement_programs = []
    if mem.role in OUTPLACEMENT_ROLES:
        outplacement_programs = [
            {"id": str(op.id), "title": op.title, "supportResources": op.support_resources or [], "status": op.status}
            for op in db.scalars(select(OutplacementProgram).where(OutplacementProgram.org_id == org.id)).all()
        ]
    elif mem.role == "employee" and visible_emps:
        my_emp = visible_emps[0]
        my_enrollments = db.scalars(
            select(OutplacementEnrollment).where(
                OutplacementEnrollment.org_id == org.id,
                OutplacementEnrollment.employee_id == my_emp.id,
            )
        ).all()
        if my_enrollments:
            pids = [en.program_id for en in my_enrollments]
            outplacement_programs = [
                {"id": str(op.id), "title": op.title, "supportResources": op.support_resources or [], "status": op.status}
                for op in db.scalars(select(OutplacementProgram).where(OutplacementProgram.id.in_(pids))).all()
            ]

    verified_skills_count = sum(
        1 for s in visible_skills if s.evidence_type in {"assessment_supported", "manager_validated", "project_evidenced"}
    )
    declared_skills_count = sum(1 for s in visible_skills if s.evidence_type in {"employee_declared", "expired"})

    return {
        "organization": {
            "id": str(org.id),
            "tenantId": str(org.tenant_id),
            "name": org.name,
            "slug": org.slug,
            "industry": org.industry,
            "sizeRange": org.size_range,
            "officialEmail": org.official_email,
            "country": org.country,
            "locations": org.locations or [],
            "setupStep": org.setup_step,
            "setupCompleted": org.setup_completed,
        },
        "myRole": mem.role,
        "myDepartmentId": str(mem.department_id) if mem.department_id else None,
        "metrics": {
            "totalEmployees": len(visible_emps),
            "departmentsCount": len(depts),
            "jobRolesCount": len(roles),
            "verifiedSkillsCount": verified_skills_count,
            "declaredSkillsCount": declared_skills_count,
            "activeDevelopmentPlans": len(visible_plans),
            "openInternalOpportunities": len(opps),
            "reskillingPrograms": len(reskills),
            "outplacementPrograms": len(outplacement_programs),
        },
        "businessUnits": [{"id": str(b.id), "name": b.name, "code": b.code} for b in bus],
        "departments": [{"id": str(d.id), "name": d.name, "code": d.code} for d in depts],
        "teams": [{"id": str(t.id), "name": t.name} for t in teams],
        "jobRoles": [{"id": str(r.id), "jobFamily": r.job_family, "title": r.title, "requiredSkills": r.required_skills or []} for r in roles],
        "employees": [_serialize_employee(e) for e in visible_emps[:50]],
        "skills": [
            {
                "id": str(s.id),
                "employeeId": str(s.employee_id),
                "skillName": s.skill_name,
                "category": s.category,
                "proficiency": s.proficiency,
                "evidenceType": s.evidence_type,
            }
            for s in visible_skills[:100]
        ],
        "developmentPlans": [
            {
                "id": str(p.id),
                "employeeId": str(p.employee_id),
                "title": p.title,
                "objectives": p.objectives,
                "skillsToImprove": p.skills_to_improve or [],
                "progressPct": p.progress_pct,
                "status": p.status,
            }
            for p in visible_plans
        ],
        "internalOpportunities": [
            {
                "id": str(o.id),
                "title": o.title,
                "opportunityType": o.opportunity_type,
                "requiredSkills": o.required_skills or [],
                "description": o.description,
                "status": o.status,
            }
            for o in opps
        ],
        "reskillingPrograms": [
            {
                "id": str(rp.id),
                "title": rp.title,
                "targetCapabilities": rp.target_capabilities or [],
                "durationWeeks": rp.duration_weeks,
                "status": rp.status,
            }
            for rp in reskills
        ],
        "outplacementPrograms": outplacement_programs,
    }
