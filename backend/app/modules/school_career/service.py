import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.school_career.catalog import (
    DEGREES_CATALOG,
    GRADES_3_7_ACTIVITIES,
    SCHOLARSHIPS_CATALOG,
    SIMULATION_SCENARIOS,
    STREAMS_CATALOG,
    SUBJECT_CAREER_MAP,
)
from app.modules.school_career.models import (
    ConsentRecord,
    CounsellingNote,
    CounsellorAssignment,
    GuidanceReport,
    SchoolClass,
    SchoolOrganization,
    StudentActivity,
    StudentGuardianLink,
    StudentProfile,
    StudentProgressEvent,
)
from app.modules.school_career.schemas import (
    ActivitySubmitRequest,
    CounsellorNoteRequest,
    ParentConsentUpdateRequest,
    SchoolClassCreateRequest,
    SchoolOrgCreateRequest,
    StreamGuidanceRequest,
    StudentOnboardRequest,
)
from app.services.audit_service import log_audit
from app.services.profile_service import build_profile_dto


def stage_for_grade(grade: int) -> str:
    if grade <= 7:
        return "grades_3_7"
    if grade <= 10:
        return "grades_8_10"
    return "grades_11_12"


def _student_to_dict(s: StudentProfile) -> dict:
    return {
        "id": str(s.id),
        "userId": str(s.user_id),
        "organizationId": str(s.organization_id) if s.organization_id else None,
        "schoolClassId": str(s.school_class_id) if s.school_class_id else None,
        "studentName": s.student_name,
        "gradeNumber": s.grade_number,
        "stage": s.stage,
        "board": s.board,
        "learningStyle": s.learning_style,
        "interests": s.interests or [],
        "favoriteSubjects": s.favorite_subjects or [],
        "strengths": s.strengths or [],
        "goals": s.goals or "",
        "guardianEmail": s.guardian_email,
        "guardianConsentGranted": s.guardian_consent_granted,
        "isPrivate": s.is_private,
        "updatedAt": s.updated_at.isoformat(),
    }


def get_student_profile(db: Session, user: User) -> StudentProfile | None:
    return db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))


def upsert_student_profile(db: Session, user: User, payload: StudentOnboardRequest) -> dict:
    stage = stage_for_grade(payload.grade_number)
    if stage == "grades_3_7" and not payload.guardian_consent_granted:
        raise AppError(422, "GUARDIAN_CONSENT_REQUIRED", "Adult/guardian consent is required for Grades 3–7 learners.")

    student = get_student_profile(db, user)
    if student is None:
        student = StudentProfile(user_id=user.id, is_private=True)
        db.add(student)

    student.student_name = payload.student_name.strip()
    student.grade_number = payload.grade_number
    student.stage = stage
    student.board = payload.board.strip()
    student.learning_style = payload.learning_style.strip()
    student.interests = payload.interests
    student.favorite_subjects = payload.favorite_subjects
    student.strengths = payload.strengths
    student.goals = payload.goals.strip()
    student.guardian_email = payload.guardian_email.strip().lower() if payload.guardian_email else None
    student.guardian_consent_granted = payload.guardian_consent_granted
    db.flush()

    db.add(
        ConsentRecord(
            student_id=student.id,
            actor_user_id=user.id,
            consent_type="student_onboarding_consent",
            granted=payload.guardian_consent_granted,
            notes=f"Stage {stage}, Grade {payload.grade_number}",
        )
    )
    db.add(
        StudentProgressEvent(
            student_id=student.id,
            event_type="onboarding_updated",
            label=f"Updated Grade {payload.grade_number} ({stage}) discovery profile",
        )
    )
    log_audit(db, user_id=user.id, action="school_career.student_onboarded", resource_type="sc_student", resource_id=str(student.id))
    db.commit()
    db.refresh(student)
    return _student_to_dict(student)


