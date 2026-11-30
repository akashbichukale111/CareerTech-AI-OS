from fastapi import APIRouter, Depends, Query, status
from pydantic import Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.schemas.clarity import CamelModel
from app.services import memory_service
from app.schemas.clarity import (
    AssessmentDTO,
    AssessmentHistoryResponseDTO,
    AssessmentSummaryDTO,
    CareerCatalogResponseDTO,
    CareerDTO,
    CareerMatchesResponseDTO,
    ClarityProfileDTO,
    CreateAssessmentRequest,
    CreateRoadmapRequest,
    LearningRecommendationsResponseDTO,
    MilestoneDTO,
    RoadmapDTO,
    RoadmapsResponseDTO,
    SaveResponsesRequest,
    SaveResponsesResultDTO,
    ShortlistResponseDTO,
    SkillGapReportDTO,
    TransitionAnalysisDTO,
    UpdateMilestoneRequest,
    UpdateProfileRequest,
)
from app.services.assessment_service import (
    create_or_resume_assessment,
    get_assessment,
    list_assessment_history,
    save_responses,
    submit_assessment,
)
from app.services.intelligence_service import (
    add_to_shortlist,
    analyze_transition,
    compute_career_matches,
    create_roadmap,
    get_career,
    get_learning_recommendations,
    get_shortlisted_ids,
    get_skill_gaps,
    list_careers,
    list_roadmaps,
    remove_from_shortlist,
    update_milestone,
)
from app.services.profile_service import build_profile_dto, update_profile

router = APIRouter(prefix="/clarity", tags=["Career Clarity Engine"])


@router.get("/profile", response_model=ClarityProfileDTO)
def read_profile(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ClarityProfileDTO:
    return build_profile_dto(db, user)


@router.put("/profile", response_model=ClarityProfileDTO)
def write_profile(
    payload: UpdateProfileRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClarityProfileDTO:
    return update_profile(db, user, payload)


@router.get("/assessments", response_model=AssessmentHistoryResponseDTO)
def get_assessment_history(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> AssessmentHistoryResponseDTO:
    return AssessmentHistoryResponseDTO(assessments=list_assessment_history(db, user))


@router.post("/assessments", response_model=AssessmentSummaryDTO)
def start_assessment(
    payload: CreateAssessmentRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssessmentSummaryDTO:
    return create_or_resume_assessment(db, user, payload.type)


@router.get("/assessments/{assessment_id}", response_model=AssessmentDTO)
def read_assessment(
    assessment_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssessmentDTO:
    return get_assessment(db, user, assessment_id)


@router.post("/assessments/{assessment_id}/responses", response_model=SaveResponsesResultDTO)
def save_assessment_responses(
    assessment_id: str,
    payload: SaveResponsesRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SaveResponsesResultDTO:
    return save_responses(db, user, assessment_id, payload)


@router.post("/assessments/{assessment_id}/submit", response_model=AssessmentDTO)
def submit_assessment_session(
    assessment_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssessmentDTO:
    return submit_assessment(db, user, assessment_id)


@router.get("/assessments/{assessment_id}/report.pdf")
def export_assessment_pdf(
    assessment_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from fastapi import Response
    from app.services.pdf_report_service import generate_clarity_assessment_pdf

    pdf_bytes = generate_clarity_assessment_pdf(db, user, assessment_id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="career-clarity-report-{assessment_id[:8]}.pdf"'},
    )


@router.get("/career-matches", response_model=CareerMatchesResponseDTO)
def read_career_matches(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> CareerMatchesResponseDTO:
    return compute_career_matches(db, user)


@router.get("/careers", response_model=CareerCatalogResponseDTO)
def read_career_catalog(
    category: str | None = Query(default=None),
    q: str | None = Query(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CareerCatalogResponseDTO:
    return CareerCatalogResponseDTO(
        careers=list_careers(db, category=category, q=q),
        shortlisted_ids=get_shortlisted_ids(db, user),
    )


@router.get("/careers/{career_id}", response_model=CareerDTO)
def read_career_detail(
    career_id: str,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CareerDTO:
    return get_career(db, career_id)


@router.get("/shortlist", response_model=ShortlistResponseDTO)
def read_shortlist(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> ShortlistResponseDTO:
    return ShortlistResponseDTO(career_ids=get_shortlisted_ids(db, user))


@router.put("/shortlist/{career_id}", response_model=ShortlistResponseDTO)
def add_shortlist_item(
    career_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ShortlistResponseDTO:
    return ShortlistResponseDTO(career_ids=add_to_shortlist(db, user, career_id))


@router.delete("/shortlist/{career_id}", response_model=ShortlistResponseDTO)
def remove_shortlist_item(
    career_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ShortlistResponseDTO:
    return ShortlistResponseDTO(career_ids=remove_from_shortlist(db, user, career_id))


@router.get("/skill-gaps", response_model=SkillGapReportDTO)
def read_skill_gaps(
    career_id: str | None = Query(default=None, alias="careerId"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SkillGapReportDTO:
    return get_skill_gaps(db, user, career_id=career_id)


@router.get("/roadmaps", response_model=RoadmapsResponseDTO)
def read_roadmaps(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> RoadmapsResponseDTO:
    return RoadmapsResponseDTO(roadmaps=list_roadmaps(db, user))


@router.post("/roadmaps", response_model=RoadmapDTO)
def generate_roadmap(
    payload: CreateRoadmapRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RoadmapDTO:
    return create_roadmap(db, user, payload.career_id)


@router.patch("/roadmaps/{roadmap_id}/milestones/{milestone_id}", response_model=MilestoneDTO)
def patch_milestone(
    roadmap_id: str,
    milestone_id: str,
    payload: UpdateMilestoneRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MilestoneDTO:
    return update_milestone(db, user, roadmap_id, milestone_id, payload)


@router.get("/learning-recommendations", response_model=LearningRecommendationsResponseDTO)
def read_learning_recommendations(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> LearningRecommendationsResponseDTO:
    return LearningRecommendationsResponseDTO(recommendations=get_learning_recommendations(db, user))


@router.get("/transition", response_model=TransitionAnalysisDTO)
def read_transition_analysis(
    target_career_id: str = Query(..., alias="targetCareerId"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TransitionAnalysisDTO:
    return analyze_transition(db, user, target_career_id)


# ---------- Persistent Career Memory (Shared across Module 01 & Module 02) ----------

class UpsertMemoryRequest(CamelModel):
    category: str = Field(default="preference", max_length=40)
    key: str = Field(min_length=2, max_length=120)
    value: str = Field(min_length=1, max_length=2000)
    pinned: bool = False


@router.get("/memories")
def read_memories(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return {"memories": memory_service.list_memories(db, user)}


@router.post("/memories")
def save_memory(
    payload: UpsertMemoryRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return memory_service.upsert_memory(
        db,
        user,
        category=payload.category,
        memory_key=payload.key,
        memory_value=payload.value,
        source="explicit",
        pinned=payload.pinned,
    )


@router.delete("/memories/{memory_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_memory(
    memory_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    memory_service.delete_memory(db, user, memory_id)
