import uuid
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User, UserMemory


def upsert_memory(
    db: Session,
    user: User,
    *,
    category: str,
    memory_key: str,
    memory_value: str,
    source: str = "explicit",
    pinned: bool = False,
) -> dict:
    key_clean = memory_key.strip()[:120]
    val_clean = memory_value.strip()[:2000]
    existing = db.scalar(
        select(UserMemory).where(
            UserMemory.user_id == user.id,
            UserMemory.category == category,
            UserMemory.memory_key == key_clean,
        )
    )
    if existing is None:
        existing = UserMemory(
            user_id=user.id,
            category=category,
            memory_key=key_clean,
            memory_value=val_clean,
            source=source,
            pinned=pinned,
        )
        db.add(existing)
    else:
        existing.memory_value = val_clean
        existing.source = source
        if pinned:
            existing.pinned = True
    db.commit()
    db.refresh(existing)
    return _mem_to_dict(existing)


def _mem_to_dict(m: UserMemory) -> dict:
    return {
        "id": str(m.id),
        "category": m.category,
        "key": m.memory_key,
        "value": m.memory_value,
        "source": m.source,
        "pinned": m.pinned,
        "updatedAt": m.updated_at.isoformat(),
    }


def list_memories(db: Session, user: User) -> list[dict]:
    rows = db.scalars(
        select(UserMemory)
        .where(UserMemory.user_id == user.id)
        .order_by(desc(UserMemory.pinned), desc(UserMemory.updated_at))
    ).all()
    return [_mem_to_dict(m) for m in rows]


def delete_memory(db: Session, user: User, memory_id: str) -> None:
    try:
        mid = uuid.UUID(memory_id)
    except ValueError:
        raise AppError(404, "MEMORY_NOT_FOUND", "Memory item not found.")
    m = db.scalar(select(UserMemory).where(UserMemory.id == mid, UserMemory.user_id == user.id))
    if m is None:
        raise AppError(404, "MEMORY_NOT_FOUND", "Memory item not found.")
    db.delete(m)
    db.commit()


def format_memory_context(db: Session, user: User, limit: int = 8) -> str:
    rows = db.scalars(
        select(UserMemory)
        .where(UserMemory.user_id == user.id)
        .order_by(desc(UserMemory.pinned), desc(UserMemory.updated_at))
    ).all()
    if not rows:
        return "No saved preferences yet."
    return " | ".join(f"[{m.category}] {m.memory_key}: {m.memory_value}" for m in rows[:limit])
