from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.modules.institutions import agents, service
from app.modules.institutions.schemas import (
    AcademicBatchCreateRequest,
    AcademicProgramCreateRequest,
    AssessmentCampaignCreateRequest,
    AssessmentSubmitRequest,
    CampusCreateRequest,
    CampusProgramCreateRequest,
    CopilotQueryRequest,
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

router = APIRouter(prefix="/programs/institutions", tags=["Program 04: Educational Institutions"])


@router.get("/catalog")
def read_catalog() -> dict:
    return service.list_catalog()


@router.get("/my")
def read_my_institutions(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return {"institutions": service.list_my_institutions(db, user)}


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: InstitutionRegisterRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.register_institution(db, user, payload)


@router.get("/{institution_id}/dashboard")
def read_dashboard(institution_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.get_dashboard(db, user, institution_id)


@router.put("/{institution_id}/setup")
def save_setup(
    institution_id: str,
    payload: InstitutionSetupUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.update_setup(db, user, institution_id, payload)


@router.post("/{institution_id}/campuses", status_code=status.HTTP_201_CREATED)
def add_campus(
    institution_id: str,
    payload: CampusCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.create_campus(db, user, institution_id, payload)


@router.post("/{institution_id}/departments", status_code=status.HTTP_201_CREATED)
def add_department(
    institution_id: str,
    payload: DepartmentCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.create_department(db, user, institution_id, payload)


@router.post("/{institution_id}/academic-programs", status_code=status.HTTP_201_CREATED)
def add_academic_program(
    institution_id: str,
    payload: AcademicProgramCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.create_program(db, user, institution_id, payload)


@router.post("/{institution_id}/batches", status_code=status.HTTP_201_CREATED)
def add_batch(
    institution_id: str,
    payload: AcademicBatchCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.create_batch(db, user, institution_id, payload)


@router.post("/{institution_id}/staff/invite", status_code=status.HTTP_201_CREATED)
def invite_staff(
    institution_id: str,
    payload: StaffInviteRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.invite_staff(db, user, institution_id, payload)


@router.get("/{institution_id}/students")
def get_students(
    institution_id: str,
    search: str = Query(default=""),
    department_id: str = Query(default=""),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return {"students": service.list_students(db, user, institution_id, search, department_id)}


@router.post("/{institution_id}/students", status_code=status.HTTP_201_CREATED)
def add_student(
    institution_id: str,
    payload: StudentEnrollRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.enroll_student(db, user, institution_id, payload)


@router.post("/{institution_id}/students/import-csv")
def import_csv(
    institution_id: str,
    payload: StudentCsvImportRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.import_students_csv(db, user, institution_id, payload)


@router.patch("/{institution_id}/students/{enrollment_id}")
def patch_student(
    institution_id: str,
    enrollment_id: str,
    payload: StudentUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.update_student(db, user, institution_id, enrollment_id, payload)


@router.post("/{institution_id}/assessments/campaigns", status_code=status.HTTP_201_CREATED)
def create_campaign(
    institution_id: str,
    payload: AssessmentCampaignCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.create_assessment_campaign(db, user, institution_id, payload)


@router.post("/{institution_id}/assessments/{campaign_id}/submit")
def submit_campaign(
    institution_id: str,
    campaign_id: str,
    payload: AssessmentSubmitRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.submit_assessment(db, user, institution_id, campaign_id, payload)


@router.post("/{institution_id}/campus-programs", status_code=status.HTTP_201_CREATED)
def create_campus_program(
    institution_id: str,
    payload: CampusProgramCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.create_campus_program(db, user, institution_id, payload)


@router.post("/{institution_id}/campus-programs/{program_id}/progress")
def update_prog_progress(
    institution_id: str,
    program_id: str,
    payload: ProgramProgressUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.update_program_progress(db, user, institution_id, program_id, payload)


@router.post("/{institution_id}/notes", status_code=status.HTTP_201_CREATED)
def create_note(
    institution_id: str,
    payload: FacultyNoteCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.add_faculty_note(db, user, institution_id, payload)


@router.get("/{institution_id}/reports/export.csv")
def export_csv_report(
    institution_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    csv_data = service.export_report_csv(db, user, institution_id)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="institution-report.csv"'},
    )


@router.get("/{institution_id}/reports/export.pdf")
def export_pdf_report(
    institution_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    from app.services.pdf_report_service import generate_institution_pdf

    service._require_membership(db, user, institution_id, service.STAFF_ROLES - {"faculty"})
    pdf_bytes = generate_institution_pdf(db, user, institution_id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="institution-report.pdf"'},
    )


@router.post("/{institution_id}/copilot")
def query_copilot(
    institution_id: str,
    payload: CopilotQueryRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return agents.ask_institution_copilot(db, user, institution_id, payload.message)
