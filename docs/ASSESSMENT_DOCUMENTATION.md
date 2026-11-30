# CareerTech AI OS — Assessment & CAREERDON Integration Documentation

## 1. Current Scoring Architecture (`IMPLEMENTED`)
- **Adapter Interface:** `backend/app/services/assessment_methodology.py` (`ScoringMethodologyAdapter` protocol).
- **Active Default:** `DeterministicV1Adapter` (`deterministic_v1`, `v1.0.0`).
  - Evaluates `scale`, `single_choice`, and `multi_choice` responses deterministically.
  - Explicitly labeled as a structured self-reflection tool, **not** a CAREERDON or clinically validated psychometric instrument.

## 2. CAREERDON Integration Readiness (`PARTIALLY IMPLEMENTED` / `REQUIRES COMPANY CONFIRMATION`)
- **Adapter Placeholder:** `CareerdonPendingAdapter` (`careerdon_pending`).
- **Behavior:** Returns HTTP `501 CAREERDON_AWAITING_APPROVAL` until official company specifications are supplied.
- **Pending Company Inputs:**
  1. Official CAREERDON question bank & item IDs
  2. Official assessment domains & sub-scales
  3. Proprietary scoring formulas & item weightages
  4. Age/cohort norming tables & cutoff bands
  5. Official interpretation rules & approved PDF report templates
