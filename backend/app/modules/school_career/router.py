from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.modules.school_career import agents, service
from app.modules.school_career.schemas import (
    ActivitySubmitRequest,
    CounsellorAssignRequest,
    CounsellorNoteRequest,
    GuideAskRequest,
    ParentConsentUpdateRequest,
    ParentLinkRequest,
    SchoolClassCreateRequest,
    SchoolEnrollRequest,
    SchoolOrgCreateRequest,
    StreamGuidanceRequest,
    StudentOnboardRequest,
)

router = APIRouter(prefix="/programs/school-career", tags=["Program 01: School Career Programs"])


@router.get("/catalog")
def read_catalog(stage: str | None = None) -> dict:
    return service.list_catalog_data(stage)


@router.get("/dashboard")
def read_student_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.get_student_dashboard(db, user)


@router.put("/student")
def save_student_onboarding(
    payload: StudentOnboardRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.upsert_student_profile(db, user, payload)


@router.delete("/student", status_code=status.HTTP_204_NO_CONTENT)
def delete_student_data(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    service.delete_student_career_data(db, user)


@router.post("/activities", status_code=status.HTTP_201_CREATED)
def submit_activity(
    payload: ActivitySubmitRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.submit_discovery_activity(db, user, payload)


@router.post("/stream-guidance", status_code=status.HTTP_201_CREATED)
def run_stream_guidance(
    payload: StreamGuidanceRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.generate_stream_guidance(db, user, payload)


@router.post("/guide")
def ask_guide(
    payload: GuideAskRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return agents.ask_school_career_guide(db, user, payload.message)


# ---------- Parent / Guardian Routes ----------

@router.get("/parent/dashboard")
def read_parent_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.get_parent_dashboard(db, user)


@router.post("/parent/link", status_code=status.HTTP_201_CREATED)
def link_parent(
    payload: ParentLinkRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.link_parent_to_student(db, user, payload.student_email, payload.relationship_label)


@router.put("/parent/controls")
def update_parent_controls(
    payload: ParentConsentUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.update_parent_controls(db, user, payload)


# ---------- Counsellor Routes ----------

@router.get("/counsellor/dashboard")
def read_counsellor_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.get_counsellor_dashboard(db, user)


@router.post("/counsellor/assign", status_code=status.HTTP_201_CREATED)
def assign_counsellor(
    payload: CounsellorAssignRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.assign_counsellor_to_student(db, user, payload.student_email)


@router.post("/counsellor/notes", status_code=status.HTTP_201_CREATED)
def add_counsellor_note(
    payload: CounsellorNoteRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.add_counsellor_note(db, user, payload)


# ---------- School Admin Routes ----------

@router.get("/school-admin/dashboard")
def read_school_admin_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_or_get_school_org(db, user)


@router.post("/school-admin/organization", status_code=status.HTTP_201_CREATED)
def create_school_org(
    payload: SchoolOrgCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.create_or_get_school_org(db, user, payload)


@router.post("/school-admin/classes", status_code=status.HTTP_201_CREATED)
def create_school_class(
    payload: SchoolClassCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.add_school_class(db, user, payload)


@router.post("/school-admin/enroll")
def enroll_student(
    payload: SchoolEnrollRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.enroll_student_in_school(db, user, payload.student_email, payload.school_class_id)
