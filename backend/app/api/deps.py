from datetime import datetime, timezone
import uuid
from fastapi import Cookie, Depends, Header
import jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.security import decode_access_token, hash_session_token
from app.db.models import User, UserSession
from app.db.session import get_db


def _ensure_aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def get_current_session_and_user(
    authorization: str | None = Header(default=None),
    careertech_session: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
) -> tuple[User, UserSession | None]:
    settings = get_settings()
    now = datetime.now(timezone.utc)

    # 1. Prefer Bearer JWT if explicitly provided
    if authorization:
        if not authorization.lower().startswith("bearer "):
            raise AppError(401, "INVALID_AUTH_HEADER", "Authorization header must use Bearer scheme.")
        token = authorization.split(" ", 1)[1].strip()
        try:
            payload = decode_access_token(token)
            user_id = uuid.UUID(payload["sub"])
        except (jwt.PyJWTError, KeyError, ValueError):
            raise AppError(401, "INVALID_TOKEN", "Invalid or expired access token.")
        user = db.scalar(select(User).where(User.id == user_id, User.is_active.is_(True)))
        if user is None:
            raise AppError(401, "USER_NOT_FOUND", "Authenticated user not found.")
        return user, None

    # 2. Check HttpOnly session cookie
    if careertech_session:
        tok_hash = hash_session_token(careertech_session)
        sess = db.scalar(
            select(UserSession).where(
                UserSession.token_hash == tok_hash,
                UserSession.revoked_at.is_(None),
            )
        )
        if sess is None or _ensure_aware(sess.expires_at) <= now:
            raise AppError(401, "SESSION_EXPIRED", "Your session has expired. Please sign in again.")
        user = db.scalar(select(User).where(User.id == sess.user_id, User.is_active.is_(True)))
        if user is None:
            raise AppError(401, "USER_NOT_FOUND", "Authenticated user not found.")
        return user, sess

    # 3. Optional dev-only demo fallback
    if settings.allow_demo_user:
        demo = db.scalar(select(User).where(User.email == "demo@careertech.ai", User.is_active.is_(True)))
        if demo is not None:
            return demo, None

    raise AppError(401, "UNAUTHORIZED", "Authentication required.")


def get_current_user(
    auth: tuple[User, UserSession | None] = Depends(get_current_session_and_user),
) -> User:
    return auth[0]
