# Module 02 — Professional Positioning Engine Integration Plan

## 1. Module 01 Audit Summary
- **Frontend**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS (`src/modules/clarity/`, `src/components/clarity/`, `src/services/clarity/`).
- **Backend**: FastAPI + Pydantic v2 + SQLAlchemy 2.0 + Alembic + LangGraph (`backend/app/`).
- **Auth & Global Identity**: Email OTP + Google OAuth / Dev Sign-In, `HttpOnly` `careertech_session` cookie + Bearer JWT, shared `ProfileProvider` (`useProfile`) backed by `users` and `career_profiles`.
- **Shared Data**: `ProfileSkill`, `EducationRecord`, `CareerOccupation`, `CareerMatch`, `Roadmap` live in Module 01 and are reused directly by Module 02 without duplicating user or skill tables.

## 2. Module 02 Architecture
- **Backend Module**: `backend/app/modules/positioning/` (`models.py`, `schemas.py`, `parsing_service.py`, `resume_service.py`, `ats_service.py`, `job_match_service.py`, `linkedin_service.py`, `interview_service.py`, `cover_letter_service.py`, `tracker_service.py`, `readiness_service.py`, `agents.py`, `router.py`).
- **Frontend Module**: `frontend/src/modules/positioning/` (`PositioningShell.tsx`, `PositioningSidebar.tsx`, `PositioningTopbar.tsx`, `routes.ts`, `client.ts`, `types.ts`) and routes under `frontend/src/app/positioning/*`.
- **Visual Identity**: Warm Orange (`#ff8a1f` / `#f97316`) primary accent integrated into the existing CareerTech lavender/white design system.
- **Strict Scope**: Module 03 (Digital Visibility Engine) remains unimplemented ("Coming Soon").
