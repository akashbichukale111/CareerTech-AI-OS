# Database Migration Coverage (`VERIFIED` — 116 / 116 Tables)

- **ORM Models:** 116 tables across Core (`24`), Positioning (`16`), Visibility (`10`), Program 01 School (`10`), Program 02 Graduate (`4`), Program 03 Founder (`4`), Program 04 Institutions (`14`), Program 05 Enterprise (`15`), Program 06 Incubators (`12`), plus shared auth/knowledge/memory tables.
- **Alembic Chain:**
  1. `8b27d4dc7877` — Initial Career Clarity schema
  2. `8ab9ff14b144` — OTP, sessions, verified email, full profile
  3. `d4d82df23d89` — Module 02 Positioning (`pos_*`)
  4. `0f003b4edd50` — `user_memories`
  5. `24a86b1b484e` — `pos_ats_reports.resume_id` nullable
  6. `88815d44f1d4` — Module 03 Visibility (`vis_*`)
  7. `03c3f57aa8c5` — Program 01 School Career (`sc_*`)
  8. `401151fa216f` — Program 02 Graduate Launch (`gl_*`) + SQLite batch compatibility fix
  9. `8c9531141f26` — Programs 03–06 (`fg_*`, `inst_*`, `ew_*`, `inc_*`)
- **Fresh Upgrade Verification:** `alembic upgrade head` on a clean DB produced `MODEL_TABLES: 116`, `ALEMBIC_TABLES: 116`, `MISSING: []`.
- **Production Guard:** `Settings.validate_production_config()` raises `RuntimeError` if `ENVIRONMENT=production` and `DATABASE_URL` uses SQLite (`test_production_sqlite_guard` passed).
