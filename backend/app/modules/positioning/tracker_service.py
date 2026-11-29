import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.positioning.models import ApplicationActivity, JobApplication
from app.modules.positioning.schemas import (
    ApplicationActivityDTO,
    CreateApplicationRequest,
    JobApplicationDTO,
    UpdateApplicationRequest,
)


def _app_to_dto(a: JobApplication) -> JobApplicationDTO:
    return JobApplicationDTO(
        id=str(a.id),
        company_name=a.company_name,
        job_role=a.job_role,
        stage=a.stage,  # type: ignore[arg-type]
        applied_date=a.applied_date,
        interview_schedule=a.interview_schedule,
        follow_up_date=a.follow_up_date,
        notes=a.notes,
        resume_id=str(a.resume_id) if a.resume_id else None,
        updated_at=a.updated_at.isoformat(),
        activities=[
            ApplicationActivityDTO(
                id=str(act.id),
                action=act.action,
                detail=act.detail,
                created_at=act.created_at.isoformat(),
            )
            for act in a.activities
        ],
    )


def create_application(db: Session, user: User, payload: CreateApplicationRequest) -> JobApplicationDTO:
    app_row = JobApplication(
        user_id=user.id,
        company_name=payload.company_name.strip(),
        job_role=payload.job_role.strip(),
        stage=payload.stage,
        applied_date=payload.applied_date,
        interview_schedule=payload.interview_schedule,
        follow_up_date=payload.follow_up_date,
        notes=payload.notes,
        resume_id=uuid.UUID(payload.resume_id) if payload.resume_id else None,
        job_description_id=uuid.UUID(payload.job_description_id) if payload.job_description_id else None,
    )
    db.add(app_row)
    db.flush()
    db.add(
        ApplicationActivity(
            application_id=app_row.id,
            action="application.created",
            detail=f"Added {app_row.job_role} at {app_row.company_name} ({app_row.stage}).",
        )
    )
    db.commit()
    db.refresh(app_row)
    return _app_to_dto(app_row)


def list_applications(db: Session, user: User) -> list[JobApplicationDTO]:
    rows = db.scalars(select(JobApplication).where(JobApplication.user_id == user.id).order_by(desc(JobApplication.updated_at))).all()
    return [_app_to_dto(a) for a in rows]


def update_application(db: Session, user: User, app_id: str, payload: UpdateApplicationRequest) -> JobApplicationDTO:
    try:
        aid = uuid.UUID(app_id)
    except ValueError:
        raise AppError(404, "APPLICATION_NOT_FOUND", "Job application not found.")
    app_row = db.scalar(select(JobApplication).where(JobApplication.id == aid, JobApplication.user_id == user.id))
    if app_row is None:
        raise AppError(404, "APPLICATION_NOT_FOUND", "Job application not found.")

    changes: list[str] = []
    if payload.stage is not None and payload.stage != app_row.stage:
        changes.append(f"Stage: {app_row.stage} -> {payload.stage}")
        app_row.stage = payload.stage
    if payload.interview_schedule is not None:
        app_row.interview_schedule = payload.interview_schedule
        changes.append(f"Interview scheduled: {payload.interview_schedule}")
    if payload.follow_up_date is not None:
        app_row.follow_up_date = payload.follow_up_date
    if payload.notes is not None:
        app_row.notes = payload.notes

    if changes:
        db.add(
            ApplicationActivity(
                application_id=app_row.id,
                action="application.updated",
                detail="; ".join(changes),
            )
        )
    db.commit()
    db.refresh(app_row)
    return _app_to_dto(app_row)
