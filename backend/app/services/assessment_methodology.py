"""Configurable Assessment Scoring Methodology Interface (Deterministic v1 + CAREERDON Integration-Ready Adapter)."""

from dataclasses import dataclass
from typing import Any, Protocol

from app.core.config import get_settings
from app.core.errors import AppError


@dataclass
class MethodologyStatus:
    key: str
    version: str
    status: str  # "active" | "awaiting_company_specification"
    compliant_label: str
    pending_requirements: list[str]


class ScoringMethodologyAdapter(Protocol):
    key: str
    version: str

    def describe(self) -> MethodologyStatus: ...

    def score(self, questions: list[Any], responses: dict[str, Any]) -> tuple[dict[str, float], dict[str, float], str]: ...


class DeterministicV1Adapter:
    key = "deterministic_v1"
    version = "1.0.0"

    def describe(self) -> MethodologyStatus:
        return MethodologyStatus(
            key=self.key,
            version=self.version,
            status="active",
            compliant_label="CareerTech Deterministic Weighted Reflection v1.0 (Not CAREERDON)",
            pending_requirements=[],
        )

    def score(self, questions: list[Any], responses: dict[str, Any]) -> tuple[dict[str, float], dict[str, float], str]:
        from collections import defaultdict

        dim_totals: dict[str, float] = defaultdict(float)
        dim_max: dict[str, float] = defaultdict(float)
        for q in questions:
            val = responses.get(q.question_key)
            weights = q.scoring_weights or {}
            if q.kind == "scale" and isinstance(val, (int, float)):
                scale_max = float(q.scale_meta["max"]) if q.scale_meta else 5.0
                for dim_key, w in weights.items():
                    dim_totals[dim_key] += float(val) * float(w)
                    dim_max[dim_key] += scale_max * float(w)
            elif q.kind == "single_choice" and isinstance(val, str):
                opt_weights = weights.get(val, {})
                if isinstance(opt_weights, dict):
                    for dim_key, pts in opt_weights.items():
                        dim_totals[dim_key] += float(pts)
                        dim_max[dim_key] += 5.0
            elif q.kind == "multi_choice" and isinstance(val, list):
                for chosen in val:
                    opt_weights = weights.get(chosen, {})
                    if isinstance(opt_weights, dict):
                        for dim_key, pts in opt_weights.items():
                            dim_totals[dim_key] += float(pts)
                            dim_max[dim_key] += 3.0
        methodology_note = (
            "Methodology: deterministic_v1 (v1.0.0). Deterministic weighted scoring across submitted responses. "
            "This is a structured self-reflection tool, not a CAREERDON or clinically validated psychometric instrument."
        )
        return dict(dim_totals), dict(dim_max), methodology_note


class CareerdonPendingAdapter:
    """Integration-ready placeholder for official CAREERDON scoring rules. Never fabricates proprietary formulas."""

    key = "careerdon_pending"
    version = "0.0.0-pending"

    PENDING_CHECKLIST = [
        "Official CAREERDON question bank & item IDs",
        "Official assessment domains & sub-scales",
        "Proprietary scoring formulas & item weightages",
        "Age/cohort norming tables & cutoff bands",
        "Official interpretation rules & approved PDF report templates",
    ]

    def describe(self) -> MethodologyStatus:
        return MethodologyStatus(
            key=self.key,
            version=self.version,
            status="awaiting_company_specification",
            compliant_label="CAREERDON Methodology Awaiting Official Company Specification",
            pending_requirements=self.PENDING_CHECKLIST,
        )

    def score(self, questions: list[Any], responses: dict[str, Any]) -> tuple[dict[str, float], dict[str, float], str]:
        raise AppError(
            501,
            "CAREERDON_AWAITING_APPROVAL",
            "CAREERDON scoring methodology is awaiting official company specifications (question bank, weights, norms).",
        )


def get_methodology_adapter(methodology_key: str | None = None) -> ScoringMethodologyAdapter:
    key = methodology_key or get_settings().assessment_methodology
    if key == "careerdon_pending":
        return CareerdonPendingAdapter()
    return DeterministicV1Adapter()
