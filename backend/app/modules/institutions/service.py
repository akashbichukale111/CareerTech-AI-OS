import csv
import io
import re
import uuid
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Tenant, User
from app.modules.institutions.catalog import (
    ASSESSMENT_TYPES,
    INSTITUTION_ROLES,
    INSTITUTION_TYPES,
    METRIC_DEFINITIONS,
    PROGRAM_CATEGORIES,
    SETUP_WIZARD_STEPS,
)
from app.modules.institutions.models import (
    AcademicBatch,
    AcademicProgram,
    AssessmentCampaign,
    AssessmentSubmission,
    Campus,
    CampusProgram,
    Department,
    FacultyNote,
    Institution,
    InstitutionAuditEvent,
    InstitutionMembership,
    InstitutionNotification,
    ProgramParticipation,
    StudentEnrollment,
)
from app.modules.institutions.schemas import (
    AcademicBatchCreateRequest,
    AcademicProgramCreateRequest,
    AssessmentCampaignCreateRequest,
    AssessmentSubmitRequest,
    CampusCreateRequest,
    CampusProgramCreateRequest,
    DepartmentCreateRequest,
    FacultyNoteCreateRequest,
    InstitutionRegisterRequest,
    InstitutionSetupUpdateRequest,
    ProgramProgressUpdateRequest,
    StaffInviteRequest,
    StudentCsvImportRequest,
    StudentEnrollRequest,
    StudentUpdateRequest,
)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
ADMIN_ROLES = {"platform_super_admin", "organization_owner", "institution_admin"}
STAFF_ROLES = ADMIN_ROLES | {"department_admin", "placement_officer", "faculty"}
PLACEMENT_ROLES = ADMIN_ROLES | {"placement_officer"}
MIN_GROUP_SIZE = 3


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _parse_uuid(value: str | None, field_name: str = "id") -> uuid.UUID | None:
    if not value:
        return None
    try:
        return uuid.UUID(str(value))
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid {field_name}")


def _slugify(text: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60] or "institution"
    return f"{base}-{uuid.uuid4().hex[:6]}"


def _sanitize_csv_cell(val: object) -> str:
    s = str(val or "")
    if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + s
    return s


