# Yotta Cloud Sizing & Assumptions

**Disclaimer:** All workload figures below are engineering estimates based on explicit assumptions (`TBD` where company/Yotta inputs are pending). No Yotta pricing or hardware availability is invented.

## A. Known Facts (`VERIFIED`)
- Modular monolith: Next.js 15 frontend + FastAPI backend (`201` OpenAPI operations) + SQLAlchemy (`116` tables).
- AI inference uses external REST APIs (`Groq`/`Gemini`/`OpenAI`) or optional `shakti_studio` adapter -> **0 GPU required unless self-hosted**.
- Connection pooling configured (`db_pool_size=10`, `db_max_overflow=20`); Redis Lua rate limiter + S3 `boto3` storage implemented.

## B. Defensible Sizing Scenarios
| Metric / Resource | Pilot (`50–200` concurrent) | Growth (`500–2,000` concurrent) | Enterprise (`5,000–20,000+` concurrent) |
| :--- | :--- | :--- | :--- |
| **Est. API Throughput** | `10–40` req/s | `100–350` req/s | `800–3,000+` req/s |
| **App Compute (FE + BE)** | `2` vCPU, `4` GB RAM | `2 × (4` vCPU, `8` GB RAM) | `4+` auto-scaling nodes (`8` vCPU, `16` GB RAM) |
| **PostgreSQL 16 + pgvector** | `2` vCPU, `4` GB RAM, `50` GB SSD | `4` vCPU, `16` GB RAM, `250` GB SSD (Primary + Replica) | `8–16` vCPU, `32–64` GB RAM HA Cluster, `1` TB+ NVMe |
| **DB Connections** | `10–30` | `50–120` (PgBouncer recommended) | `200+` via PgBouncer |
| **Redis Memory** | `512` MB (Rate limit + cache) | `2` GB HA | `4–8` GB Clustered HA |
| **Object Storage (S3)** | `50` GB | `250` GB | `1` TB+ |
| **GPU (Self-Hosted LLM)** | `0` (External API) | `TBD` (only if Shakti/self-hosted confirmed) | `TBD` (depends on token/s & model size) |
| **RPO / RTO Target (`PROPOSED`)** | RPO `24h` / RTO `4h` | RPO `1h` / RTO `1h` | RPO `<15m` / RTO `<30m` |
