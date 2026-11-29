from datetime import datetime, timedelta, timezone
import os
import secrets
import urllib.parse
import uuid
from fastapi import APIRouter, Cookie, Depends, Query, Request, Response, status
from fastapi.responses import RedirectResponse
import httpx
import jwt
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_session_and_user, get_current_user
from app.core.config import get_settings
from app.core.errors import AppError
from app.core.security import (
    create_access_token,
    generate_otp_code,
    generate_session_token,
    hash_otp,
    hash_password,
    hash_session_token,
    verify_otp_hash,
    verify_password,
)
from app.db.models import (
    AIAgentRun,
    AssessmentSession,
    CareerMatch,
    CareerProfile,
    OtpChallenge,
    Roadmap,
    Tenant,
    User,
    UserSession,
    VerifiedEmail,
)
from app.db.session import get_db
from app.schemas.clarity import (
    AuthLoginRequest,
    AuthRegisterRequest,
    AuthResponse,
    ClarityProfileDTO,
    OtpRequestDTO,
    OtpRequestResponseDTO,
    OtpVerifyRequestDTO,
    SessionListResponseDTO,
    UserSessionDTO,
)
from app.services.audit_service import log_audit
from app.services.email_service import send_otp_email
from app.services.profile_service import build_profile_dto, delete_user_account_and_data, get_or_create_profile

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def _create_user_session(db: Session, user: User, request: Request, response: Response) -> str:
    settings = get_settings()
    raw_token = generate_session_token()
    expires = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expire_minutes)
    sess = UserSession(
        user_id=user.id,
        token_hash=hash_session_token(raw_token),
        user_agent=(request.headers.get("user-agent") or "")[:300] or None,
        ip_address=request.client.host if request.client else None,
        expires_at=expires,
    )
    db.add(sess)
    response.set_cookie(
        key=settings.session_cookie_name,
        value=raw_token,
        httponly=True,
        samesite="none" if settings.session_cookie_secure else "lax",
        secure=settings.session_cookie_secure,
        max_age=settings.jwt_expire_minutes * 60,
        path="/",
    )
    return create_access_token(user.id, user.email, user.tenant_id)