def _audit(
    db: Session,
    institution_id: uuid.UUID,
    actor_user_id: uuid.UUID | None,
    action: str,
    resource_type: str = "institution",
    resource_id: str = "",
    details: dict | None = None,
) -> None:
    db.add(
        InstitutionAuditEvent(
            institution_id=institution_id,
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
    institution_id: str,
    allowed_roles: set[str] | None = None,
) -> tuple[Institution, InstitutionMembership]:
    inst_uuid = _parse_uuid(institution_id, "institution_id")
    inst = db.scalar(select(Institution).where(Institution.id == inst_uuid))
    if not inst:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied for this institution")

    membership = db.scalar(
        select(InstitutionMembership).where(
            InstitutionMembership.institution_id == inst.id,
            InstitutionMembership.user_id == user.id,
            InstitutionMembership.status == "active",
        )
    )
    if not membership:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied for this institution")

    if allowed_roles and membership.role not in allowed_roles:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient institutional role permissions")

    return inst, membership


def list_catalog() -> dict:
    return {
        "institutionTypes": INSTITUTION_TYPES,
        "roles": INSTITUTION_ROLES,
        "assessmentTypes": ASSESSMENT_TYPES,
        "programCategories": PROGRAM_CATEGORIES,
        "setupSteps": SETUP_WIZARD_STEPS,
        "metricDefinitions": METRIC_DEFINITIONS,
        "minGroupSizeSafeguard": MIN_GROUP_SIZE,
    }


def list_my_institutions(db: Session, user: User) -> list[dict]:
    memberships = db.scalars(
        select(InstitutionMembership).where(
            InstitutionMembership.user_id == user.id,
            InstitutionMembership.status == "active",
        )
    ).all()
    if not memberships:
        return []
    inst_ids = [m.institution_id for m in memberships]
    inst_map = {
        i.id: i
        for i in db.scalars(select(Institution).where(Institution.id.in_(inst_ids))).all()
    }
    results = []
    for m in memberships:
        inst = inst_map.get(m.institution_id)
        if not inst:
            continue
        results.append(
            {
                "id": str(inst.id),
                "tenantId": str(inst.tenant_id),
                "name": inst.name,
                "slug": inst.slug,
                "institutionType": inst.institution_type,
                "officialEmail": inst.official_email,
                "setupStep": inst.setup_step,
                "setupCompleted": inst.setup_completed,
                "myRole": m.role,
                "myDepartmentId": str(m.department_id) if m.department_id else None,
            }
        )
    return results


def register_institution(db: Session, user: User, payload: InstitutionRegisterRequest) -> dict:
    if not EMAIL_RE.match(payload.official_email.strip()):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid official email address")

    slug = _slugify(payload.name)
    tenant = Tenant(name=payload.name.strip(), slug=slug, plan="b2b_institution")
    db.add(tenant)
    db.flush()

    inst = Institution(
        tenant_id=tenant.id,
        name=payload.name.strip(),
        slug=slug,
        institution_type=payload.institution_type.strip(),
        official_email=payload.official_email.strip().lower(),
        website=payload.website.strip(),
        contact_person=payload.contact_person.strip() or (user.profile.display_name if user.profile and user.profile.display_name else user.email),
        address=payload.address.strip(),
        campus_count=payload.campus_count,
        estimated_students=payload.estimated_students,
        setup_step=2,
        setup_completed=False,
        branding_json={"primaryColor": "#2563eb", "tagline": "Transform Campus Career Development"},
    )
    db.add(inst)
    db.flush()

    membership = InstitutionMembership(
        institution_id=inst.id,
        user_id=user.id,
        role="institution_admin",
        status="active",
    )
    db.add(membership)
    db.add(Campus(institution_id=inst.id, name="Main Campus", location=payload.address.strip() or "Primary Campus"))
    _audit(db, inst.id, user.id, "institution_registered", "institution", str(inst.id), {"name": inst.name})
    db.commit()
    db.refresh(inst)
    return get_dashboard(db, user, str(inst.id))


def update_setup(db: Session, user: User, institution_id: str, payload: InstitutionSetupUpdateRequest) -> dict:
    inst, _ = _require_membership(db, user, institution_id, ADMIN_ROLES)
    inst.setup_step = payload.setup_step
    inst.setup_completed = payload.setup_completed
    if payload.branding_json is not None:
        inst.branding_json = payload.branding_json
    _audit(
        db,
        inst.id,
        user.id,
        "setup_wizard_updated",
        "institution",
        str(inst.id),
        {"step": payload.setup_step, "completed": payload.setup_completed},
    )
    db.commit()
    return get_dashboard(db, user, institution_id)


def create_campus(db: Session, user: User, institution_id: str, payload: CampusCreateRequest) -> dict:
    inst, _ = _require_membership(db, user, institution_id, ADMIN_ROLES)
    campus = Campus(institution_id=inst.id, name=payload.name.strip(), location=payload.location.strip())
    db.add(campus)
    _audit(db, inst.id, user.id, "campus_created", "campus", campus.name)
    db.commit()
    db.refresh(campus)
    return {"id": str(campus.id), "name": campus.name, "location": campus.location}


def create_department(db: Session, user: User, institution_id: str, payload: DepartmentCreateRequest) -> dict:
    inst, _ = _require_membership(db, user, institution_id, ADMIN_ROLES)
    campus_uuid = _parse_uuid(payload.campus_id, "campus_id")
    dept = Department(
        institution_id=inst.id,
        campus_id=campus_uuid,
        name=payload.name.strip(),
        code=payload.code.strip().upper(),
    )
    db.add(dept)
    _audit(db, inst.id, user.id, "department_created", "department", dept.name)
    db.commit()
    db.refresh(dept)
    return {"id": str(dept.id), "name": dept.name, "code": dept.code, "campusId": str(dept.campus_id) if dept.campus_id else None}


def create_program(db: Session, user: User, institution_id: str, payload: AcademicProgramCreateRequest) -> dict:
    inst, _ = _require_membership(db, user, institution_id, ADMIN_ROLES | {"department_admin"})
    dept_uuid = _parse_uuid(payload.department_id, "department_id")
    prog = AcademicProgram(
        institution_id=inst.id,
        department_id=dept_uuid,
        name=payload.name.strip(),
        degree_level=payload.degree_level.strip(),
        duration_years=payload.duration_years,
    )
    db.add(prog)
    _audit(db, inst.id, user.id, "academic_program_created", "academic_program", prog.name)
    db.commit()
    db.refresh(prog)
    return {
        "id": str(prog.id),
        "name": prog.name,
        "degreeLevel": prog.degree_level,
        "durationYears": prog.duration_years,
        "departmentId": str(prog.department_id) if prog.department_id else None,
    }


def create_batch(db: Session, user: User, institution_id: str, payload: AcademicBatchCreateRequest) -> dict:
    inst, _ = _require_membership(db, user, institution_id, ADMIN_ROLES | {"department_admin"})
    prog_uuid = _parse_uuid(payload.program_id, "program_id")
    batch = AcademicBatch(
        institution_id=inst.id,
        program_id=prog_uuid,
        academic_year=payload.academic_year.strip(),
        batch_name=payload.batch_name.strip(),
        graduation_year=payload.graduation_year,
    )
    db.add(batch)
    _audit(db, inst.id, user.id, "academic_batch_created", "academic_batch", batch.batch_name)
    db.commit()
    db.refresh(batch)
    return {
        "id": str(batch.id),
        "batchName": batch.batch_name,
        "academicYear": batch.academic_year,
        "graduationYear": batch.graduation_year,
        "programId": str(batch.program_id) if batch.program_id else None,
    }


def invite_staff(db: Session, user: User, institution_id: str, payload: StaffInviteRequest) -> dict:
    inst, _ = _require_membership(db, user, institution_id, ADMIN_ROLES)
    valid_roles = {r["key"] for r in INSTITUTION_ROLES} - {"platform_super_admin"}
    if payload.role not in valid_roles:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid institutional role")

    email_norm = payload.email.strip().lower()
    if not EMAIL_RE.match(email_norm):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid email address")

    target_user = db.scalar(select(User).where(User.email == email_norm))
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No registered CareerTech user found for this email. Ask them to sign up first.",
        )

    dept_uuid = _parse_uuid(payload.department_id, "department_id")
    existing = db.scalar(
        select(InstitutionMembership).where(
            InstitutionMembership.institution_id == inst.id,
            InstitutionMembership.user_id == target_user.id,
        )
    )
    if existing:
        existing.role = payload.role
        existing.department_id = dept_uuid
        existing.status = "active"
        mem = existing
    else:
        mem = InstitutionMembership(
            institution_id=inst.id,
            user_id=target_user.id,
            role=payload.role,
            department_id=dept_uuid,
            status="active",
        )
        db.add(mem)

    db.add(
        InstitutionNotification(
            institution_id=inst.id,
            recipient_user_id=target_user.id,
            category="invitation",
            title=f"Added to {inst.name}",
            body=f"You have been assigned the role of {payload.role.replace('_', ' ').title()}.",
        )
    )
    _audit(db, inst.id, user.id, "staff_role_assigned", "membership", str(target_user.id), {"role": payload.role})
    db.commit()
    return {"userId": str(target_user.id), "email": target_user.email, "role": mem.role, "status": mem.status}


