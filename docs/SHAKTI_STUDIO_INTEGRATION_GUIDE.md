# Shakti Studio Integration Guide

**Status:** `PARTIALLY IMPLEMENTED` (Adapter Ready, Disabled by Default) · `REQUIRES COMPANY CONFIRMATION`

## 1. Implemented Adapter
- **Registry & Health:** `backend/app/agents/providers.py` (`get_provider_health()`, `call_shakti_studio()`), exposed via `GET /api/v1/agents/providers/health`.
- **Workflow Integration:** `backend/app/agents/workflow.py` checks `LLM_PROVIDER=shakti_studio`.
- **Safety:** Disabled unless `SHAKTI_STUDIO_API_URL`, `SHAKTI_STUDIO_API_KEY`, and `SHAKTI_STUDIO_MODEL` are explicitly configured; falls back cleanly to `deterministic_fallback`.

## 2. Pending Information from Company / Yotta
1. Official Shakti Studio API base URL and authentication mechanism (Bearer API key vs mTLS).
2. Supported OpenAI-compatible `/chat/completions` contract and model identifiers.
3. Embedding endpoint specification for `backend/app/rag/` vector indexing (if replacing local 128-dim embeddings).
4. Rate limits, SLA, and VPC peering / private endpoint details.
