from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.modules.enterprise_workforce import agents, service
from app.modules.enterprise_workforce.schemas import (
    BusinessUnitCreateRequest,
    DepartmentCreateRequest,
    DevelopmentPlanCreateRequest,
    EmployeeCreateRequest,
    EmployeeCsvImportRequest,
    EmployeeSkillUpsertRequest,
    EnterpriseCopilotRequest,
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

router = APIRouter(prefix="/programs/enterprise-workforce", tags=["Program 05: Enterprise Workforce"])


@router.get("/catalog")
def read_catalog() -> dict:
    return service.list_catalog()


@router.get("/my")
def read_my_orgs(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return {"organizations": service.list_my_orgs(db, user)}


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: EnterpriseRegisterRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.register_org(db, user, payload)


@router.get("/{org_id}/dashboard")
def read_dashboard(org_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.get_dashboard(db, user, org_id)


@router.put("/{org_id}/setup")
def save_setup(org_id: str, payload: EnterpriseSetupUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.update_setup(db, user, org_id, payload)


@router.post("/{org_id}/business-units", status_code=status.HTTP_201_CREATED)
def add_bu(org_id: str, payload: BusinessUnitCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_business_unit(db, user, org_id, payload)


@router.post("/{org_id}/departments", status_code=status.HTTP_201_CREATED)
def add_dept(org_id: str, payload: DepartmentCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_department(db, user, org_id, payload)


@router.post("/{org_id}/teams", status_code=status.HTTP_201_CREATED)
def add_team(org_id: str, payload: TeamCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_team(db, user, org_id, payload)


@router.post("/{org_id}/job-roles", status_code=status.HTTP_201_CREATED)
def add_job_role(org_id: str, payload: JobRoleCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_job_role(db, user, org_id, payload)


@router.post("/{org_id}/staff/invite", status_code=status.HTTP_201_CREATED)
def invite_staff(org_id: str, payload: StaffInviteRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.invite_staff(db, user, org_id, payload)


@router.get("/{org_id}/employees")
def get_employees(org_id: str, search: str = Query(default=""), user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return {"employees": service.list_employees(db, user, org_id, search)}


@router.post("/{org_id}/employees", status_code=status.HTTP_201_CREATED)
def add_employee(org_id: str, payload: EmployeeCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_employee(db, user, org_id, payload)


@router.post("/{org_id}/employees/import-csv")
def import_csv(org_id: str, payload: EmployeeCsvImportRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.import_employees_csv(db, user, org_id, payload)


@router.post("/{org_id}/skills")
def upsert_skill(org_id: str, payload: EmployeeSkillUpsertRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.upsert_skill(db, user, org_id, payload)


@router.post("/{org_id}/development-plans", status_code=status.HTTP_201_CREATED)
def add_idp(org_id: str, payload: DevelopmentPlanCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_development_plan(db, user, org_id, payload)


@router.post("/{org_id}/opportunities", status_code=status.HTTP_201_CREATED)
def add_opportunity(org_id: str, payload: InternalOpportunityCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_opportunity(db, user, org_id, payload)


@router.post("/{org_id}/opportunities/{opportunity_id}/apply")
def apply_opportunity(
    org_id: str,
    opportunity_id: str,
    payload: MobilityApplyRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return service.apply_mobility(db, user, org_id, opportunity_id, payload)


@router.post("/{org_id}/reskilling", status_code=status.HTTP_201_CREATED)
def add_reskilling(org_id: str, payload: ReskillingProgramCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_reskilling_program(db, user, org_id, payload)


@router.post("/{org_id}/outplacement", status_code=status.HTTP_201_CREATED)
def add_outplacement(org_id: str, payload: OutplacementCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_outplacement_program(db, user, org_id, payload)


@router.get("/{org_id}/reports/export.csv")
def export_csv(org_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    csv_data = service.export_report_csv(db, user, org_id)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="enterprise-workforce-report.csv"'},
    )


@router.get("/{org_id}/reports/export.pdf")
def export_pdf(org_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    from app.services.pdf_report_service import generate_enterprise_pdf

    service._require_membership(db, user, org_id, service.HR_ROLES)
    pdf_bytes = generate_enterprise_pdf(db, user, org_id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="enterprise-workforce-report.pdf"'},
    )


@router.post("/{org_id}/copilot")
def query_copilot(org_id: str, payload: EnterpriseCopilotRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return agents.ask_workforce_copilot(db, user, org_id, payload.message)