def _enroll_student_row(
    db: Session,
    inst: Institution,
    full_name: str,
    email: str,
    roll_number: str = "",
    department_id: uuid.UUID | None = None,
    program_id: uuid.UUID | None = None,
    batch_id: uuid.UUID | None = None,
    academic_year: str = "2026-27",
    graduation_year: int = 2027,
    guardian_consent_required: bool = False,
    skills: list[str] | None = None,
    interests: list[str] | None = None,
    target_roles: list[str] | None = None,
) -> StudentEnrollment:
    email_norm = email.strip().lower()
    existing = db.scalar(
        select(StudentEnrollment).where(
            StudentEnrollment.institution_id == inst.id,
            StudentEnrollment.email == email_norm,
        )
    )
    if existing:
        return existing

    linked_user = db.scalar(select(User).where(User.email == email_norm))
    if linked_user:
        existing_mem = db.scalar(
            select(InstitutionMembership).where(
                InstitutionMembership.institution_id == inst.id,
                InstitutionMembership.user_id == linked_user.id,
            )
        )
        if not existing_mem:
            db.add(
                InstitutionMembership(
                    institution_id=inst.id,
                    user_id=linked_user.id,
                    role="student",
                    department_id=department_id,
                    status="active",
                )
            )

    enrollment = StudentEnrollment(
        institution_id=inst.id,
        user_id=linked_user.id if linked_user else None,
        full_name=full_name.strip(),
        email=email_norm,
        roll_number=roll_number.strip(),
        department_id=department_id,
        program_id=program_id,
        batch_id=batch_id,
        academic_year=academic_year,
        graduation_year=graduation_year,
        enrollment_status="active",
        guardian_consent_required=guardian_consent_required,
        guardian_consent_status="pending" if guardian_consent_required else "not_required",
        skills=skills or [],
        interests=interests or [],
        target_roles=target_roles or [],
    )
    db.add(enrollment)
    db.flush()
    if linked_user:
        db.add(
            InstitutionNotification(
                institution_id=inst.id,
                recipient_user_id=linked_user.id,
                category="invitation",
                title=f"Welcome to {inst.name} Career Portal",
                body="Your institutional student career profile is active.",
            )
        )
    return enrollment


