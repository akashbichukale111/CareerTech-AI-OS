from fastapi import APIRouter, Depends, File, Form, Query, Response, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.modules.positioning import (
    agents,
    ats_service,
    cover_letter_service,
    interview_service,
    job_match_service,
    linkedin_service,
    parsing_service,
    readiness_service,
    resume_service,
    tracker_service,
)
from app.modules.positioning.schemas import (
    AtsReportDTO,
    CoverLetterDTO,
    CreateApplicationRequest,
    CreateCoverLetterRequest,
    CreateInterviewRequest,
    CreateJobDescriptionRequest,
    CreateResumeRequest,
    ImportParsedResumeRequest,
    InterviewSessionDTO,
    JobApplicationDTO,
    JobDescriptionDTO,
    JobMatchDTO,
    LinkedInAnalyzeRequest,
    LinkedInDraftDTO,
    ParsedResumeDTO,
    PositioningAgentReviewRequest,
    PositioningAgentRunDTO,
    PositioningAgentRunRequest,
    ResumeAssistRequest,
    ResumeAssistReviewRequest,
    ResumeDTO,
    RunAtsRequest,
    RunJobMatchRequest,
    SubmitInterviewAnswerRequest,
    UpdateApplicationRequest,
    UpdateCoverLetterRequest,
    UpdateLinkedInDraftRequest,
    UpdateResumeRequest,
)

router = APIRouter(prefix="/positioning", tags=["Module 02: Professional Positioning Engine"])


@router.get("/dashboard")
def read_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return readiness_service.compute_readiness_and_dashboard(db, user)


