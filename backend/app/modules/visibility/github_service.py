import re
import httpx
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.security import sanitize_user_prompt
from app.db.models import User
from app.modules.visibility.models import GitHubRepository, Portfolio, PortfolioProject
from app.modules.visibility.schemas import GitHubImportRequest

GH_URL_RE = re.compile(r"^https?://(?:www\.)?github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+?)(?:\.git|/.*)?$")


def import_github_repository(db: Session, user: User, payload: GitHubImportRequest) -> dict:
    m = GH_URL_RE.match(payload.repo_url.strip())
    if not m:
        raise AppError(422, "INVALID_GITHUB_URL", "Please enter a valid public GitHub repository URL (e.g. https://github.com/owner/repo).")

    owner, repo_name = m.group(1), m.group(2)
    desc_text = ""
    lang = None
    stars = 0
    topics: list[str] = []
    readme_excerpt = ""
    source_status = "github_api"

    try:
        r = httpx.get(
            f"https://api.github.com/repos/{owner}/{repo_name}",
            headers={"Accept": "application/vnd.github+json", "User-Agent": "CareerTech-AI-OS"},
            timeout=8.0,
        )
        if r.status_code == 200:
            data = r.json()
            desc_text, _ = sanitize_user_prompt(data.get("description") or f"{repo_name} repository by {owner}")
            lang = data.get("language")
            stars = int(data.get("stargazers_count") or 0)
            topics = list(data.get("topics") or [])[:8]

            rm = httpx.get(
                f"https://api.github.com/repos/{owner}/{repo_name}/readme",
                headers={"Accept": "application/vnd.github.raw+json", "User-Agent": "CareerTech-AI-OS"},
                timeout=6.0,
            )
            if rm.status_code == 200:
                cleaned_rm, _ = sanitize_user_prompt(rm.text[:1500])
                readme_excerpt = cleaned_rm
        else:
            source_status = "manual_fallback"
            desc_text = f"Public GitHub repository {owner}/{repo_name} (API unavailable or rate-limited; edit details manually)."
    except Exception:
        source_status = "manual_fallback"
        desc_text = f"Public GitHub repository {owner}/{repo_name} (offline fallback; edit details manually)."

    imported_pid = None
    if payload.import_as_project:
        portfolio = db.scalar(select(Portfolio).where(Portfolio.user_id == user.id))
        if portfolio:
            techs = [lang] if lang else []
            for t in topics[:5]:
                if t not in techs:
                    techs.append(t)
            pr = PortfolioProject(
                portfolio_id=portfolio.id,
                title=repo_name.replace("-", " ").replace("_", " ").title(),
                category="Software Engineering",
                short_description=desc_text[:400],
                technologies=techs,
                github_url=f"https://github.com/{owner}/{repo_name}",
                order_index=len(portfolio.projects),
            )
            db.add(pr)
            db.flush()
            imported_pid = pr.id

    rec = GitHubRepository(
        user_id=user.id,
        repo_url=f"https://github.com/{owner}/{repo_name}",
        owner=owner,
        repo_name=repo_name,
        description=desc_text,
        primary_language=lang,
        stars=stars,
        topics=topics,
        readme_excerpt=readme_excerpt,
        source_status=source_status,
        imported_project_id=imported_pid,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    return {
        "id": str(rec.id),
        "repoUrl": rec.repo_url,
        "owner": rec.owner,
        "repoName": rec.repo_name,
        "description": rec.description,
        "primaryLanguage": rec.primary_language,
        "stars": rec.stars,
        "topics": rec.topics,
        "readmeExcerpt": rec.readme_excerpt,
        "sourceStatus": rec.source_status,
        "importedProjectId": str(rec.imported_project_id) if rec.imported_project_id else None,
    }


def list_github_repos(db: Session, user: User) -> list[dict]:
    rows = db.scalars(select(GitHubRepository).where(GitHubRepository.user_id == user.id).order_by(desc(GitHubRepository.created_at))).all()
    return [
        {
            "id": str(r.id),
            "repoUrl": r.repo_url,
            "owner": r.owner,
            "repoName": r.repo_name,
            "description": r.description,
            "primaryLanguage": r.primary_language,
            "stars": r.stars,
            "topics": r.topics,
            "sourceStatus": r.source_status,
        }
        for r in rows
    ]
