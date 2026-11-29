from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.rag.pipeline import ingest_document, retrieve_relevant_chunks
from app.schemas.clarity import KnowledgeIngestRequest, KnowledgeSearchResponseDTO

router = APIRouter(prefix="/knowledge", tags=["Career Knowledge RAG"])


@router.post("/documents", status_code=status.HTTP_201_CREATED)
def ingest_knowledge_document(
    payload: KnowledgeIngestRequest,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    doc = ingest_document(
        db,
        slug=payload.slug,
        title=payload.title,
        source_name=payload.source_name,
        source_url=payload.source_url,
        version=payload.version,
        content=payload.content,
        metadata=payload.metadata,
    )
    db.commit()
    return {"id": str(doc.id), "slug": doc.slug, "version": doc.version, "chunks": len(doc.chunks)}


@router.get("/search", response_model=KnowledgeSearchResponseDTO)
def search_knowledge(
    q: str = Query(..., min_length=2, max_length=300),
    top_k: int = Query(default=4, ge=1, le=10),
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> KnowledgeSearchResponseDTO:
    results = retrieve_relevant_chunks(db, q, top_k=top_k)
    return KnowledgeSearchResponseDTO(query=q, results=results)
