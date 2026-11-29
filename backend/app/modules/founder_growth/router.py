from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.modules.founder_growth import agents, service
from app.modules.founder_growth.schemas import (
    GrowthCopilotRequest,
    GrowthGoalCreateRequest,
    GrowthOnboardRequest,
    LeadershipRunRequest,
    StartupIdeaCreateRequest,
    StartupIdeaUpdateRequest,
    TransitionAnalyzeRequest,
)

router = APIRouter(prefix="/programs/founder-growth", tags=["Program 03: Professional & Founder Growth"])


@router.get("/catalog")
def read_catalog() -> dict:
    return service.list_catalog()


@router.get("/dashboard")
def read_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.get_dashboard(db, user)


@router.put("/profile")
def save_profile(payload: GrowthOnboardRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.upsert_growth_profile(db, user, payload)


@router.post("/transition/analyze")
def analyze_transition(payload: TransitionAnalyzeRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.analyze_transition(db, user, payload.target_role)


@router.post("/leadership/run", status_code=status.HTTP_201_CREATED)
def run_leadership(payload: LeadershipRunRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.run_leadership_scenario(db, user, payload)


@router.post("/goals", status_code=status.HTTP_201_CREATED)
def create_goal(payload: GrowthGoalCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_growth_goal(db, user, payload)


@router.post("/ideas", status_code=status.HTTP_201_CREATED)
def create_idea(payload: StartupIdeaCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.create_startup_idea(db, user, payload)


@router.patch("/ideas/{idea_id}")
def update_idea(idea_id: str, payload: StartupIdeaUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return service.update_startup_idea(db, user, idea_id, payload)


@router.post("/copilot")
def ask_copilot(payload: GrowthCopilotRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return agents.ask_growth_copilot(db, user, payload.message)
