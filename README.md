# CareerTech AI OS — Complete Career Intelligence Platform (Modules 01, 02 & 03)

A unified, extensible CareerTech software product combining the **CareerTech AI OS** homepage (`/`) with:
- **Module 01 — Career Clarity Engine** (`/clarity/*`, Purple identity)
- **Module 02 — Professional Positioning Engine** (`/positioning/*`, Orange identity)
- **Module 03 — Digital Visibility Engine** (`/visibility/*` + public `/portfolio/[username]`, Teal identity)

Backed by a modular **FastAPI + PostgreSQL/SQLite + Alembic + LangGraph + Groq/Gemini + RAG + Persistent User Memory** backend.

---

## Architecture Overview

```
careertech_Ai_Os/
├── frontend/                   # Unified Next.js 15 + React 19 + TypeScript + Tailwind CSS
│   ├── src/app/page.tsx        # Main Homepage (/)
│   ├── src/app/clarity/        # 13 Career Clarity Engine routes (/clarity/*)
│   ├── src/components/home/    # Migrated lavender homepage & animations
│   ├── src/components/clarity/ # Accessible UI components & Recharts visualizations
│   ├── src/modules/clarity/    # Feature screens, hooks, autosave, validation
│   └── src/services/clarity/   # Typed API client (live + mock test transport)
├── backend/                    # FastAPI + Pydantic v2 + SQLAlchemy 2.0 + Alembic + LangGraph
│   ├── app/api/v1/             # REST endpoints (/auth, /clarity, /agents, /knowledge)
│   ├── app/core/               # Config, JWT + bcrypt security, rate limit, structured logging
│   ├── app/db/                 # 19 SQLAlchemy models, UUID PKs, seed data
│   ├── app/services/           # Assessment, Career Matching, Skill Gap, Roadmap, Transition
│   ├── app/agents/             # 5-agent LangGraph StateGraph + deterministic fallback
│   ├── app/rag/                # Document ingestion, chunking, embeddings, cosine/pgvector retrieval
│   ├── alembic/                # Database migrations
│   └── tests/                  # Pytest API, auth isolation, agent, RAG, and workflow tests
├── docs/                       # Audit report, architecture, ER diagram, screenshots
├── docker-compose.yml          # PostgreSQL (pgvector:pg16) + FastAPI + Next.js
└── .env.example                # Environment configuration template
```

---

## Quick Start (Local Development)

### 1. Start the Backend (FastAPI + SQLite/PostgreSQL)

```powershell
cd backend
.\.venv\Scripts\python -m alembic upgrade head
.\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

- OpenAPI / Swagger UI: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/health`

### 2. Start the Frontend (Next.js)

```powershell
cd frontend
npm install
npm run dev
```

- Main Homepage: `http://127.0.0.1:3000/`
- Career Clarity Dashboard (M01): `http://127.0.0.1:3000/clarity`
- Professional Positioning Dashboard (M02): `http://127.0.0.1:3000/positioning`
- Digital Visibility Dashboard (M03): `http://127.0.0.1:3000/visibility`
- Public Portfolio Route: `http://127.0.0.1:3000/portfolio/<username>`

### 3. Run with Docker Compose (PostgreSQL + pgvector)

```bash
cp .env.example .env
docker compose up --build
```

---

## Running Tests

### Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\pytest -v
```

### Frontend (`tsc` + `vitest` + `next build`)
```powershell
cd frontend
npm run typecheck
npm test
npm run build
```

---

## Key Features Implemented

1. **Unified Application**: `/` preserves the exact light-lavender homepage, hero orbit, 3 engine cards, animations, and responsiveness; `/clarity/*` delivers all 15 Career Clarity capabilities.
2. **Career Intelligence Engine**: Configurable 4-type Assessment Engine (Interest, Aptitude, Personality, Technical), deterministic multi-factor Career Recommendation Engine, Skill Gap Engine, Dependency-aware Roadmap Engine, and 3-stage Career Transition Planner.
3. **Five Specialized LangGraph AI Agents**: `career_discovery`, `psychometric_support`, `career_matching`, `skill_gap_analysis`, and `career_roadmap` orchestrated via a typed `StateGraph` with tool permissions, prompt-injection sanitization, human-review states, and a clearly labelled deterministic fallback when no LLM key is configured.
4. **Career Knowledge RAG**: Document ingestion -> parsing -> overlapping chunking -> embeddings -> retrieval with source provenance and versioning.
5. **Security**: JWT + bcrypt auth, user-level data isolation, rate limiting, audit logging, input validation, and account/data deletion (`DELETE /api/v1/auth/me`).