def get_student_dashboard(db: Session, user: User) -> dict:
    base_profile = build_profile_dto(db, user)
    student = get_student_profile(db, user)
    if student is None:
        return {
            "user": {"displayName": base_profile.display_name, "email": base_profile.email},
            "student": None,
            "activities": [],
            "reports": [],
            "progressEvents": [],
            "potentialProfile": None,
            "catalogSummary": {
                "activitiesCount": len(GRADES_3_7_ACTIVITIES),
                "streamsCount": len(STREAMS_CATALOG),
                "degreesCount": len(DEGREES_CATALOG),
            },
        }

    activities = db.scalars(
        select(StudentActivity).where(StudentActivity.student_id == student.id).order_by(desc(StudentActivity.completed_at))
    ).all()
    reports = db.scalars(
        select(GuidanceReport).where(GuidanceReport.student_id == student.id).order_by(desc(GuidanceReport.created_at))
    ).all()
    events = db.scalars(
        select(StudentProgressEvent).where(StudentProgressEvent.student_id == student.id).order_by(desc(StudentProgressEvent.created_at)).limit(15)
    ).all()

    demonstrated: list[str] = []
    for act in activities:
        for st in act.demonstrated_strengths or []:
            if st not in demonstrated:
                demonstrated.append(st)

    total_activities = len(GRADES_3_7_ACTIVITIES)
    completed_keys = {a.activity_key for a in activities}
    discovery_pct = round((len(completed_keys) / total_activities) * 100) if total_activities else 0

    return {
        "user": {"displayName": base_profile.display_name, "email": base_profile.email},
        "student": _student_to_dict(student),
        "activities": [
            {
                "id": str(a.id),
                "activityKey": a.activity_key,
                "title": a.title,
                "category": a.category,
                "stage": a.stage,
                "responses": a.responses,
                "demonstratedStrengths": a.demonstrated_strengths or [],
                "completedAt": a.completed_at.isoformat(),
            }
            for a in activities
        ],
        "reports": [
            {
                "id": str(r.id),
                "reportType": r.report_type,
                "title": r.title,
                "evidenceUsed": r.evidence_used or [],
                "recommendations": r.recommendations or [],
                "reasoning": r.reasoning,
                "reviewStatus": r.review_status,
                "createdAt": r.created_at.isoformat(),
            }
            for r in reports
        ],
        "progressEvents": [
            {"id": str(ev.id), "eventType": ev.event_type, "label": ev.label, "createdAt": ev.created_at.isoformat()}
            for ev in events
        ],
        "potentialProfile": {
            "expressedInterests": student.interests or [],
            "completedActivitiesCount": len(completed_keys),
            "totalActivities": total_activities,
            "discoveryProgress": discovery_pct,
            "demonstratedStrengths": demonstrated or (student.strengths or []),
            "recommendedNext": [a["title"] for a in GRADES_3_7_ACTIVITIES if a["key"] not in completed_keys][:3],
            "safetyNote": "Discovery insights reflect expressed preferences and activities only—never permanent labels or psychological diagnoses.",
        },
    }


def submit_discovery_activity(db: Session, user: User, payload: ActivitySubmitRequest) -> dict:
    student = get_student_profile(db, user)
    if student is None:
        raise AppError(404, "STUDENT_PROFILE_REQUIRED", "Please complete Student Onboarding first.")

    act_def = next((a for a in GRADES_3_7_ACTIVITIES if a["key"] == payload.activity_key), None)
    if act_def is None:
        raise AppError(404, "ACTIVITY_NOT_FOUND", "Discovery activity not found.")

    opt = next((o for o in act_def["options"] if o["id"] == payload.selected_option_id), None)
    if opt is None:
        raise AppError(422, "INVALID_OPTION", "Selected option does not belong to this activity.")

    strengths = [opt["strength"]]
    act = StudentActivity(
        student_id=student.id,
        activity_key=act_def["key"],
        title=act_def["title"],
        category=act_def["category"],
        stage=student.stage,
        responses={"selectedOptionId": opt["id"], "selectedLabel": opt["label"], "reflectionNote": payload.reflection_note},
        demonstrated_strengths=strengths,
    )
    db.add(act)
    # Append newly demonstrated strength without duplicating
    cur_strengths = list(student.strengths or [])
    if opt["strength"] not in cur_strengths:
        cur_strengths.append(opt["strength"])
        student.strengths = cur_strengths

    db.add(
        StudentProgressEvent(
            student_id=student.id,
            event_type="activity_completed",
            label=f"Completed '{act_def['title']}' ({opt['strength']})",
        )
    )
    db.commit()
    db.refresh(act)
    return {
        "id": str(act.id),
        "activityKey": act.activity_key,
        "title": act.title,
        "demonstratedStrengths": act.demonstrated_strengths,
        "encouragement": f"Awesome work! Your response highlights curiosity in {opt['strength']}. Keep exploring!",
    }


