# Security Architecture — CareerTech AI OS (Module 01)

## 1. Authentication & Email OTP Security

- **Zero-cost, passwordless Email OTP**: No SMS/mobile OTP dependency.
- **OTP Generation & Hashing**: 6-digit codes are generated using `secrets.randbelow(10)` and stored exclusively as **HMAC-SHA256** digests (`hash_otp(email, code)`) using `JWT_SECRET_KEY`. Plaintext OTPs are never persisted in the database.
- **Expiration & Abuse Controls**:
  - `OTP_EXPIRE_MINUTES=10` (returns `410 OTP_EXPIRED` after expiry).
  - `OTP_MAX_ATTEMPTS=5` (returns `429 OTP_LOCKED` after 5 failed attempts).
  - `OTP_RESEND_COOLDOWN_SECONDS=30` (returns `429 OTP_COOLDOWN`).
- **SMTP vs Development Delivery Mode**:
  - Production requires `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`.
  - When `SMTP_HOST` is unset in non-production environments, the backend uses `deliveryMode: "development_preview"` and explicitly labels the preview code in the UI. This mode is disabled when `ENVIRONMENT=production`.

## 2. Session & Cookie Security

- **HttpOnly Sessions**: Verified logins create a `UserSession` record storing only the **HMAC-SHA256 hash** of a 48-byte `secrets.token_urlsafe` token, delivered in an `HttpOnly`, `SameSite=Lax` cookie (`careertech_session`).
- **Session Revocation**: Users can list active sessions (`GET /api/v1/auth/sessions`), revoke individual sessions (`DELETE /api/v1/auth/sessions/{id}`), or sign out (`POST /api/v1/auth/logout`).
- **User Data Isolation**: Every query for profiles, assessments, matches, shortlists, skill gaps, roadmaps, and AI agent runs is scoped strictly by `user_id == current_user.id`.

## 3. Data Privacy, Consent & AI Safety

- **Verified Email Protection**: Users cannot arbitrarily overwrite their verified email in profile edits; email changes require a fresh verification flow.
- **Data Portability & Deletion**: `GET /api/v1/auth/export` exports all user data as JSON; `DELETE /api/v1/auth/me` cascades deletion across all owned tables and logs an audit event.
- **School-Age Guardian Consent**: Onboarding includes an explicit guardian consent control for school-age learners.
- **AI & RAG Defenses**: Prompt-injection patterns are detected and sanitized (`sanitize_user_prompt`), and each LangGraph agent enforces least-privilege tool permissions (`AGENT_TOOL_PERMISSIONS`).
- **Rate Limiting & Audit Logging**: Sliding-window per-IP rate limiting middleware (`429 RATE_LIMITED`) and immutable `audit_logs` records for auth, profile, assessment, roadmap, and agent actions.
