from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.visibility.models import Portfolio, SEOAnalysis


def analyze_seo(db: Session, user: User) -> dict:
    p = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))
    if p is None:
        raise AppError(404, "PORTFOLIO_NOT_FOUND", "Create your portfolio before running SEO analysis.")

    checks = [
        {"key": "headline", "label": "Clear professional headline", "passed": len(p.headline.strip()) >= 15, "reason": "Search engines and recruiters scan your headline first."},
        {"key": "about", "label": "About section (50+ characters)", "passed": len(p.about_me.strip()) >= 50, "reason": "Provides rich context and natural role keywords."},
        {"key": "projects", "label": "At least 2 showcased projects", "passed": len(p.projects) >= 2, "reason": "Demonstrates applied skills and improves page depth."},
        {"key": "skills", "label": "At least 4 listed skills", "passed": len(p.skills) >= 4, "reason": "Helps match domain-specific search queries."},
        {"key": "links", "label": "Social or GitHub links added", "passed": len(p.social_links) >= 1, "reason": "Connects your portfolio to verifiable external profiles."},
        {"key": "published", "label": "Portfolio published publicly", "passed": p.status == "published", "reason": "Draft portfolios are private and not publicly reachable."},
    ]

    score = round((sum(1 for c in checks if c["passed"]) / len(checks)) * 100, 1)
    seo_title = f"{p.title} | {p.professional_identity}"[:180]
    meta_desc = (p.short_bio or p.about_me or p.headline)[:158]
    keywords = [p.professional_identity] + [sk.name for sk in p.skills[:8]]
    recs = [f"{c['label']}: {c['reason']}" for c in checks if not c["passed"]]

    rec = SEOAnalysis(
        portfolio_id=p.id,
        score=score,
        seo_title=seo_title,
        meta_description=meta_desc,
        keywords=keywords,
        checks=checks,
        recommendations=recs,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    return {
        "id": str(rec.id),
        "score": rec.score,
        "seoTitle": rec.seo_title,
        "metaDescription": rec.meta_description,
        "keywords": rec.keywords,
        "checks": rec.checks,
        "recommendations": rec.recommendations,
        "note": "SEO readiness checks structural best practices and does not guarantee search engine ranking.",
    }


def get_latest_seo(db: Session, user: User) -> dict | None:
    p = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))
    if p is None:
        return None
    rec = db.scalar(select(SEOAnalysis).where(SEOAnalysis.portfolio_id == p.id).order_by(desc(SEOAnalysis.created_at)))
    if rec is None:
        return None
    return {
        "id": str(rec.id),
        "score": rec.score,
        "seoTitle": rec.seo_title,
        "metaDescription": rec.meta_description,
        "keywords": rec.keywords,
        "checks": rec.checks,
        "recommendations": rec.recommendations,
    }