def enroll_student(db: Session, user: User, institution_id: str, payload: StudentEnrollRequest) -> dict:
    inst, membership = _require_membership(db, user, institution_id, ADMIN_ROLES | {"department_admin"})
    email_norm = payload.email.strip().lower()
    if not EMAIL_RE.match(email_norm):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid student email")

    dept_uuid = _parse_uuid(payload.department_id, "department_id") or membership.department_id
    prog_uuid = _parse_uuid(payload.program_id, "program_id")
    batch_uuid = _parse_uuid(payload.batch_id, "batch_id")

    s = _enroll_student_row(
        db,
        inst,
        full_name=payload.full_name,
        email=email_norm,
        roll_number=payload.roll_number,
        department_id=dept_uuid,
        program_id=prog_uuid,
        batch_id=batch_uuid,
        academic_year=payload.academic_year,
        graduation_year=payload.graduation_year,
        guardian_consent_required=payload.guardian_consent_required,
        skills=payload.skills,
        interests=payload.interests,
        target_roles=payload.target_roles,
    )
    _audit(db, inst.id, user.id, "student_enrolled", "student", str(s.id), {"email": s.email})
    db.commit()
    db.refresh(s)
    return _serialize_student(s)


def import_students_csv(db: Session, user: User, institution_id: str, payload: StudentCsvImportRequest) -> dict:
    inst, membership = _require_membership(db, user, institution_id, ADMIN_ROLES | {"department_admin"})
    dept_uuid = _parse_uuid(payload.department_id, "department_id") or membership.department_id
    prog_uuid = _parse_uuid(payload.program_id, "program_id")
    batch_uuid = _parse_uuid(payload.batch_id, "batch_id")

    reader = csv.DictReader(io.StringIO(payload.csv_text.strip()))
    if not reader.fieldnames or "email" not in [f.strip().lower() for f in reader.fieldnames]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="CSV must include 'email' and 'full_name' columns")

    imported = 0
    skipped = 0
    errors: list[str] = []
    for idx, row in enumerate(reader, start=2):
        norm_row = {(k or "").strip().lower(): (v or "").strip() for k, v in row.items()}
        email = norm_row.get("email", "").lower()
        full_name = norm_row.get("full_name") or norm_row.get("name") or ""
        if not email or not EMAIL_RE.match(email) or not full_name:
            skipped += 1
            errors.append(f"Row {idx}: invalid name or email")
            continue
        existing = db.scalar(
            select(StudentEnrollment).where(
                StudentEnrollment.institution_id == inst.id,
                StudentEnrollment.email == email,
            )
        )
        if existing:
            skipped += 1
            continue
        _enroll_student_row(
            db,
            inst,
            full_name=full_name,
            email=email,
            roll_number=norm_row.get("roll_number", ""),
            department_id=dept_uuid,
            program_id=prog_uuid,
            batch_id=batch_uuid,
            academic_year=norm_row.get("academic_year") or "2026-27",
            graduation_year=int(norm_row["graduation_year"]) if norm_row.get("graduation_year", "").isdigit() else 2027,
            skills=[x.strip() for x in norm_row.get("skills", "").split(";") if x.strip()],
        )
        imported += 1

    _audit(db, inst.id, user.id, "students_csv_imported", "student", "", {"imported": imported, "skipped": skipped})
    db.commit()
    return {"imported": imported, "skipped": skipped, "errors": errors[:20]}


def _serialize_student(s: StudentEnrollment) -> dict:
    return {
        "id": str(s.id),
        "userId": str(s.user_id) if s.user_id else None,
        "fullName": s.full_name,
        "email": s.email,
        "rollNumber": s.roll_number,
        "departmentId": str(s.department_id) if s.department_id else None,
        "programId": str(s.program_id) if s.program_id else None,
        "batchId": str(s.batch_id) if s.batch_id else None,
        "academicYear": s.academic_year,
        "graduationYear": s.graduation_year,
        "enrollmentStatus": s.enrollment_status,
        "guardianConsentRequired": s.guardian_consent_required,
        "guardianConsentStatus": s.guardian_consent_status,
        "skills": s.skills or [],
        "interests": s.interests or [],
        "targetRoles": s.target_roles or [],
        "readinessScore": s.readiness_score,
        "resumeCompleted": s.resume_completed,
        "assessmentsCompleted": s.assessments_completed,
        "interviewPracticeCount": s.interview_practice_count,
        "placementStatus": s.placement_status,
        "placedCompany": s.placed_company,
    }


