# Database Architecture Review (`116` Tables)

## 1. Domain Map & Table Counts
| Domain / Module | Prefix | Table Count | Key Entities | Migration Revision |
| :--- | :--- | :---: | :--- | :--- |
| **Core & Clarity (M01)** | *(unprefixed)* | 24 | `tenants`, `users`, `user_sessions`, `otp_challenges`, `career_profiles`, `assessment_*`, `career_*`, `roadmaps`, `knowledge_*`, `user_memories`, `audit_logs` | `8b27d4dc7877`..`0f003b4edd50` |
| **Positioning (M02)** | `pos_` | 16 | `pos_resumes`, `pos_resume_versions`, `pos_ats_reports`, `pos_job_matches`, `pos_interview_*`, `pos_cover_letters`, `pos_job_applications` | `d4d82df23d89`, `24a86b1b484e` |
| **Visibility (M03)** | `vis_` | 10 | `vis_portfolios`, `vis_projects`, `vis_skills`, `vis_github_repos`, `vis_seo_analyses`, `vis_analytics_events` | `88815d44f1d4` |
| **Program 01: School** | `sc_` | 10 | `sc_organizations`, `sc_classes`, `sc_student_profiles`, `sc_guardian_links`, `sc_consent_records`, `sc_guidance_reports` | `03c3f57aa8c5` |
| **Program 02: Graduate** | `gl_` | 4 | `gl_graduate_profiles`, `gl_employability_assessments`, `gl_roadmaps`, `gl_practice_sessions` | `401151fa216f` |
| **Program 03: Founder** | `fg_` | 4 | `fg_growth_profiles`, `fg_growth_goals`, `fg_leadership_runs`, `fg_startup_ideas` | `8c9531141f26` |
| **Program 04: Institutions** | `inst_` | 14 | `inst_institutions`, `inst_memberships`, `inst_departments`, `inst_student_enrollments`, `inst_assessment_*`, `inst_audit_events` | `8c9531141f26` |
| **Program 05: Enterprise** | `ew_` | 15 | `ew_organizations`, `ew_memberships`, `ew_employees`, `ew_employee_skills`, `ew_development_plans`, `ew_outplacement_*`, `ew_audit_events` | `8c9531141f26` |
| **Program 06: Incubators** | `inc_` | 12 | `inc_organizations`, `inc_memberships`, `inc_programs`, `inc_cohorts`, `inc_applications`, `inc_startups`, `inc_mentors`, `inc_audit_events` | `8c9531141f26` |
| **Total** | | **116** | *(Verified via `alembic upgrade head` -> `MODEL_TABLES: 116, ALEMBIC_TABLES: 116`)* | |

## 2. Architectural Assessment & Risks
- **Strengths:** Shared `users.id` and `tenants.id` prevent duplicate accounts; `ondelete="CASCADE"` protects parent cleanup; unique constraints prevent duplicate memberships and enrollments per tenant.
- **Complexity & Optimization Opportunities (`PROPOSED`):**
  1. `116` tables in a single schema is manageable for a modular monolith, though `pos_*` (16 tables) and `inst_*`/`ew_*`/`inc_*` (41 tables) have overlapping audit/membership patterns that could be consolidated long-term.
  2. PostgreSQL `pgvector` indexing (`IVFFlat`/`HNSW` on `knowledge_chunks.embedding`) should be applied in production once PostgreSQL is provisioned (currently JSON/text fallback on SQLite).
  3. Add explicit data-retention archival jobs for `user_sessions`, `otp_challenges`, and `*_audit_events`.
