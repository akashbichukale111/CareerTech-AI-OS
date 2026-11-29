import hashlib
import math
import re
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.models import KnowledgeChunk, KnowledgeDocument
from app.schemas.clarity import KnowledgeChunkResultDTO


def parse_document_text(raw_content: str) -> str:
    """Normalize whitespace and strip control characters."""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", raw_content)
    cleaned = re.sub(r"\r\n?", "\n", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 60) -> list[str]:
    """Split text into overlapping sentence/paragraph-aware chunks."""
    if len(text) <= chunk_size:
        return [text] if text else []
    chunks: list[str] = []
    start = 0
    while start < len(text):
        end = min(len(text), start + chunk_size)
        if end < len(text):
            split_at = text.rfind(" ", start + chunk_size // 2, end)
            if split_at != -1:
                end = split_at
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(text):
            break
        start = max(start + 1, end - overlap)
    return chunks


def compute_embedding(text: str, dim: int = 128) -> list[float]:
    """
    Deterministic L2-normalized bag-of-words + character-trigram hash embedding.
    Compatible with PostgreSQL pgvector (vector(128)) and local cosine similarity.
    """
    vec = [0.0] * dim
    tokens = re.findall(r"[a-z0-9]{2,}", text.lower())
    for tok in tokens:
        h = int.from_bytes(hashlib.blake2b(tok.encode("utf-8"), digest_size=4).digest(), "little")
        idx = h % dim
        vec[idx] += 1.0
        if len(tok) >= 4:
            for i in range(len(tok) - 2):
                tri = tok[i : i + 3]
                th = int.from_bytes(hashlib.blake2b(tri.encode("utf-8"), digest_size=4).digest(), "little")
                vec[th % dim] += 0.35
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [round(v / norm, 6) for v in vec]


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a)) or 1.0
    nb = math.sqrt(sum(y * y for y in b)) or 1.0
    return dot / (na * nb)


def ingest_document(
    db: Session,
    *,
    slug: str,
    title: str,
    source_name: str,
    source_url: str | None,
    version: str,
    content: str,
    metadata: dict | None = None,
) -> KnowledgeDocument:
    settings = get_settings()
    parsed = parse_document_text(content)
    doc = db.scalar(select(KnowledgeDocument).where(KnowledgeDocument.slug == slug))
    if doc is None:
        doc = KnowledgeDocument(
            slug=slug,
            title=title,
            source_name=source_name,
            source_url=source_url,
            version=version,
            doc_metadata=metadata or {},
            raw_content=parsed,
        )
        db.add(doc)
        db.flush()
    else:
        doc.title = title
        doc.source_name = source_name
        doc.source_url = source_url
        doc.version = version
        doc.doc_metadata = metadata or {}
        doc.raw_content = parsed
        for old_chunk in list(doc.chunks):
            db.delete(old_chunk)
        db.flush()

    chunks = chunk_text(parsed, chunk_size=settings.rag_chunk_size, overlap=settings.rag_chunk_overlap)
    for idx, ch in enumerate(chunks):
        emb = compute_embedding(ch, dim=settings.rag_embedding_dim)
        db.add(
            KnowledgeChunk(
                document_id=doc.id,
                chunk_index=idx,
                content=ch,
                embedding=emb,
                chunk_metadata={"chunk_index": idx, "version": version, **(metadata or {})},
            )
        )
    db.flush()
    return doc


def retrieve_relevant_chunks(
    db: Session, query: str, top_k: int = 4, min_relevance: float = 0.12
) -> list[KnowledgeChunkResultDTO]:
    settings = get_settings()
    q_vec = compute_embedding(query, dim=settings.rag_embedding_dim)
    q_terms = set(re.findall(r"[a-z0-9]{3,}", query.lower()))

    rows = db.execute(select(KnowledgeChunk, KnowledgeDocument).join(KnowledgeDocument)).all()
    scored: list[tuple[float, KnowledgeChunk, KnowledgeDocument]] = []
    for chunk, doc in rows:
        sim = cosine_similarity(q_vec, chunk.embedding)
        # Boost slightly for exact keyword overlap to improve precision on short queries
        c_terms = set(re.findall(r"[a-z0-9]{3,}", chunk.content.lower()))
        overlap = len(q_terms & c_terms) / max(1, len(q_terms)) if q_terms else 0.0
        score = round(0.75 * sim + 0.25 * overlap, 4)
        if score >= min_relevance:
            scored.append((score, chunk, doc))

    scored.sort(key=lambda item: item[0], reverse=True)
    results: list[KnowledgeChunkResultDTO] = []
    for score, chunk, doc in scored[:top_k]:
        results.append(
            KnowledgeChunkResultDTO(
                chunk_id=str(chunk.id),
                document_id=str(doc.id),
                document_title=doc.title,
                source_name=doc.source_name,
                source_url=doc.source_url,
                version=doc.version,
                relevance_score=score,
                snippet=chunk.content[:320],
            )
        )
    return results