def list_students(
    db: Session,
    user: User,
    institution_id: str,
    search: str = "",
    department_id: str = "",
) -> list[dict]:
    inst, membership = _require_membership(db, user, institution_id)
    stmt = select(StudentEnrollment).where(StudentEnrollment.institution_id == inst.id)

    if membership.role == "student":
        stmt = stmt.where(StudentEnrollment.user_id == user.id)
    elif membership.role in {"faculty", "department_admin"} and membership.department_id:
        stmt = stmt.where(StudentEnrollment.department_id == membership.department_id)
    elif department_id:
        dept_uuid = _parse_uuid(department_id, "department_id")
        stmt = stmt.where(StudentEnrollment.department_id == dept_uuid)

    rows = db.scalars(stmt.order_by(StudentEnrollment.created_at.desc())).all()
    q = search.strip().lower()
    if q:
        rows = [r for r in rows if q in r.full_name.lower() or q in r.email.lower() or q in r.roll_number.lower()]
    return [_serialize_student(r) for r in rows]


def update_student(db: Session, user: User, institution_id: str, enrollment_id: str, payload: StudentUpdateRequest) -> dict:
    inst, membership = _require_membership(db, user, institution_id)
    eid = _parse_uuid(enrollment_id, "enrollment_id")
    student = db.scalar(
        select(StudentEnrollment).where(StudentEnrollment.id == eid, StudentEnrollment.institution_id == inst.id)
    )
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    if membership.role == "student" and student.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Students can only update their own profile")
    if membership.role in {"faculty", "department_admin"} and membership.department_id and student.department_id != membership.department_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student outside your assigned department")

    if payload.skills is not None:
        student.skills = payload.skills
    if payload.interests is not None:
        student.interests = payload.interests
    if payload.target_roles is not None:
        student.target_roles = payload.target_roles
    if payload.resume_completed is not None:
        student.resume_completed = payload.resume_completed
    if payload.interview_practice_count is not None:
        student.interview_practice_count = payload.interview_practice_count
    if payload.readiness_score is not None and membership.role in STAFF_ROLES:
        student.readiness_score = payload.readiness_score
    if payload.enrollment_status is not None and membership.role in ADMIN_ROLES:
        student.enrollment_status = payload.enrollment_status
    if payload.placement_status is not None or payload.placed_company is not None:
        if membership.role not in PLACEMENT_ROLES:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only Placement Officers or Admins can verify placements")
        if payload.placement_status is not None:
            student.placement_status = payload.placement_status
        if payload.placed_company is not None:
            student.placed_company = payload.placed_company.strip()

    db.commit()
    db.refresh(student)
    return _serialize_student(student)


def create_assessment_campaign(db: Session, user: User, institution_id: str, payload: AssessmentCampaignCreateRequest) -> dict:
    inst, membership = _require_membership(db, user, institution_id, ADMIN_ROLES | {"department_admin", "placement_officer"})
    dept_uuid = _parse_uuid(payload.target_department_id, "target_department_id") or (
        membership.department_id if membership.role == "department_admin" else None
    )
    batch_uuid = _parse_uuid(payload.target_batch_id, "target_batch_id")

    campaign = AssessmentCampaign(
        institution_id=inst.id,
        title=payload.title.strip(),
        assessment_type=payload.assessment_type.strip(),
        target_department_id=dept_uuid,
        target_batch_id=batch_uuid,
        due_date=payload.due_date.strip(),
        created_by_user_id=user.id,
    )
    db.add(campaign)
    db.flush()

    stmt = select(StudentEnrollment).where(
        StudentEnrollment.institution_id == inst.id,
        StudentEnrollment.enrollment_status == "active",
    )
    if dept_uuid:
        stmt = stmt.where(StudentEnrollment.department_id == dept_uuid)
    if batch_uuid:
        stmt = stmt.where(StudentEnrollment.batch_id == batch_uuid)
    students = db.scalars(stmt).all()
    for st in students:
        db.add(
            AssessmentSubmission(
                institution_id=inst.id,
                campaign_id=campaign.id,
                enrollment_id=st.id,
                status="assigned",
            )
        )
        if st.user_id:
            db.add(
                InstitutionNotification(
                    institution_id=inst.id,
                    recipient_user_id=st.user_id,
                    category="assessment",
                    title=f"Assessment Assigned: {campaign.title}",
                    body=f"Complete {campaign.title} ({campaign.assessment_type}) by {campaign.due_date or 'the scheduled deadline'}.",
                )
            )
    _audit(db, inst.id, user.id, "assessment_campaign_created", "assessment_campaign", str(campaign.id), {"assignedCount": len(students)})
    db.commit()
    return {
        "id": str(campaign.id),
        "title": campaign.title,
        "assessmentType": campaign.assessment_type,
        "dueDate": campaign.due_date,
        "status": campaign.status,
        "assignedCount": len(students),
    }