def generate_stream_guidance(db: Session, user: User, payload: StreamGuidanceRequest) -> dict:
    student = get_student_profile(db, user)
    if student is None:
        raise AppError(404, "STUDENT_PROFILE_REQUIRED", "Please complete Student Onboarding first.")

    subjects = set(s.lower() for s in (payload.favorite_subjects or student.favorite_subjects or []))
    interests = set(i.lower() for i in (payload.interests or student.interests or []))
    combined = subjects | interests

    scored: list[tuple[int, dict]] = []
    for st in STREAMS_CATALOG:
        score = 1
        reasons: list[str] = []
        st_text = " ".join(st["subjects"] + st["academicPathways"]).lower()
        for token in combined:
            if token and token in st_text:
                score += 2
                reasons.append(token.title())
        scored.append((score, {
            "streamId": st["id"],
            "streamName": st["name"],
            "matchSignal": "High alignment" if score >= 5 else ("Moderate alignment" if score >= 3 else "Worth exploring"),
            "why": f"Aligns with your stated interest/subjects: {', '.join(reasons) if reasons else 'broad exploration'}.",
            "verificationNote": st["verificationNote"],
        }))

    scored.sort(key=lambda x: x[0], reverse=True)
    recs = [item[1] for item in scored[:3]]
    evidence = [
        f"Favorite subjects: {', '.join(payload.favorite_subjects or student.favorite_subjects or ['Not specified'])}",
        f"Expressed interests: {', '.join(payload.interests or student.interests or ['Not specified'])}",
        f"Learning preference: {payload.learning_preference}",
    ]
    reasoning = (
        "Recommendations combine your stated subject interests, learning preferences, and student notes — "
        "never marks alone. Discuss these options with your parents and a school counsellor."
    )

    rep = GuidanceReport(
        student_id=student.id,
        report_type="stream_clarity",
        title="Grades 8–10 Explainable Stream Clarity Report",
        evidence_used=evidence,
        recommendations=recs,
        reasoning=reasoning,
        review_status="pending_review",
    )
    db.add(rep)
    db.add(StudentProgressEvent(student_id=student.id, event_type="stream_report_generated", label="Generated Explainable Stream Clarity Report"))
    log_audit(db, user_id=user.id, action="school_career.stream_guidance", resource_type="sc_report", resource_id=str(student.id))
    db.commit()
    db.refresh(rep)
    return {
        "id": str(rep.id),
        "title": rep.title,
        "evidenceUsed": rep.evidence_used,
        "recommendations": rep.recommendations,
        "reasoning": rep.reasoning,
        "reviewStatus": rep.review_status,
    }


def list_catalog_data(stage: str | None = None) -> dict:
    return {
        "activities": GRADES_3_7_ACTIVITIES,
        "streams": STREAMS_CATALOG,
        "degrees": DEGREES_CATALOG,
        "scholarships": SCHOLARSHIPS_CATALOG,
        "subjectCareerMap": SUBJECT_CAREER_MAP,
        "simulations": SIMULATION_SCENARIOS,
        "stage": stage,
    }


# ---------- Parent / Guardian Workspace ----------

