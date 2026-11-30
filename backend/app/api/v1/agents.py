from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.agents.workflow import execute_agent_run, get_agent_run, review_agent_run
from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.schemas.clarity import AgentReviewRequest, AgentRunDTO, CreateAgentRunRequest

router = APIRouter(prefix="/agents", tags=["AI Agents"])


@router.post("/runs", response_model=AgentRunDTO)
def create_run(
    payload: CreateAgentRunRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AgentRunDTO:
    return execute_agent_run(db, user, payload.agent, payload.input)


@router.get("/runs/{run_id}", response_model=AgentRunDTO)
def read_run(
    run_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AgentRunDTO:
    return get_agent_run(db, user, run_id)


@router.post("/runs/{run_id}/review", response_model=AgentRunDTO)
def review_run(
    run_id: str,
    payload: AgentReviewRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AgentRunDTO:
    return review_agent_run(db, user, run_id, payload)


@router.get("/providers/health")
def read_providers_health() -> dict:
    from app.agents.providers import get_provider_health

    return get_provider_health()
