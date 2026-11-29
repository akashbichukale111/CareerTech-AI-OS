import io
import os
import tempfile
from docx import Document as DocxDocument
import pytest
from fastapi.testclient import TestClient

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["RATE_LIMIT_REQUESTS_PER_MINUTE"] = "0"
os.environ["LLM_PROVIDER"] = "none"
os.environ["GROQ_API_KEY"] = ""

from app.main import app  # noqa: E402
from app.modules.positioning.agents import _assert_pos_tool  # noqa: E402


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


def test_positioning_end_to_end_and_isolation(client: TestClient):
    h1 = _auth_headers(client, "pos1@example.com", "Aarav Positioning")
    h2 = _auth_headers(client, "pos2@example.com", "Other User")

    # 1. Resume CRUD, AI assist + review, PDF & DOCX export
    r_create = client.post(
        "/api/v1/positioning/resumes",
        headers=h1,
        json={"title": "AI Engineer Resume", "targetRole": "AI / LLM Engineer"},
    )
    assert r_create.status_code == 200, r_create.text
    rid = r_create.json()["id"]
    assert len(r_create.json()["versions"]) == 1

    # User 2 cannot read User 1's resume
    assert client.get(f"/api/v1/positioning/resumes/{rid}", headers=h2).status_code == 404

    assist = client.post(
        f"/api/v1/positioning/resumes/{rid}/assist",
        headers=h1,
        json={"section": "summary", "text": "Built Python APIs and RAG systems", "goal": "quantify"},
    )
    assert assist.status_code == 200
    assert assist.json()["versions"][0]["aiPendingReview"]["requiresUserReview"] is True

    rev = client.post(f"/api/v1/positioning/resumes/{rid}/assist/review", headers=h1, json={"decision": "approved"})
    assert rev.status_code == 200
    assert rev.json()["versions"][0]["aiPendingReview"] is None

    pdf_exp = client.get(f"/api/v1/positioning/resumes/{rid}/export?fmt=pdf", headers=h1)
    assert pdf_exp.status_code == 200
    assert pdf_exp.content.startswith(b"%PDF")

    docx_exp = client.get(f"/api/v1/positioning/resumes/{rid}/export?fmt=docx", headers=h1)
    assert docx_exp.status_code == 200
    assert docx_exp.content.startswith(b"PK")

    # 2. Resume Upload & Parsing (valid DOCX + invalid file rejection)
    bad_up = client.post(
        "/api/v1/positioning/resume-analysis",
        headers=h1,
        files={"file": ("malware.exe", b"MZ123", "application/octet-stream")},
    )
    assert bad_up.status_code == 415

    doc = DocxDocument()
    doc.add_paragraph("Aarav Positioning | aarav@example.com | 9876543210")
    doc.add_paragraph("Skills: Python, SQL, FastAPI, LangGraph, Docker")
    doc_buf = io.BytesIO()
    doc.save(doc_buf)
    good_up = client.post(
        "/api/v1/positioning/resume-analysis",
        headers=h1,
        files={"file": ("resume.docx", doc_buf.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
    )
    assert good_up.status_code == 200, good_up.text
    assert "python" in good_up.json()["structuredData"]["skills"]
    imp = client.post(
        "/api/v1/positioning/resume-analysis/import",
        headers=h1,
        json={"uploadId": good_up.json()["uploadId"], "importToProfile": True},
    )
    assert imp.status_code == 200

    # 3. Job Description & Match & ATS Analysis
    jd = client.post(
        "/api/v1/positioning/jobs",
        headers=h1,
        json={
            "title": "AI / LLM Engineer",
            "company": "TechNova",
            "rawText": "Looking for an engineer with Python, SQL, FastAPI, RAG, LangGraph, and Docker experience (2+ years).",
        },
    ).json()
    jm = client.post("/api/v1/positioning/job-matches", headers=h1, json={"jobDescriptionId": jd["id"], "resumeId": rid})
    assert jm.status_code == 200
    assert jm.json()["matchScore"] > 0

    ats = client.post("/api/v1/positioning/ats-analysis", headers=h1, json={"resumeId": rid, "jobDescriptionId": jd["id"]})
    assert ats.status_code == 200
    assert ats.json()["overallScore"] > 0

    ats_up = client.post(
        "/api/v1/positioning/ats-analysis/upload",
        headers=h1,
        files={"file": ("direct_ats.docx", doc_buf.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
        data={"target_role": "AI Engineer", "job_description_text": "Need Python, SQL, FastAPI, LangGraph, Docker, and testing."},
    )
    assert ats_up.status_code == 200, ats_up.text
    assert ats_up.json()["overallScore"] > 0
    assert "python" in ats_up.json()["breakdown"]["matchedKeywords"]

    # 4. LinkedIn Optimizer
    li = client.post("/api/v1/positioning/linkedin-analysis", headers=h1, json={"targetRole": "AI / LLM Engineer"})
    assert li.status_code == 200
    li_id = li.json()["id"]
    li_upd = client.patch(f"/api/v1/positioning/linkedin-drafts/{li_id}", headers=h1, json={"approved": True})
    assert li_upd.status_code == 200 and li_upd.json()["approved"] is True

    # 5. AI Interview Coach
    iv = client.post(
        "/api/v1/positioning/interviews",
        headers=h1,
        json={"interviewType": "technical", "targetRole": "AI / LLM Engineer", "difficulty": "intermediate"},
    )
    assert iv.status_code == 200
    iv_data = iv.json()
    q1 = iv_data["questions"][0]["id"]
    ans = client.post(
        f"/api/v1/positioning/interviews/{iv_data['id']}/answers",
        headers=h1,
        json={"questionId": q1, "answerText": "I use Pydantic validation, JWT authentication, and strict user_id isolation in SQLAlchemy queries."},
    )
    assert ans.status_code == 200
    ev = client.post(f"/api/v1/positioning/interviews/{iv_data['id']}/evaluate", headers=h1)
    assert ev.status_code == 200 and ev.json()["status"] == "completed"

    # 6. Cover Letter + PDF Export
    cl = client.post(
        "/api/v1/positioning/cover-letters",
        headers=h1,
        json={"title": "TechNova Cover Letter", "company": "TechNova", "targetRole": "AI / LLM Engineer", "tone": "professional"},
    )
    assert cl.status_code == 200
    assert client.get(f"/api/v1/positioning/cover-letters/{cl.json()['id']}/export?fmt=pdf", headers=h1).status_code == 200

    # 7. Application Tracker
    app_c = client.post(
        "/api/v1/positioning/applications",
        headers=h1,
        json={"companyName": "TechNova", "jobRole": "AI / LLM Engineer", "stage": "applied", "resumeId": rid},
    )
    assert app_c.status_code == 200
    app_u = client.patch(f"/api/v1/positioning/applications/{app_c.json()['id']}", headers=h1, json={"stage": "interview"})
    assert app_u.status_code == 200 and app_u.json()["stage"] == "interview"

    # 8. Dashboard & Readiness
    dash = client.get("/api/v1/positioning/dashboard", headers=h1)
    assert dash.status_code == 200
    assert dash.json()["readiness"]["overall"] > 0

    # 9. 5-Agent LangGraph Positioning Workflow & Tool Permissions
    with pytest.raises(PermissionError):
        _assert_pos_tool("ats_evaluation", "read_interviews")

    ag = client.post(
        "/api/v1/positioning/agents/runs",
        headers=h1,
        json={"agent": "positioning_copilot", "message": "Review my readiness for AI Engineer"},
    )
    assert ag.status_code == 200
    assert len(ag.json()["steps"]) == 6
    ag_rev = client.post(f"/api/v1/positioning/agents/runs/{ag.json()['id']}/review", headers=h1, json={"decision": "approved"})
    assert ag_rev.status_code == 200 and ag_rev.json()["status"] == "completed"

    # 10. Persistent Career Memory across Module 01 & Module 02
    mem = client.post(
        "/api/v1/clarity/memories",
        headers=h1,
        json={"category": "preference", "key": "Work Mode", "value": "Remote Pune", "pinned": True},
    )
    assert mem.status_code == 200
    mems = client.get("/api/v1/clarity/memories", headers=h1).json()["memories"]
    assert any(m["key"] == "Work Mode" for m in mems)
    assert any(m["key"] == "Preferred Resume Template" for m in mems)

    # Both Copilots recall saved memory
    c1 = client.post("/api/v1/agents/runs", headers=h1, json={"agent": "career_copilot", "input": {"message": "What is my goal?"}})
    assert c1.status_code == 200 and "Remote Pune" in c1.json()["output"]["text"]
    c2 = client.post("/api/v1/positioning/agents/runs", headers=h1, json={"agent": "positioning_copilot", "message": "Draft advice"})
    assert c2.status_code == 200 and "Remote Pune" in c2.json()["output"]["text"]

    assert client.delete(f"/api/v1/clarity/memories/{mem.json()['id']}", headers=h1).status_code == 204