def submit_assessment(db: Session, user: User, institution_id: str, campaign_id: str, payload: AssessmentSubmitRequest) -> dict:
    inst, _ = _require_membership(db, user, institution_id)
    cid = _parse_uuid(campaign_id, "campaign_id")
    student = db.scalar(
        select(StudentEnrollment).where(
            StudentEnrollment.institution_id == inst.id,
            StudentEnrollment.user_id == user.id,
        )
    )
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student enrollment not found")

    sub = db.scalar(
        select(AssessmentSubmission).where(
            AssessmentSubmission.institution_id == inst.id,
            AssessmentSubmission.campaign_id == cid,
            AssessmentSubmission.enrollment_id == student.id,
        )
    )
    if not sub:
        sub = AssessmentSubmission(
            institution_id=inst.id,
            campaign_id=cid,
            enrollment_id=student.id,
        )
        db.add(sub)

    was_submitted = sub.status == "submitted"
    sub.status = "submitted"
    sub.score_pct = payload.score_pct
    sub.strengths = payload.strengths
    sub.skill_gaps = payload.skill_gaps
    sub.recommended_paths = payload.recommended_paths
    sub.responses = payload.responses
    sub.submitted_at = _utcnow()

    if not was_submitted:
        student.assessments_completed += 1
    student.readiness_score = min(100, max(student.readiness_score, int(payload.score_pct * 0.7) + (20 if student.resume_completed else 0)))
    db.commit()
    return {
        "campaignId": str(cid),
        "enrollmentId": str(student.id),
        "status": sub.status,
        "scorePct": sub.score_pct,
        "strengths": sub.strengths,
        "skillGaps": sub.skill_gaps,
        "recommendedPaths": sub.recommended_paths,
    }


def create_campus_program(db: Session, user: User, institution_id: str, payload: CampusProgramCreateRequest) -> dict:
    inst, membership = _require_membership(db, user, institution_id, STAFF_ROLES)
    dept_uuid = _parse_uuid(payload.department_id, "department_id") or (
        membership.department_id if membership.role in {"department_admin", "faculty"} else None
    )
    prog = CampusProgram(
        institution_id=inst.id,
        title=payload.title.strip(),
        category=payload.category.strip(),
        objectives=payload.objectives.strip(),
        department_id=dept_uuid,
        duration_weeks=payload.duration_weeks,
        milestones=payload.milestones,
        faculty_user_id=user.id,
    )
    db.add(prog)
    db.flush()

    stmt = select(StudentEnrollment).where(
        StudentEnrollment.institution_id == inst.id,
        StudentEnrollment.enrollment_status == "active",
    )
    if dept_uuid:
        stmt = stmt.where(StudentEnrollment.department_id == dept_uuid)
    students = db.scalars(stmt).all()
    for st in students:
        db.add(
            ProgramParticipation(
                institution_id=inst.id,
                campus_program_id=prog.id,
                enrollment_id=st.id,
                progress_pct=0,
                status="enrolled",
            )
        )
    _audit(db, inst.id, user.id, "campus_program_created", "campus_program", str(prog.id))
    db.commit()
    return {
        "id": str(prog.id),
        "title": prog.title,
        "category": prog.category,
        "objectives": prog.objectives,
        "durationWeeks": prog.duration_weeks,
        "milestones": prog.milestones,
        "enrolledCount": len(students),
    }


def update_program_progress(db: Session, user: User, institution_id: str, program_id: str, payload: ProgramProgressUpdateRequest) -> dict:
    inst, membership = _require_membership(db, user, institution_id)
    pid = _parse_uuid(program_id, "program_id")
    eid = _parse_uuid(payload.enrollment_id, "enrollment_id")
    part = db.scalar(
        select(ProgramParticipation).where(
            ProgramParticipation.institution_id == inst.id,
            ProgramParticipation.campus_program_id == pid,
            ProgramParticipation.enrollment_id == eid,
        )
    )
    if not part:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Participation record not found")

    if membership.role == "student":
        st = db.scalar(select(StudentEnrollment).where(StudentEnrollment.id == eid, StudentEnrollment.user_id == user.id))
        if not st:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot update another student's progress")

    part.progress_pct = payload.progress_pct
    part.completed_milestones = payload.completed_milestones
    part.status = payload.status
    db.commit()
    return {
        "campusProgramId": str(pid),
        "enrollmentId": str(eid),
        "progressPct": part.progress_pct,
        "status": part.status,
    }