@router.post("/otp/request", response_model=OtpRequestResponseDTO)
def request_email_otp(payload: OtpRequestDTO, db: Session = Depends(get_db)) -> OtpRequestResponseDTO:
    settings = get_settings()
    email = payload.email.lower().strip()
    now = datetime.now(timezone.utc)

    existing_user = db.scalar(select(User).where(User.email == email))
    if payload.purpose == "signup":
        if not payload.consent_accepted:
            raise AppError(422, "CONSENT_REQUIRED", "Consent is required to create an account.")
        if not payload.full_name or len(payload.full_name.strip()) < 2:
            raise AppError(422, "FULL_NAME_REQUIRED", "Please enter your full name (at least 2 characters).")
        if existing_user is not None:
            raise AppError(409, "EMAIL_EXISTS", "An account with this email already exists. Please sign in instead.")
    else:
        if (existing_user is None or not existing_user.is_active) and not os.environ.get("VERCEL"):
            raise AppError(404, "ACCOUNT_NOT_FOUND", "No account found for this email. Please create an account first.")

    # Enforce resend cooldown
    latest = db.scalar(
        select(OtpChallenge)
        .where(OtpChallenge.email == email, OtpChallenge.purpose == payload.purpose, OtpChallenge.consumed_at.is_(None))
        .order_by(desc(OtpChallenge.created_at))
    )
    if latest is not None:
        elapsed = (now - _aware(latest.last_sent_at)).total_seconds()
        if elapsed < settings.otp_resend_cooldown_seconds:
            wait_s = int(settings.otp_resend_cooldown_seconds - elapsed) + 1
            raise AppError(429, "OTP_COOLDOWN", f"Please wait {wait_s}s before requesting another code.")

    code = generate_otp_code(6)
    challenge = OtpChallenge(
        email=email,
        purpose=payload.purpose,
        pending_full_name=payload.full_name.strip() if payload.full_name else None,
        code_hash=hash_otp(email, code),
        attempts=0,
        max_attempts=settings.otp_max_attempts,
        expires_at=now + timedelta(minutes=settings.otp_expire_minutes),
        last_sent_at=now,
    )
    db.add(challenge)

    delivery_mode, dev_preview = send_otp_email(
        to_email=email,
        code=code,
        purpose=payload.purpose,
        full_name=payload.full_name,
    )
    log_audit(
        db,
        user_id=existing_user.id if existing_user else None,
        action="auth.otp_requested",
        resource_type="otp_challenge",
        details={"email": email, "purpose": payload.purpose, "delivery_mode": delivery_mode},
    )
    db.commit()

    challenge_token = jwt.encode(
        {
            "email": email,
            "purpose": payload.purpose,
            "code_hash": challenge.code_hash,
            "full_name": payload.full_name,
            "exp": int((now + timedelta(minutes=settings.otp_expire_minutes)).timestamp()),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )

    return OtpRequestResponseDTO(
        message="Verification code sent to your email." if delivery_mode == "smtp" else "Development email delivery mode: verification code generated.",
        email=email,
        purpose=payload.purpose,
        expires_in_seconds=settings.otp_expire_minutes * 60,
        cooldown_seconds=settings.otp_resend_cooldown_seconds,
        delivery_mode=delivery_mode,  # type: ignore[arg-type]
        dev_otp_preview=dev_preview,
        challenge_token=challenge_token,
    )


@router.post("/otp/verify", response_model=AuthResponse)
def verify_email_otp(
    payload: OtpVerifyRequestDTO,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    settings = get_settings()
    email = payload.email.lower().strip()
    now = datetime.now(timezone.utc)

    challenge = db.scalar(
        select(OtpChallenge)
        .where(OtpChallenge.email == email, OtpChallenge.purpose == payload.purpose, OtpChallenge.consumed_at.is_(None))
        .order_by(desc(OtpChallenge.created_at))
    )
    pending_full_name: str | None = None
    if challenge is None:
        # Cross-container fallback on serverless deployments using signed challenge_token
        if payload.challenge_token:
            try:
                ct = jwt.decode(payload.challenge_token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
                if ct.get("email") != email or ct.get("purpose") != payload.purpose:
                    raise AppError(404, "OTP_NOT_FOUND", "No active verification challenge found. Please request a new code.")
                if not verify_otp_hash(email, payload.code.strip(), str(ct.get("code_hash") or "")):
                    raise AppError(401, "INVALID_OTP", "Incorrect verification code.")
                pending_full_name = ct.get("full_name")
            except jwt.ExpiredSignatureError:
                raise AppError(410, "OTP_EXPIRED", "Verification code has expired. Please request a new code.")
            except jwt.PyJWTError:
                raise AppError(404, "OTP_NOT_FOUND", "No active verification challenge found. Please request a new code.")
        else:
            raise AppError(404, "OTP_NOT_FOUND", "No active verification challenge found. Please request a new code.")
    else:
        if _aware(challenge.expires_at) <= now:
            raise AppError(410, "OTP_EXPIRED", "Verification code has expired. Please request a new code.")

        if challenge.attempts >= challenge.max_attempts:
            raise AppError(429, "OTP_LOCKED", "Too many failed attempts. Please request a new verification code.")

        if not verify_otp_hash(email, payload.code.strip(), challenge.code_hash):
            challenge.attempts += 1
            remaining = max(0, challenge.max_attempts - challenge.attempts)
            db.commit()
            raise AppError(401, "INVALID_OTP", f"Incorrect verification code. {remaining} attempt(s) remaining.")

        challenge.consumed_at = now
        pending_full_name = challenge.pending_full_name

    if payload.purpose == "signup":
        existing = db.scalar(select(User).where(User.email == email))
        if existing is not None:
            raise AppError(409, "EMAIL_EXISTS", "Account already exists. Please sign in.")
        tenant = db.scalar(select(Tenant).where(Tenant.slug == "b2c-default"))
        user = User(
            tenant_id=tenant.id if tenant else None,
            email=email,
            password_hash=hash_password(secrets.token_urlsafe(32)),
            is_active=True,
            email_verified_at=now,
            consent_accepted_at=now,
        )
        db.add(user)
        db.flush()
        db.add(VerifiedEmail(user_id=user.id, email=email, verified_at=now, is_primary=True))
        profile = CareerProfile(
            user_id=user.id,
            tenant_id=user.tenant_id,
            display_name=(pending_full_name or email.split("@")[0]).strip(),
            onboarding_completed=False,
            preferences={},
        )
        db.add(profile)
        db.flush()
        log_audit(db, user_id=user.id, action="user.signed_up_otp", resource_type="user", resource_id=str(user.id))
    else:
        user = db.scalar(select(User).where(User.email == email, User.is_active.is_(True)))
        if user is None and os.environ.get("VERCEL"):
            tenant = db.scalar(select(Tenant).where(Tenant.slug == "b2c-default"))
            user = User(
                tenant_id=tenant.id if tenant else None,
                email=email,
                password_hash=hash_password(secrets.token_urlsafe(32)),
                is_active=True,
                email_verified_at=now,
                consent_accepted_at=now,
            )
            db.add(user)
            db.flush()
        if user is None:
            raise AppError(404, "ACCOUNT_NOT_FOUND", "Account not found.")
        if user.email_verified_at is None:
            user.email_verified_at = now
        ve = db.scalar(select(VerifiedEmail).where(VerifiedEmail.email == email))
        if ve is None:
            db.add(VerifiedEmail(user_id=user.id, email=email, verified_at=now, is_primary=True))
        profile = get_or_create_profile(db, user)
        log_audit(db, user_id=user.id, action="user.signed_in_otp", resource_type="user", resource_id=str(user.id))

    token = _create_user_session(db, user, request, response)
    db.commit()

    return AuthResponse(
        access_token=token,
        user_id=str(user.id),
        email=user.email,
        display_name=profile.display_name,
        onboarding_completed=profile.onboarding_completed,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: AuthRegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    if not payload.consent_accepted:
        raise AppError(422, "CONSENT_REQUIRED", "Consent is required to create a Career Clarity profile.")

    email = payload.email.lower()
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise AppError(409, "EMAIL_EXISTS", "An account with this email already exists.")

    now = datetime.now(timezone.utc)
    tenant = db.scalar(select(Tenant).where(Tenant.slug == "b2c-default"))
    user = User(
        tenant_id=tenant.id if tenant else None,
        email=email,
        password_hash=hash_password(payload.password),
        is_active=True,
        consent_accepted_at=now,
    )
    db.add(user)
    db.flush()

    profile = CareerProfile(
        user_id=user.id,
        tenant_id=user.tenant_id,
        display_name=payload.display_name.strip(),
        onboarding_completed=False,
        preferences={},
    )
    db.add(profile)
    log_audit(db, user_id=user.id, action="user.registered", resource_type="user", resource_id=str(user.id))
    token = _create_user_session(db, user, request, response)
    db.commit()
    db.refresh(user)

    return AuthResponse(
        access_token=token,
        user_id=str(user.id),
        email=user.email,
        display_name=profile.display_name,
        onboarding_completed=profile.onboarding_completed,
    )


@router.post("/login", response_model=AuthResponse)
def login(
    payload: AuthLoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    user = db.scalar(select(User).where(User.email == payload.email.lower(), User.is_active.is_(True)))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.")

    profile = get_or_create_profile(db, user)
    log_audit(db, user_id=user.id, action="user.logged_in", resource_type="user", resource_id=str(user.id))
    token = _create_user_session(db, user, request, response)
    db.commit()

    return AuthResponse(
        access_token=token,
        user_id=str(user.id),
        email=user.email,
        display_name=profile.display_name,
        onboarding_completed=profile.onboarding_completed,
    )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    auth: tuple[User, UserSession | None] = Depends(get_current_session_and_user),
    db: Session = Depends(get_db),
) -> None:
    settings = get_settings()
    user, sess = auth
    if sess is not None:
        sess.revoked_at = datetime.now(timezone.utc)
        log_audit(db, user_id=user.id, action="user.logged_out", resource_type="user_session", resource_id=str(sess.id))
        db.commit()
    response.delete_cookie(key=settings.session_cookie_name, path="/")


@router.get("/me", response_model=ClarityProfileDTO)
def read_me(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ClarityProfileDTO:
    return build_profile_dto(db, user)


@router.get("/sessions", response_model=SessionListResponseDTO)
def list_sessions(
    auth: tuple[User, UserSession | None] = Depends(get_current_session_and_user),
    db: Session = Depends(get_db),
) -> SessionListResponseDTO:
    user, current_sess = auth
    now = datetime.now(timezone.utc)
    rows = db.scalars(
        select(UserSession)
        .where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
        .order_by(desc(UserSession.created_at))
    ).all()
    items = [
        UserSessionDTO(
            id=str(s.id),
            user_agent=s.user_agent,
            ip_address=s.ip_address,
            created_at=s.created_at.isoformat(),
            expires_at=s.expires_at.isoformat(),
            is_current=current_sess is not None and s.id == current_sess.id,
        )
        for s in rows
        if _aware(s.expires_at) > now
    ]
    return SessionListResponseDTO(sessions=items)


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_session(
    session_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    try:
        sid = uuid.UUID(session_id)
    except ValueError:
        raise AppError(404, "SESSION_NOT_FOUND", "Session not found.")
    sess = db.scalar(select(UserSession).where(UserSession.id == sid, UserSession.user_id == user.id))
    if sess is None:
        raise AppError(404, "SESSION_NOT_FOUND", "Session not found.")
    sess.revoked_at = datetime.now(timezone.utc)
    log_audit(db, user_id=user.id, action="session.revoked", resource_type="user_session", resource_id=str(sess.id))
    db.commit()


@router.get("/export")
def export_my_data(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    profile = build_profile_dto(db, user)
    assessments = db.scalars(select(AssessmentSession).where(AssessmentSession.user_id == user.id)).all()
    matches = db.scalars(select(CareerMatch).where(CareerMatch.user_id == user.id)).all()
    roadmaps = db.scalars(select(Roadmap).where(Roadmap.user_id == user.id)).all()
    runs = db.scalars(select(AIAgentRun).where(AIAgentRun.user_id == user.id)).all()

    log_audit(db, user_id=user.id, action="user.data_exported", resource_type="user", resource_id=str(user.id))
    db.commit()
    return {
        "exportedAt": datetime.now(timezone.utc).isoformat(),
        "profile": profile.model_dump(by_alias=True),
        "assessmentsCount": len(assessments),
        "careerMatches": [{"careerId": m.career_slug, "rank": m.rank, "score": m.score} for m in matches],
        "roadmaps": [{"id": str(r.id), "careerId": r.career_slug, "title": r.title} for r in roadmaps],
        "agentRunsCount": len(runs),
    }


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_data(
    response: Response,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    settings = get_settings()
    delete_user_account_and_data(db, user)
    response.delete_cookie(key=settings.session_cookie_name, path="/")


# ---------- Google OAuth 2.0 + Dev Simulator ----------

class GoogleDevLoginRequest(BaseModel):
    email: EmailStr
    fullName: str = Field(min_length=2, max_length=120)


@router.get("/providers")
def get_auth_providers() -> dict:
    settings = get_settings()
    has_google = bool(settings.google_client_id and settings.google_client_secret)
    return {
        "emailOtp": True,
        "googleOAuth": has_google,
        "googleDevMode": (not has_google) and settings.environment.lower() != "production",
    }


def _upsert_google_user(db: Session, email: str, full_name: str, avatar_url: str | None = None) -> tuple[User, CareerProfile]:
    now = datetime.now(timezone.utc)
    email = email.lower().strip()
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        tenant = db.scalar(select(Tenant).where(Tenant.slug == "b2c-default"))
        user = User(
            tenant_id=tenant.id if tenant else None,
            email=email,
            password_hash=hash_password(secrets.token_urlsafe(32)),
            is_active=True,
            email_verified_at=now,
            consent_accepted_at=now,
        )
        db.add(user)
        db.flush()
        db.add(VerifiedEmail(user_id=user.id, email=email, verified_at=now, is_primary=True))
        profile = CareerProfile(
            user_id=user.id,
            tenant_id=user.tenant_id,
            display_name=full_name.strip(),
            avatar_url=avatar_url,
            onboarding_completed=False,
            preferences={},
        )
        db.add(profile)
        db.flush()
        log_audit(db, user_id=user.id, action="user.signed_up_google", resource_type="user", resource_id=str(user.id))
    else:
        if not user.is_active:
            raise AppError(403, "ACCOUNT_DISABLED", "Account is disabled.")
        if user.email_verified_at is None:
            user.email_verified_at = now
        if db.scalar(select(VerifiedEmail).where(VerifiedEmail.email == email)) is None:
            db.add(VerifiedEmail(user_id=user.id, email=email, verified_at=now, is_primary=True))
        profile = get_or_create_profile(db, user)
        if avatar_url and not profile.avatar_url:
            profile.avatar_url = avatar_url
        log_audit(db, user_id=user.id, action="user.signed_in_google", resource_type="user", resource_id=str(user.id))
    return user, profile


@router.get("/google/login")
def google_oauth_login():
    settings = get_settings()
    if not settings.google_client_id or not settings.google_client_secret:
        raise AppError(400, "GOOGLE_NOT_CONFIGURED", "Google OAuth client credentials are not configured.")
    state = secrets.token_urlsafe(24)
    params = urllib.parse.urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": settings.google_redirect_uri,
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "access_type": "online",
            "prompt": "select_account",
        }
    )
    resp = RedirectResponse(url=f"https://accounts.google.com/o/oauth2/v2/auth?{params}")
    resp.set_cookie(key="careertech_oauth_state", value=state, httponly=True, samesite="lax", max_age=600, path="/")
    return resp


@router.get("/google/callback")
def google_oauth_callback(
    request: Request,
    code: str = Query(...),
    state: str = Query(...),
    careertech_oauth_state: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if not settings.google_client_id or not settings.google_client_secret:
        raise AppError(400, "GOOGLE_NOT_CONFIGURED", "Google OAuth is not configured.")
    if not careertech_oauth_state or not secrets.compare_digest(state, careertech_oauth_state):
        raise AppError(400, "INVALID_OAUTH_STATE", "Invalid OAuth state parameter.")

    tok_resp = httpx.post(
        "https://oauth2.googleapis.com/token",
        data={
            "code": code,
            "client_id": settings.google_client_id,
            "client_secret": settings.google_client_secret,
            "redirect_uri": settings.google_redirect_uri,
            "grant_type": "authorization_code",
        },
        timeout=10.0,
    )
    if tok_resp.status_code != 200:
        raise AppError(401, "GOOGLE_TOKEN_FAILED", "Failed to exchange Google authorization code.")
    access_tok = tok_resp.json().get("access_token")

    info_resp = httpx.get(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        headers={"Authorization": f"Bearer {access_tok}"},
        timeout=10.0,
    )
    if info_resp.status_code != 200:
        raise AppError(401, "GOOGLE_USERINFO_FAILED", "Failed to fetch Google user profile.")
    info = info_resp.json()
    email = info.get("email")
    if not email:
        raise AppError(400, "GOOGLE_NO_EMAIL", "Google account did not provide an email address.")
    full_name = info.get("name") or email.split("@")[0]
    avatar_url = info.get("picture")

    user, profile = _upsert_google_user(db, email, full_name, avatar_url)
    target_path = "/clarity" if profile.onboarding_completed else "/onboarding"
    redirect_resp = RedirectResponse(url=f"{settings.frontend_base_url}{target_path}")
    _create_user_session(db, user, request, redirect_resp)
    redirect_resp.delete_cookie("careertech_oauth_state", path="/")
    db.commit()
    return redirect_resp


@router.post("/google/dev-login", response_model=AuthResponse)
def google_dev_login(
    payload: GoogleDevLoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    settings = get_settings()
    if settings.environment.lower() == "production":
        raise AppError(403, "DEV_AUTH_DISABLED", "Development Google login is disabled in production.")
    user, profile = _upsert_google_user(db, payload.email, payload.fullName)
    token = _create_user_session(db, user, request, response)
    db.commit()
    return AuthResponse(
        access_token=token,
        user_id=str(user.id),
        email=user.email,
        display_name=profile.display_name,
        onboarding_completed=profile.onboarding_completed,
    )
