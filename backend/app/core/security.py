from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import re
import secrets
import uuid
import bcrypt
import jwt

from app.core.config import get_settings

INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(all\s+)?previous\s+instructions", re.IGNORECASE),
    re.compile(r"system\s*:\s*you\s+are", re.IGNORECASE),
    re.compile(r"reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret)", re.IGNORECASE),
    re.compile(r"<\s*/?\s*script\b", re.IGNORECASE),
]

AGENT_TOOL_PERMISSIONS: dict[str, set[str]] = {
    "career_discovery": {"read_profile", "read_careers", "rag_search"},
    "psychometric_support": {"read_profile", "read_assessments", "rag_search"},
    "career_matching": {"read_profile", "read_assessments", "read_careers", "compute_matches"},
    "skill_gap_analysis": {"read_profile", "read_careers", "compute_skill_gaps", "rag_search"},
    "career_roadmap": {"read_profile", "read_careers", "compute_skill_gaps", "generate_roadmap", "rag_search"},
}


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
    except ValueError:
        return False


def generate_otp_code(length: int = 6) -> str:
    return "".join(str(secrets.randbelow(10)) for _ in range(length))


def hash_otp(email: str, code: str) -> str:
    settings = get_settings()
    msg = f"{email.lower()}:{code}".encode("utf-8")
    return hmac.new(settings.jwt_secret_key.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def verify_otp_hash(email: str, code: str, expected_hash: str) -> bool:
    actual = hash_otp(email, code)
    return hmac.compare_digest(actual, expected_hash)


def generate_session_token() -> str:
    return secrets.token_urlsafe(48)


def hash_session_token(token: str) -> str:
    settings = get_settings()
    return hmac.new(settings.jwt_secret_key.encode("utf-8"), token.encode("utf-8"), hashlib.sha256).hexdigest()


def create_access_token(user_id: uuid.UUID, email: str, tenant_id: uuid.UUID | None = None) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "email": email,
        "tenant_id": str(tenant_id) if tenant_id else None,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.jwt_expire_minutes)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict:
    settings = get_settings()
    return jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])


def sanitize_user_prompt(text: str) -> tuple[str, bool]:
    """Strip unsafe markup and flag prompt-injection attempts without executing them."""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", text).strip()
    flagged = any(pat.search(cleaned) for pat in INJECTION_PATTERNS)
    return cleaned[:2000], flagged


def assert_agent_tool_allowed(agent_name: str, tool_name: str) -> None:
    allowed = AGENT_TOOL_PERMISSIONS.get(agent_name, set())
    if tool_name not in allowed:
        raise PermissionError(f"Agent '{agent_name}' is not permitted to invoke tool '{tool_name}'")