def add_faculty_note(db: Session, user: User, institution_id: str, payload: FacultyNoteCreateRequest) -> dict:
    inst, membership = _require_membership(db, user, institution_id, STAFF_ROLES)
    eid = _parse_uuid(payload.enrollment_id, "enrollment_id")
    student = db.scalar(
        select(StudentEnrollment).where(StudentEnrollment.id == eid, StudentEnrollment.institution_id == inst.id)
    )
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    if membership.role in {"faculty", "department_admin"} and membership.department_id and student.department_id != membership.department_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student outside your assigned department")

    note = FacultyNote(
        institution_id=inst.id,
        enrollment_id=student.id,
        author_user_id=user.id,
        note_type=payload.note_type,
        content=payload.content.strip(),
    )
    db.add(note)
    _audit(db, inst.id, user.id, "faculty_note_added", "student", str(student.id), {"noteType": payload.note_type})
    db.commit()
    db.refresh(note)
    return {"id": str(note.id), "enrollmentId": str(note.enrollment_id), "noteType": note.note_type, "content": note.content}


def export_report_csv(db: Session, user: User, institution_id: str) -> str:
    inst, _ = _require_membership(db, user, institution_id, STAFF_ROLES - {"faculty"})
    students = db.scalars(select(StudentEnrollment).where(StudentEnrollment.institution_id == inst.id)).all()
    depts = {d.id: d.name for d in db.scalars(select(Department).where(Department.institution_id == inst.id)).all()}

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Full Name", "Email", "Department", "Academic Year", "Status", "Readiness Score", "Resume Completed", "Assessments Completed", "Placement Status", "Verified Company"])
    for s in students:
        writer.writerow([
            _sanitize_csv_cell(s.full_name),
            _sanitize_csv_cell(s.email),
            _sanitize_csv_cell(depts.get(s.department_id, "Unassigned")),
            _sanitize_csv_cell(s.academic_year),
            _sanitize_csv_cell(s.enrollment_status),
            s.readiness_score,
            "Yes" if s.resume_completed else "No",
            s.assessments_completed,
            _sanitize_csv_cell(s.placement_status),
            _sanitize_csv_cell(s.placed_company),
        ])
    _audit(db, inst.id, user.id, "institutional_report_exported", "report", "csv", {"rows": len(students)})
    db.commit()
    return buf.getvalue()