def link_parent_to_student(db: Session, parent_user: User, student_email: str, relationship_label: str) -> dict:
    target_user = db.scalar(select(User).where(User.email == student_email.lower().strip()))
    if target_user is None:
        raise AppError(404, "STUDENT_NOT_FOUND", "No student account found with that email.")
    student = db.scalar(select(StudentProfile).where(StudentProfile.user_id == target_user.id))
    if student is None:
        raise AppError(404, "STUDENT_PROFILE_NOT_FOUND", "Student has not created a School Career profile yet.")

    # Authorization: either student listed parent's guardian_email OR parent already has active link
    if student.guardian_email and student.guardian_email.lower() != parent_user.email.lower():
        raise AppError(403, "GUARDIAN_NOT_AUTHORIZED", "Your email is not listed as the student's authorized guardian.")
    if not student.guardian_email and student.user_id != parent_user.id:
        raise AppError(403, "GUARDIAN_EMAIL_REQUIRED", "Student must list your email as their authorized guardian first.")

    link = db.scalar(
        select(StudentGuardianLink).where(
            StudentGuardianLink.student_id == student.id,
            StudentGuardianLink.parent_user_id == parent_user.id,
        )
    )
    if link is None:
        link = StudentGuardianLink(
            student_id=student.id,
            parent_user_id=parent_user.id,
            relationship_label=relationship_label,
            status="active",
        )
        db.add(link)
        log_audit(db, user_id=parent_user.id, action="school_career.parent_linked", resource_type="sc_student", resource_id=str(student.id))
        db.commit()
        db.refresh(link)
    return {"linkId": str(link.id), "studentId": str(student.id), "studentName": student.student_name, "status": link.status}


def get_parent_dashboard(db: Session, parent_user: User) -> dict:
    links = db.scalars(
        select(StudentGuardianLink).where(StudentGuardianLink.parent_user_id == parent_user.id, StudentGuardianLink.status == "active")
    ).all()
    items = []
    for ln in links:
        st = db.get(StudentProfile, ln.student_id)
        if not st:
            continue
        acts = db.scalars(select(StudentActivity).where(StudentActivity.student_id == st.id)).all()
        reps = db.scalars(select(GuidanceReport).where(GuidanceReport.student_id == st.id).order_by(desc(GuidanceReport.created_at))).all()
        notes = db.scalars(
            select(CounsellingNote).where(CounsellingNote.student_id == st.id, CounsellingNote.share_with_parent.is_(True))
        ).all()
        items.append({
            "linkId": str(ln.id),
            "notifyProgress": ln.notify_progress,
            "discussionNotes": ln.discussion_notes,
            "student": _student_to_dict(st),
            "completedActivities": len(acts),
            "reports": [{"id": str(r.id), "title": r.title, "reasoning": r.reasoning, "recommendations": r.recommendations} for r in reps],
            "counsellorFeedback": [{"id": str(n.id), "summary": n.summary, "recommendations": n.recommendations} for n in notes],
        })
    return {"linkedStudents": items}


def update_parent_controls(db: Session, parent_user: User, payload: ParentConsentUpdateRequest) -> dict:
    st_uuid = uuid.UUID(payload.student_id)
    link = db.scalar(
        select(StudentGuardianLink).where(
            StudentGuardianLink.student_id == st_uuid,
            StudentGuardianLink.parent_user_id == parent_user.id,
            StudentGuardianLink.status == "active",
        )
    )
    if link is None:
        raise AppError(403, "FORBIDDEN", "You are not authorized to manage this student.")
    st = db.get(StudentProfile, st_uuid)
    if st is None:
        raise AppError(404, "STUDENT_NOT_FOUND", "Student not found.")

    if payload.guardian_consent_granted is not None:
        st.guardian_consent_granted = payload.guardian_consent_granted
        db.add(ConsentRecord(student_id=st.id, actor_user_id=parent_user.id, consent_type="parent_consent_update", granted=payload.guardian_consent_granted))
    if payload.is_private is not None:
        st.is_private = payload.is_private
    if payload.notify_progress is not None:
        link.notify_progress = payload.notify_progress
    if payload.discussion_notes is not None:
        link.discussion_notes = payload.discussion_notes

    log_audit(db, user_id=parent_user.id, action="school_career.parent_controls_updated", resource_type="sc_student", resource_id=str(st.id))
    db.commit()
    return {"updated": True, "guardianConsentGranted": st.guardian_consent_granted, "isPrivate": st.is_private}


