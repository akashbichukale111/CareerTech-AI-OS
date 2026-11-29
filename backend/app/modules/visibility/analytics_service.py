from collections import Counter
import hashlib
import uuid
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import User
from app.modules.visibility.models import Portfolio, PortfolioAnalyticsEvent
from app.modules.visibility.schemas import AnalyticsEventRequest


def record_public_event(
    db: Session,
    *,
    portfolio_id: uuid.UUID,
    payload: AnalyticsEventRequest,
    client_ip: str | None = None,
) -> dict:
    v_hash = hashlib.sha256((client_ip or "anon").encode("utf-8")).hexdigest()[:16]
    ev = PortfolioAnalyticsEvent(
        portfolio_id=portfolio_id,
        event_type=payload.event_type,
        target_id=payload.target_id,
        visitor_hash=v_hash,
        referrer=(payload.referrer or "")[:300] or None,
    )
    db.add(ev)
    db.commit()
    return {"recorded": True, "eventType": payload.event_type}


def get_analytics_summary(db: Session, user: User) -> dict:
    p = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))
    if p is None:
        return {
            "totalViews": 0,
            "uniqueVisitors": 0,
            "projectClicks": 0,
            "githubClicks": 0,
            "demoClicks": 0,
            "contactClicks": 0,
            "dailyTrend": [],
            "topProjects": [],
        }

    events = db.scalars(select(PortfolioAnalyticsEvent).where(PortfolioAnalyticsEvent.portfolio_id == p.id)).all()
    views = [e for e in events if e.event_type == "view"]
    unique_v = len({e.visitor_hash for e in views if e.visitor_hash})
    day_counts = Counter(e.created_at.strftime("%Y-%m-%d") for e in events)
    proj_counts = Counter(e.target_id for e in events if e.event_type == "project_click" and e.target_id)
    proj_names = {str(pr.id): pr.title for pr in p.projects}

    return {
        "totalViews": len(views),
        "uniqueVisitors": unique_v,
        "projectClicks": sum(1 for e in events if e.event_type == "project_click"),
        "githubClicks": sum(1 for e in events if e.event_type == "github_click"),
        "demoClicks": sum(1 for e in events if e.event_type == "demo_click"),
        "contactClicks": sum(1 for e in events if e.event_type == "contact_click"),
        "dailyTrend": [{"date": d, "events": c} for d, c in sorted(day_counts.items())],
        "topProjects": [
            {"projectId": pid, "title": proj_names.get(pid, pid), "clicks": cnt}
            for pid, cnt in proj_counts.most_common(5)
        ],
    }
