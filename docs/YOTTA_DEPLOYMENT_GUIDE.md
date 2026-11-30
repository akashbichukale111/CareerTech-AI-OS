# Yotta Cloud Deployment Readiness Guide

**Status:** `PROPOSED` · `REQUIRES COMPANY CONFIRMATION` (No Yotta infrastructure has been provisioned)

## 1. Required Cloud Services
- **Frontend:** Node.js 22+ container running `next start` (or static/SSR deployment).
- **Backend:** Python 3.12+ container running `uvicorn app.main:app` with PostgreSQL connection pooling (`DB_POOL_SIZE=10`, `DB_MAX_OVERFLOW=20`).
- **Database:** Managed **PostgreSQL 16 + pgvector** (`DATABASE_URL=postgresql+psycopg://...`). Replaces ephemeral SQLite fallback.
- **Object Storage:** S3-compatible bucket (`STORAGE_BACKEND=s3`, `S3_ENDPOINT_URL`, `S3_BUCKET`, `S3_REGION`) for resumes and generated PDFs (`backend/app/services/storage_service.py`).
- **Cache / Rate Limiting:** Managed **Redis** (`REDIS_URL=redis://...`) used automatically by `RateLimitMiddleware` (`backend/app/core/rate_limit.py`).
- **AI Inference:** External LLM APIs (0 GPU required) OR Yotta Shakti Studio (`SHAKTI_STUDIO_*`) / dedicated GPU nodes if self-hosting models.

## 2. Preliminary Sizing Scenarios (Assumptions Only — Confirm Concurrency)
| Tier | Assumed Concurrent Users | App Compute | Database (PG + pgvector) | GPU | Storage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Pilot** | 50–200 | 2 vCPU, 4 GB RAM | 2 vCPU, 4 GB RAM, 50 GB SSD | 0 (External LLM API) | 50 GB S3 + daily backup |
| **Medium** | 500–2,000 | 2× (4 vCPU, 8 GB RAM) + Redis | 4 vCPU, 16 GB RAM, 250 GB SSD | Optional (if self-hosting) | 250 GB S3 + PITR |
| **Enterprise** | 5,000–20,000+ | Auto-scaling 4+ nodes (8 vCPU, 16 GB RAM) + Redis | 8–16 vCPU, 32–64 GB RAM HA | Dedicated if self-hosting | 1 TB+ S3 + Multi-AZ DR |
