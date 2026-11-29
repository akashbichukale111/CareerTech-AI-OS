from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.modules.graduate_launch import agents, service
from app.modules.graduate_launch.catalog import LAUNCH_STAGES, PRACTICE_QUESTIONS, ROLE_CATALOG
from app.modules.graduate_launch.schemas import (
    EmployabilityAssessRequest,
    GraduateCopilotRequest,
    GraduateOnboardRequest,
    PracticeSubmitRequest,
    RoadmapCreateRequest,
    RoadmapMilestoneToggleRequest,
)

router = APIRouter(prefix="/programs/graduate-launch", tags=["Program 02: Graduate Career Launch"])


@router.get("/catalog")
def read_catalog() -> dict:
    return {"roles": ROLE_CATALOG, "practiceQuestions": PRACTICE_QUESTIONS, "launchStages": LAUNCH_STAGES}


@router.get("/dashboard")
def read_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.get_dashboard(db, user)


@router.put("/profile")
def save_profile(payload: GraduateOnboardRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.upsert_graduate_profile(db, user, payload)


@router.post("/assess", status_code=status.HTTP_201_CREATED)
def assess_employability(payload: EmployabilityAssessRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.run_employability_assessment(db, user, payload)


@router.get("/skill-gap")
def read_skill_gap(target_role: str | None = None, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.compute_skill_gap(db, user, target_role)


@router.post("/roadmap", status_code=status.HTTP_201_CREATED)
def create_roadmap(payload: RoadmapCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_roadmap(db, user, payload)


@router.patch("/roadmap/{roadmap_id}/milestone")
def toggle_milestone(roadmap_id: str, payload: RoadmapMilestoneToggleRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.toggle_roadmap_milestone(db, user, roadmap_id, payload)


@router.post("/practice", status_code=status.HTTP_201_CREATED)
def submit_practice(payload: PracticeSubmitRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.submit_practice(db, user, payload)


@router.post("/copilot")
def ask_copilot(payload: GraduateCopilotRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return agents.ask_graduate_copilot(db, user, payload.message)
