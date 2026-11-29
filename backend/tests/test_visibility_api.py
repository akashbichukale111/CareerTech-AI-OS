import os
import tempfile
import pytest
from fastapi.testclient import TestClient

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["RATE_LIMIT_REQUESTS_PER_MINUTE"] = "0"
os.environ["LLM_PROVIDER"] = "none"
os.environ["GROQ_API_KEY"] = ""

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _auth_headers(client: TestClient, email: str, name: str) -> dict[str, str]:
    resp = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "StrongPassword@123", "displayName": name, "consentAccepted": True},
    )
    assert resp.status_code == 201, resp.text
    return {"Authorization": f"Bearer {resp.json()['accessToken']}"}


def test_visibility_end_to_end_and_isolation(client: TestClient):
    h1 = _auth_headers(client, "vis1@example.com", "Riya Visibility")
    h2 = _auth_headers(client, "vis2@example.com", "Other Dev")

    # 1. Create portfolio & username uniqueness
    p1 = client.post(
        "/api/v1/visibility/portfolio",
        headers=h1,
        json={"username": "riya-ai", "professionalIdentity": "AI / ML Engineer", "themeId": "ai-engineer"},
    )
    assert p1.status_code == 200, p1.text
    assert p1.json()["status"] == "draft"

    dup = client.post("/api/v1/visibility/portfolio", headers=h2, json={"username": "riya-ai"})
    assert dup.status_code == 409

    # Draft portfolio is NOT publicly accessible
    assert client.get("/api/v1/visibility/public/riya-ai").status_code == 404

    # 2. Add project, skill, experience, education, achievement, social link
    pr = client.post(
        "/api/v1/visibility/projects",
        headers=h1,
        json={
            "title": "CareerTech RAG Copilot",
            "category": "Generative AI",
            "shortDescription": "Grounded career guidance using FastAPI and LangGraph.",
            "technologies": ["Python", "FastAPI", "LangGraph"],
            "githubUrl": "https://github.com/riya/rag-copilot",
            "featured": True,
        },
    )
    assert pr.status_code == 200
    proj_id = pr.json()["projects"][0]["id"]

    assert client.post("/api/v1/visibility/skills", headers=h1, json={"name": "LangGraph", "category": "AI", "level": 4}).status_code == 200
    assert client.post("/api/v1/visibility/experience", headers=h1, json={"kind": "internship", "role": "AI Intern", "organization": "TechLab", "duration": "2026"}).status_code == 200
    assert client.post("/api/v1/visibility/education", headers=h1, json={"degree": "MCA", "institution": "SPPU", "year": "2026"}).status_code == 200
    assert client.post("/api/v1/visibility/achievements", headers=h1, json={"kind": "hackathon", "title": "AI Hackathon Finalist"}).status_code == 200
    assert client.post("/api/v1/visibility/social-links", headers=h1, json={"platform": "github", "url": "https://github.com/riya", "visible": True}).status_code == 200

    # 3. GitHub import (graceful API or fallback)
    gh = client.post(
        "/api/v1/visibility/github",
        headers=h1,
        json={"repoUrl": "https://github.com/tiangolo/fastapi", "importAsProject": True},
    )
    assert gh.status_code == 200, gh.text
    assert gh.json()["repoName"] == "fastapi"

    # 4. AI Branding & Project Presentation Story + Approval
    br = client.post("/api/v1/visibility/branding", headers=h1, json={"targetRole": "AI Engineer", "tone": "professional"})
    assert br.status_code == 200
    app_br = client.post(f"/api/v1/visibility/branding/{br.json()['id']}/approve", headers=h1)
    assert app_br.status_code == 200 and app_br.json()["approved"] is True

    story = client.post(
        "/api/v1/visibility/project-intelligence",
        headers=h1,
        json={"title": "CareerTech RAG Copilot", "projectType": "RAG Applications", "notes": "Uses pgvector + FastAPI to retrieve career documents."},
    )
    assert story.status_code == 200

    # 5. Publish -> Public route accessible & email hidden unless showEmail=True
    pub = client.post("/api/v1/visibility/portfolio/publish", headers=h1)
    assert pub.status_code == 200 and pub.json()["status"] == "published"

    pub_view = client.get("/api/v1/visibility/public/riya-ai")
    assert pub_view.status_code == 200
    assert pub_view.json()["email"] is None  # showEmail defaults to False
    assert len(pub_view.json()["projects"]) >= 2

    # 6. Analytics Event Tracking & SEO Analysis
    ev1 = client.post("/api/v1/visibility/public/riya-ai/events", json={"eventType": "view"})
    ev2 = client.post("/api/v1/visibility/public/riya-ai/events", json={"eventType": "project_click", "targetId": proj_id})
    assert ev1.status_code == 200 and ev2.status_code == 200

    ana = client.get("/api/v1/visibility/analytics", headers=h1).json()
    assert ana["totalViews"] == 1 and ana["projectClicks"] == 1

    seo = client.post("/api/v1/visibility/seo", headers=h1)
    assert seo.status_code == 200 and seo.json()["score"] >= 80.0

    # 7. Unpublish -> 404 on public route again
    unpub = client.post("/api/v1/visibility/portfolio/unpublish", headers=h1)
    assert unpub.status_code == 200 and unpub.json()["status"] == "draft"
    assert client.get("/api/v1/visibility/public/riya-ai").status_code == 404

    # 8. Delete project & portfolio
    assert client.delete(f"/api/v1/visibility/projects/{proj_id}", headers=h1).status_code == 200
    assert client.delete("/api/v1/visibility/portfolio", headers=h1).status_code == 204