# ---------- Counsellor Workspace ----------

def assign_counsellor_to_student(db: Session, counsellor_user: User, student_email: str) -> dict:
    target_user = db.scalar(select(User).where(User.email == student_email.lower().strip()))
    if target_user is None:
        raise AppError(404, "STUDENT_NOT_FOUND", "No student found for this email.")
    st = db.scalar(select(StudentProfile).where(StudentProfile.user_id == target_user.id))
    if st is None:
        raise AppError(404, "STUDENT_PROFILE_NOT_FOUND", "Student profile not found.")
    if not st.guardian_consent_granted and st.stage == "grades_3_7":
        raise AppError(403, "CONSENT_REQUIRED", "Guardian consent is required before counsellor access for Grades 3–7.")

    assign = db.scalar(
        select(CounsellorAssignment).where(
            CounsellorAssignment.student_id == st.id,
            CounsellorAssignment.counsellor_user_id == counsellor_user.id,
        )
    )
    if assign is None:
        assign = CounsellorAssignment(student_id=st.id, counsellor_user_id=counsellor_user.id, status="active")
        db.add(assign)
        log_audit(db, user_id=counsellor_user.id, action="school_career.counsellor_assigned", resource_type="sc_student", resource_id=str(st.id))
        db.commit()
    return {"studentId": str(st.id), "studentName": st.student_name}


def get_counsellor_dashboard(db: Session, counsellor_user: User) -> dict:
    assigns = db.scalars(
        select(CounsellorAssignment).where(
            CounsellorAssignment.counsellor_user_id == counsellor_user.id,
            CounsellorAssignment.status == "active",
        )
    ).all()
    students = []
    for a in assigns:
        st = db.get(StudentProfile, a.student_id)
        if not st:
            continue
        reps = db.scalars(select(GuidanceReport).where(GuidanceReport.student_id == st.id)).all()
        notes = db.scalars(select(CounsellingNote).where(CounsellingNote.student_id == st.id, CounsellingNote.counsellor_user_id == counsellor_user.id)).all()
        students.append({
            "student": _student_to_dict(st),
            "followUpStatus": a.follow_up_status,
            "reports": [{"id": str(r.id), "title": r.title, "reviewStatus": r.review_status, "reasoning": r.reasoning} for r in reps],
            "notes": [{"id": str(n.id), "summary": n.summary, "recommendations": n.recommendations, "shareWithParent": n.share_with_parent} for n in notes],
        })
    return {"assignedStudents": students}


def add_counsellor_note(db: Session, counsellor_user: User, payload: CounsellorNoteRequest) -> dict:
    st_uuid = uuid.UUID(payload.student_id)
    assign = db.scalar(
        select(CounsellorAssignment).where(
            CounsellorAssignment.student_id == st_uuid,
            CounsellorAssignment.counsellor_user_id == counsellor_user.id,
            CounsellorAssignment.status == "active",
        )
    )
    if assign is None:
        raise AppError(403, "FORBIDDEN", "You are not assigned to this student.")

    note = CounsellingNote(
        student_id=st_uuid,
        counsellor_user_id=counsellor_user.id,
        summary=payload.summary.strip(),
        recommendations=payload.recommendations.strip(),
        share_with_parent=payload.share_with_parent,
    )
    db.add(note)
    assign.follow_up_status = payload.follow_up_status
    for r in db.scalars(select(GuidanceReport).where(GuidanceReport.student_id == st_uuid)).all():
        r.review_status = "reviewed"
    log_audit(db, user_id=counsellor_user.id, action="school_career.counsellor_note_added", resource_type="sc_student", resource_id=str(st_uuid))
    db.commit()
    db.refresh(note)
    return {"id": str(note.id), "summary": note.summary}


