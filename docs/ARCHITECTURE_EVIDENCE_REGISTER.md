# Architecture Evidence Register

| Claim ID | Technical Claim | Source File / Test | Verification Status |
| :--- | :--- | :--- | :--- |
| **EV-01** | Frontend uses Next.js `^15.5.0`, React `^19.0.0`, TypeScript `^5.7.0`, Tailwind `^3.4.0` | `frontend/package.json` | Directly verified from code |
| **EV-02** | Backend uses FastAPI `>=0.115.0`, SQLAlchemy `>=2.0.36`, Alembic `>=1.14.0`, LangGraph `>=0.2.50`, ReportLab `>=4.2.5` | `backend/pyproject.toml` | Directly verified from code |
| **EV-03** | API exposes **201** OpenAPI operations across Auth, Clarity, Positioning, Visibility, Programs 01–06, Health | `app.openapi()` (`task-2193`) | Directly verified from code |
| **EV-04** | Database schema comprises **116** SQLAlchemy tables across 9 Alembic revisions (`8b27d4dc7877`..`8c9531141f26`) | `alembic upgrade head` (`task-2118`) | Verified by executed test |
| **EV-05** | Production config fails safely if `ENVIRONMENT=production` with SQLite `DATABASE_URL` | `backend/app/core/config.py`, `test_production_sqlite_guard` | Verified by executed test |
| **EV-06** | S3 `boto3` storage & Redis Lua rate limiting work with local/in-memory fallbacks | `test_infra_s3_redis_db.py` (mocked S3 & Redis) | Verified by executed test (mocked) |
| **EV-07** | All 4 PDF endpoints enforce auth/tenant isolation & render valid multi-page A4 PDFs | `test_gap_closure_api.py`, `verify_pdfs.py` (`pypdf`) | Verified by executed test |
| **EV-08** | Backend `pytest -v` passes 17/17; Frontend `vitest` passes 84/84; `next build` builds 82 routes; Playwright passes 88/88 checks | `task-2113`, `task-2114`, `task-2132` | Verified by executed test |
| **EV-09** | Vercel `/api/v1/*` proxy rewrite serves live `/api/v1/auth/providers` (`200`) | `frontend/next.config.mjs`, `task-2183` | Verified live |
| **EV-10** | CAREERDON scoring & Shakti Studio live inference are not yet active | `assessment_methodology.py`, `providers.py` | Pending external input |
