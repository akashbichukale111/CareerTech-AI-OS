from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.modules.incubators import agents, service
from app.modules.incubators.schemas import (
    ApplicationReviewRequest,
    ApplicationSubmitRequest,
    CapabilityUpsertRequest,
    CohortCreateRequest,
    ExperimentCreateRequest,
    IncubatorCopilotRequest,
    IncubatorRegisterRequest,
    IncubatorSetupUpdateRequest,
    MentorCreateRequest,
    MentorshipRequestCreate,
    MilestoneCreateRequest,
    ProgramCreateRequest,
    StaffInviteRequest,
    StartupFundingUpdateRequest,
)

router = APIRouter(prefix="/programs/incubators", tags=["Program 06: Incubator Programs"])


@router.get("/catalog")
def read_catalog() -> dict:
    return service.list_catalog()


@router.get("/my")
def read_my_incubators(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return {"incubators": service.list_my_incubators(db, user)}


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: IncubatorRegisterRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.register_incubator(db, user, payload)


@router.get("/{incubator_id}/dashboard")
def read_dashboard(incubator_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.get_dashboard(db, user, incubator_id)


@router.put("/{incubator_id}/setup")
def save_setup(incubator_id: str, payload: IncubatorSetupUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.update_setup(db, user, incubator_id, payload)


@router.post("/{incubator_id}/staff/invite", status_code=status.HTTP_201_CREATED)
def invite_staff(incubator_id: str, payload: StaffInviteRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.invite_staff(db, user, incubator_id, payload)


@router.post("/{incubator_id}/programs", status_code=status.HTTP_201_CREATED)
def add_program(incubator_id: str, payload: ProgramCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_program(db, user, incubator_id, payload)


@router.post("/{incubator_id}/cohorts", status_code=status.HTTP_201_CREATED)
def add_cohort(incubator_id: str, payload: CohortCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_cohort(db, user, incubator_id, payload)


@router.post("/{incubator_id}/applications", status_code=status.HTTP_201_CREATED)
def submit_app(incubator_id: str, payload: ApplicationSubmitRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.submit_application(db, user, incubator_id, payload)


@router.post("/{incubator_id}/applications/{application_id}/review")
def review_app(incubator_id: str, application_id: str, payload: ApplicationReviewRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.review_application(db, user, incubator_id, application_id, payload)


@router.post("/{incubator_id}/capabilities", status_code=status.HTTP_201_CREATED)
def add_capability(incubator_id: str, payload: CapabilityUpsertRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.upsert_capability(db, user, incubator_id, payload)


@router.post("/{incubator_id}/experiments", status_code=status.HTTP_201_CREATED)
def add_experiment(incubator_id: str, payload: ExperimentCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.add_experiment(db, user, incubator_id, payload)


@router.post("/{incubator_id}/milestones", status_code=status.HTTP_201_CREATED)
def add_milestone(incubator_id: str, payload: MilestoneCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.add_milestone(db, user, incubator_id, payload)


@router.post("/{incubator_id}/mentors", status_code=status.HTTP_201_CREATED)
def add_mentor(incubator_id: str, payload: MentorCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.add_mentor(db, user, incubator_id, payload)


@router.post("/{incubator_id}/mentorship/request", status_code=status.HTTP_201_CREATED)
def request_mentorship(incubator_id: str, payload: MentorshipRequestCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.request_mentorship(db, user, incubator_id, payload)


@router.patch("/{incubator_id}/startups/{startup_id}/funding")
def update_funding(incubator_id: str, startup_id: str, payload: StartupFundingUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.update_startup_funding(db, user, incubator_id, startup_id, payload)


@router.get("/{incubator_id}/reports/export.csv")
def export_csv(incubator_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    csv_data = service.export_report_csv(db, user, incubator_id)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="incubator-report.csv"'},
    )


@router.get("/{incubator_id}/reports/export.pdf")
def export_pdf(incubator_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    from app.services.pdf_report_service import generate_incubator_pdf

    service._require_membership(db, user, incubator_id, service.MANAGER_ROLES)
    pdf_bytes = generate_incubator_pdf(db, user, incubator_id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="incubator-report.pdf"'},
    )


@router.post("/{incubator_id}/copilot")
def query_copilot(incubator_id: str, payload: IncubatorCopilotRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return agents.ask_incubator_copilot(db, user, incubator_id, payload.message)