def get_dashboard(db: Session, user: User, institution_id: str) -> dict:
    inst, membership = _require_membership(db, user, institution_id)
    campuses = db.scalars(select(Campus).where(Campus.institution_id == inst.id)).all()
    departments = db.scalars(select(Department).where(Department.institution_id == inst.id)).all()
    programs = db.scalars(select(AcademicProgram).where(AcademicProgram.institution_id == inst.id)).all()
    batches = db.scalars(select(AcademicBatch).where(AcademicBatch.institution_id == inst.id)).all()
    all_students = db.scalars(select(StudentEnrollment).where(StudentEnrollment.institution_id == inst.id)).all()
    campaigns = db.scalars(select(AssessmentCampaign).where(AssessmentCampaign.institution_id == inst.id)).all()
    submissions = db.scalars(select(AssessmentSubmission).where(AssessmentSubmission.institution_id == inst.id)).all()
    campus_programs = db.scalars(select(CampusProgram).where(CampusProgram.institution_id == inst.id)).all()
    participations = db.scalars(select(ProgramParticipation).where(ProgramParticipation.institution_id == inst.id)).all()
    notes = db.scalars(
        select(FacultyNote).where(FacultyNote.institution_id == inst.id).order_by(FacultyNote.created_at.desc()).limit(20)
    ).all()
    notifications = db.scalars(
        select(InstitutionNotification)
        .where(InstitutionNotification.institution_id == inst.id)
        .order_by(InstitutionNotification.created_at.desc())
        .limit(15)
    ).all()

    # Role-scoped student visibility
    if membership.role == "student":
        visible_students = [s for s in all_students if s.user_id == user.id]
        visible_notes = []
    elif membership.role in {"faculty", "department_admin"} and membership.department_id:
        visible_students = [s for s in all_students if s.department_id == membership.department_id]
        visible_ids = {s.id for s in visible_students}
        visible_notes = [n for n in notes if n.enrollment_id in visible_ids]
    else:
        visible_students = all_students
        visible_notes = notes

    enrolled_count = len(visible_students)
    active_count = sum(1 for s in visible_students if s.enrollment_status == "active")
    participant_ids = {sub.enrollment_id for sub in submissions if sub.status in {"in_progress", "submitted"}}
    completer_ids = {sub.enrollment_id for sub in submissions if sub.status == "submitted"}
    prog_participant_ids = {p.enrollment_id for p in participations}
    job_ready_count = sum(1 for s in visible_students if s.readiness_score >= 70 and s.resume_completed)
    verified_placed_count = sum(1 for s in visible_students if s.placement_status == "verified_placed")

    # Department analytics with minimum group-size safeguard
    dept_analytics = []
    for d in departments:
        d_students = [s for s in all_students if s.department_id == d.id]
        if membership.role == "student" and not any(s.user_id == user.id for s in d_students):
            continue
        count = len(d_students)
        suppressed = 0 < count < MIN_GROUP_SIZE and membership.role not in ADMIN_ROLES
        dept_analytics.append({
            "departmentId": str(d.id),
            "name": d.name,
            "code": d.code,
            "studentCount": count,
            "privacySuppressed": suppressed,
            "avgReadiness": None if suppressed else (round(sum(s.readiness_score for s in d_students) / count) if count else 0),
            "jobReadyCount": None if suppressed else sum(1 for s in d_students if s.readiness_score >= 70 and s.resume_completed),
        })

    return {
        "institution": {
            "id": str(inst.id),
            "tenantId": str(inst.tenant_id),
            "name": inst.name,
            "slug": inst.slug,
            "institutionType": inst.institution_type,
            "officialEmail": inst.official_email,
            "website": inst.website,
            "contactPerson": inst.contact_person,
            "address": inst.address,
            "campusCount": inst.campus_count,
            "estimatedStudents": inst.estimated_students,
            "setupStep": inst.setup_step,
            "setupCompleted": inst.setup_completed,
            "branding": inst.branding_json or {},
        },
        "myRole": membership.role,
        "myDepartmentId": str(membership.department_id) if membership.department_id else None,
        "metrics": {
            "enrolledStudents": enrolled_count,
            "activeStudents": active_count,
            "departmentCount": len(departments),
            "courseCount": len(programs),
            "batchCount": len(batches),
            "assessmentCampaigns": len(campaigns),
            "assessmentParticipants": len(participant_ids),
            "assessmentCompleters": len(completer_ids),
            "campusPrograms": len(campus_programs),
            "programParticipants": len(prog_participant_ids),
            "jobReadyStudents": job_ready_count,
            "verifiedPlacedStudents": verified_placed_count,
        },
        "campuses": [{"id": str(c.id), "name": c.name, "location": c.location} for c in campuses],
        "departments": [{"id": str(d.id), "name": d.name, "code": d.code} for d in departments],
        "programs": [
            {"id": str(p.id), "name": p.name, "degreeLevel": p.degree_level, "durationYears": p.duration_years, "departmentId": str(p.department_id) if p.department_id else None}
            for p in programs
        ],
        "batches": [
            {"id": str(b.id), "batchName": b.batch_name, "academicYear": b.academic_year, "graduationYear": b.graduation_year, "programId": str(b.program_id) if b.program_id else None}
            for b in batches
        ],
        "students": [_serialize_student(s) for s in visible_students[:50]],
        "assessmentCampaigns": [
            {"id": str(c.id), "title": c.title, "assessmentType": c.assessment_type, "dueDate": c.due_date, "status": c.status}
            for c in campaigns
        ],
        "campusPrograms": [
            {"id": str(cp.id), "title": cp.title, "category": cp.category, "objectives": cp.objectives, "durationWeeks": cp.duration_weeks, "milestones": cp.milestones or [], "status": cp.status}
            for cp in campus_programs
        ],
        "departmentAnalytics": dept_analytics,
        "facultyNotes": [
            {"id": str(n.id), "enrollmentId": str(n.enrollment_id), "noteType": n.note_type, "content": n.content}
            for n in visible_notes
        ],
        "notifications": [
            {"id": str(nt.id), "category": nt.category, "title": nt.title, "body": nt.body, "isRead": nt.is_read}
            for nt in notifications
            if nt.recipient_user_id is None or nt.recipient_user_id == user.id
        ],
    }
