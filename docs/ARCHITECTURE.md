# System Architecture — CareerTech AI OS (Module 01)

## 1. High-Level Architecture

```mermaid
flowchart LR
  User["Learner / User"] --> NextJS["Next.js 15 App (/ & /clarity/*)"]
  NextJS -->|"REST /api/v1 (JWT Bearer)"| FastAPI["FastAPI Backend"]
  FastAPI --> Auth["Auth & Security (JWT, bcrypt, Rate Limit, Audit)"]
  FastAPI --> Intel["Career Intelligence Services"]
  FastAPI --> Agents["LangGraph 5-Agent Orchestrator"]
  FastAPI --> RAG["Career Knowledge RAG"]
  Intel --> DB[("PostgreSQL 16 + pgvector / SQLite")]
  Agents --> Intel
  Agents --> RAG
  Agents -.->|"Optional when key set"| LLM["OpenAI / Gemini LLM"]
```

## 2. Five Specialized LangGraph Agents

All five agents share `ClarityAgentState(TypedDict)` and enforce per-agent tool permissions (`AGENT_TOOL_PERMISSIONS`):

1. **Career Discovery Agent (`career_discovery`)**: Inspects user profile & skills and retrieves grounded RAG chunks.
2. **Psychometric Assessment Support Agent (`psychometric_support`)**: Summarizes completed and in-progress assessment sessions without claiming clinical validity.
3. **Career Matching Agent (`career_matching`)**: Runs deterministic multi-factor matching (Skills 50%, Interests 25%, Aptitude 15%, Education & Preferences 10%).
4. **Skill Gap Analysis Agent (`skill_gap_analysis`)**: Computes current vs required competency levels and assigns `high` / `medium` / `low` priority.
5. **Career Roadmap Agent (`career_roadmap`)**: Generates milestone plans / 3-stage transition guidance and flags `awaiting_review` when human sign-off is appropriate.

When `OPENAI_API_KEY` or `GEMINI_API_KEY` is not configured, the synthesizer runs in **`deterministic_fallback`** mode and explicitly labels the output as such.