# ---------- School Admin Workspace (Organization-Isolated) ----------

def create_or_get_school_org(db: Session, admin_user: User, payload: SchoolOrgCreateRequest | None = None) -> dict:
    org = db.scalar(select(SchoolOrganization).where(SchoolOrganization.admin_user_id == admin_user.id))
    if org is None:
        if payload is None:
            return {"organization": None, "classes": [], "enrolledStudents": []}
        org = SchoolOrganization(
            admin_user_id=admin_user.id,
            name=payload.name.strip(),
            board=payload.board.strip(),
            city=payload.city.strip(),
        )
        db.add(org)
        log_audit(db, user_id=admin_user.id, action="school_career.org_created", resource_type="sc_org")
        db.commit()
        db.refresh(org)

    classes = db.scalars(select(SchoolClass).where(SchoolClass.organization_id == org.id)).all()
    students = db.scalars(select(StudentProfile).where(StudentProfile.organization_id == org.id)).all()
    return {
        "organization": {"id": str(org.id), "name": org.name, "board": org.board, "city": org.city},
        "classes": [{"id": str(c.id), "gradeLabel": c.grade_label, "stage": c.stage} for c in classes],
        "enrolledStudents": [_student_to_dict(s) for s in students],
        "analytics": {
            "totalStudents": len(students),
            "consentGrantedCount": sum(1 for s in students if s.guardian_consent_granted),
            "byStage": {
                "grades_3_7": sum(1 for s in students if s.stage == "grades_3_7"),
                "grades_8_10": sum(1 for s in students if s.stage == "grades_8_10"),
                "grades_11_12": sum(1 for s in students if s.stage == "grades_11_12"),
            },
        },
    }


def add_school_class(db: Session, admin_user: User, payload: SchoolClassCreateRequest) -> dict:
    org = db.scalar(select(SchoolOrganization).where(SchoolOrganization.admin_user_id == admin_user.id))
    if org is None:
        raise AppError(404, "ORG_REQUIRED", "Create your school organization profile first.")
    cls = SchoolClass(organization_id=org.id, grade_label=payload.grade_label.strip(), stage=payload.stage)
    db.add(cls)
    db.commit()
    db.refresh(cls)
    return {"id": str(cls.id), "gradeLabel": cls.grade_label, "stage": cls.stage}


def enroll_student_in_school(db: Session, admin_user: User, student_email: str, school_class_id: str | None) -> dict:
    org = db.scalar(select(SchoolOrganization).where(SchoolOrganization.admin_user_id == admin_user.id))
    if org is None:
        raise AppError(404, "ORG_REQUIRED", "Create your school organization profile first.")
    target_user = db.scalar(select(User).where(User.email == student_email.lower().strip()))
    if target_user is None:
        raise AppError(404, "STUDENT_NOT_FOUND", "No student found for this email.")
    st = db.scalar(select(StudentProfile).where(StudentProfile.user_id == target_user.id))
    if st is None:
        raise AppError(404, "STUDENT_PROFILE_NOT_FOUND", "Student profile not found.")
    if st.organization_id is not None and st.organization_id != org.id:
        raise AppError(403, "CROSS_ORG_FORBIDDEN", "Student belongs to another school organization.")

    st.organization_id = org.id
    if school_class_id:
        cls = db.get(SchoolClass, uuid.UUID(school_class_id))
        if cls is None or cls.organization_id != org.id:
            raise AppError(403, "INVALID_CLASS", "Class does not belong to your organization.")
        st.school_class_id = cls.id
    log_audit(db, user_id=admin_user.id, action="school_career.student_enrolled", resource_type="sc_student", resource_id=str(st.id))
    db.commit()
    return _student_to_dict(st)


def delete_student_career_data(db: Session, user: User) -> None:
    st = get_student_profile(db, user)
    if st is not None:
        db.delete(st)
        log_audit(db, user_id=user.id, action="school_career.student_data_deleted", resource_type="sc_student")
        db.commit()