@router.get("/readiness")
def read_readiness(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    return readiness_service.compute_readiness_and_dashboard(db, user)


# ---- Resumes ----

@router.get("/resumes", response_model=list[ResumeDTO])
def list_resumes(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[ResumeDTO]:
    return resume_service.list_resumes(db, user)


@router.post("/resumes", response_model=ResumeDTO)
def create_resume(payload: CreateResumeRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ResumeDTO:
    return resume_service.create_resume(db, user, payload)


@router.get("/resumes/{resume_id}", response_model=ResumeDTO)
def get_resume(resume_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ResumeDTO:
    return resume_service.get_resume(db, user, resume_id)


@router.put("/resumes/{resume_id}", response_model=ResumeDTO)
def update_resume(resume_id: str, payload: UpdateResumeRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ResumeDTO:
    return resume_service.update_resume(db, user, resume_id, payload)


@router.post("/resumes/{resume_id}/assist", response_model=ResumeDTO)
def assist_resume(resume_id: str, payload: ResumeAssistRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ResumeDTO:
    return resume_service.generate_ai_assist(db, user, resume_id, payload)


@router.post("/resumes/{resume_id}/assist/review", response_model=ResumeDTO)
def review_resume_assist(resume_id: str, payload: ResumeAssistReviewRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ResumeDTO:
    return resume_service.review_ai_assist(db, user, resume_id, payload)


@router.get("/resumes/{resume_id}/export")
def export_resume(
    resume_id: str,
    fmt: str = Query(default="pdf", pattern="^(pdf|docx)$"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data, media_type, filename = resume_service.export_resume_bytes(db, user, resume_id, fmt)
    return Response(content=data, media_type=media_type, headers={"Content-Disposition": f'attachment; filename="{filename}"'})


# ---- Resume Parsing ----

@router.post("/resume-analysis", response_model=ParsedResumeDTO)
async def upload_and_analyze_resume(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ParsedResumeDTO:
    raw = await file.read()
    return parsing_service.upload_and_parse_resume(
        db, user, filename=file.filename or "resume.pdf", content_type=file.content_type or "", raw_bytes=raw
    )


@router.post("/resume-analysis/import")
def import_parsed_resume(
    payload: ImportParsedResumeRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return parsing_service.import_parsed_resume(db, user, payload)


# ---- ATS Analysis ----

@router.get("/ats-analysis", response_model=list[AtsReportDTO])
def list_ats(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[AtsReportDTO]:
    return ats_service.list_ats_reports(db, user)


@router.post("/ats-analysis", response_model=AtsReportDTO)
def run_ats(payload: RunAtsRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> AtsReportDTO:
    return ats_service.run_ats_analysis(db, user, payload)


@router.post("/ats-analysis/upload", response_model=AtsReportDTO)
async def upload_and_run_ats(
    file: UploadFile = File(...),
    target_role: str | None = Form(default=None),
    job_description_text: str | None = Form(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AtsReportDTO:
    raw = await file.read()
    parsed = parsing_service.upload_and_parse_resume(
        db, user, filename=file.filename or "resume.pdf", content_type=file.content_type or "", raw_bytes=raw
    )
    return ats_service.run_ats_analysis(
        db,
        user,
        RunAtsRequest(
            upload_id=parsed.upload_id,
            target_role=target_role,
            job_description_text=job_description_text,
        ),
    )


# ---- Job Descriptions & Matching ----

@router.get("/jobs", response_model=list[JobDescriptionDTO])
def list_jobs(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[JobDescriptionDTO]:
    return job_match_service.list_job_descriptions(db, user)


@router.post("/jobs", response_model=JobDescriptionDTO)
def create_job(payload: CreateJobDescriptionRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> JobDescriptionDTO:
    return job_match_service.create_job_description(db, user, payload)


@router.get("/job-matches", response_model=list[JobMatchDTO])
def list_job_matches(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[JobMatchDTO]:
    return job_match_service.list_job_matches(db, user)


@router.post("/job-matches", response_model=JobMatchDTO)
def run_job_match(payload: RunJobMatchRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> JobMatchDTO:
    return job_match_service.run_job_match(db, user, payload)


# ---- LinkedIn Optimizer ----

@router.post("/linkedin-analysis", response_model=LinkedInDraftDTO)
def analyze_linkedin(payload: LinkedInAnalyzeRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> LinkedInDraftDTO:
    return linkedin_service.analyze_and_create_draft(db, user, payload)


@router.get("/linkedin-drafts", response_model=list[LinkedInDraftDTO])
def list_linkedin_drafts(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[LinkedInDraftDTO]:
    return linkedin_service.list_linkedin_drafts(db, user)


@router.patch("/linkedin-drafts/{draft_id}", response_model=LinkedInDraftDTO)
def update_linkedin_draft(draft_id: str, payload: UpdateLinkedInDraftRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> LinkedInDraftDTO:
    return linkedin_service.update_linkedin_draft(db, user, draft_id, payload)


# ---- AI Interview Coach ----

@router.get("/interviews", response_model=list[InterviewSessionDTO])
def list_interviews(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[InterviewSessionDTO]:
    return interview_service.list_interview_sessions(db, user)


@router.post("/interviews", response_model=InterviewSessionDTO)
def create_interview(payload: CreateInterviewRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> InterviewSessionDTO:
    return interview_service.create_interview_session(db, user, payload)


@router.post("/interviews/{session_id}/answers", response_model=InterviewSessionDTO)
def submit_interview_answer(session_id: str, payload: SubmitInterviewAnswerRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> InterviewSessionDTO:
    return interview_service.submit_answer(db, user, session_id, payload)


@router.post("/interviews/{session_id}/evaluate", response_model=InterviewSessionDTO)
def finalize_interview(session_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> InterviewSessionDTO:
    return interview_service.finalize_interview_evaluation(db, user, session_id)


# ---- Cover Letters ----

@router.get("/cover-letters", response_model=list[CoverLetterDTO])
def list_cover_letters(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[CoverLetterDTO]:
    return cover_letter_service.list_cover_letters(db, user)


@router.post("/cover-letters", response_model=CoverLetterDTO)
def create_cover_letter(payload: CreateCoverLetterRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> CoverLetterDTO:
    return cover_letter_service.create_cover_letter(db, user, payload)


@router.patch("/cover-letters/{letter_id}", response_model=CoverLetterDTO)
def update_cover_letter(letter_id: str, payload: UpdateCoverLetterRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> CoverLetterDTO:
    return cover_letter_service.update_cover_letter(db, user, letter_id, payload)


@router.get("/cover-letters/{letter_id}/export")
def export_cover_letter(letter_id: str, fmt: str = Query(default="pdf", pattern="^(pdf|docx)$"), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    data, media_type, filename = cover_letter_service.export_cover_letter_bytes(db, user, letter_id, fmt)
    return Response(content=data, media_type=media_type, headers={"Content-Disposition": f'attachment; filename="{filename}"'})


# ---- Application Tracker ----

@router.get("/applications", response_model=list[JobApplicationDTO])
def list_applications(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[JobApplicationDTO]:
    return tracker_service.list_applications(db, user)


@router.post("/applications", response_model=JobApplicationDTO)
def create_application(payload: CreateApplicationRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> JobApplicationDTO:
    return tracker_service.create_application(db, user, payload)


@router.patch("/applications/{app_id}", response_model=JobApplicationDTO)
def update_application(app_id: str, payload: UpdateApplicationRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> JobApplicationDTO:
    return tracker_service.update_application(db, user, app_id, payload)


# ---- Positioning Agents ----

@router.post("/agents/runs", response_model=PositioningAgentRunDTO)
def run_positioning_agent(payload: PositioningAgentRunRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> PositioningAgentRunDTO:
    return agents.execute_positioning_agent(db, user, payload)


@router.post("/agents/runs/{run_id}/review", response_model=PositioningAgentRunDTO)
def review_positioning_agent(run_id: str, payload: PositioningAgentReviewRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> PositioningAgentRunDTO:
    return agents.review_positioning_agent(db, user, run_id, payload)
