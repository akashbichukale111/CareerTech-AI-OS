import os
import tempfile
import pytest
from fastapi.testclient import TestClient

# Use an isolated temporary SQLite database for tests
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["ALLOW_DEMO_USER"] = "true"
os.environ["RATE_LIMIT_REQUESTS_PER_MINUTE"] = "0"
os.environ["SMTP_HOST"] = ""
os.environ["LLM_PROVIDER"] = "none"
os.environ["GROQ_API_KEY"] = ""

from app.core.security import assert_agent_tool_allowed  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _register_and_headers(client: TestClient, email: str, name: str = "Test User") -> dict[str, str]:
    resp = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "StrongPassword@123", "displayName": name, "consentAccepted": True},
    )
    assert resp.status_code == 201, resp.text
    token = resp.json()["accessToken"]
    return {"Authorization": f"Bearer {token}"}


def test_health_and_openapi(client: TestClient):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
    assert r.json()["llm_mode"] == "deterministic_fallback"

    oa = client.get("/openapi.json")
    assert oa.status_code == 200
    assert "/api/v1/clarity/profile" in oa.json()["paths"]


def test_auth_lifecycle_and_user_isolation(client: TestClient):
    # Consent required
    bad = client.post(
        "/api/v1/auth/register",
        json={"email": "noconsent@example.com", "password": "Password123!", "displayName": "No Consent", "consentAccepted": False},
    )
    assert bad.status_code == 422

    h1 = _register_and_headers(client, "alice@example.com", "Alice")
    h2 = _register_and_headers(client, "bob@example.com", "Bob")

    # Duplicate email
    dup = client.post(
        "/api/v1/auth/register",
        json={"email": "alice@example.com", "password": "Password123!", "displayName": "Alice 2", "consentAccepted": True},
    )
    assert dup.status_code == 409

    # Login
    login_ok = client.post("/api/v1/auth/login", json={"email": "alice@example.com", "password": "StrongPassword@123"})
    assert login_ok.status_code == 200
    login_bad = client.post("/api/v1/auth/login", json={"email": "alice@example.com", "password": "wrong"})
    assert login_bad.status_code == 401

    # Alice creates an assessment; Bob cannot read it
    a_create = client.post("/api/v1/clarity/assessments", json={"type": "interest"}, headers=h1)
    assert a_create.status_code == 200
    aid = a_create.json()["id"]

    bob_read = client.get(f"/api/v1/clarity/assessments/{aid}", headers=h2)
    assert bob_read.status_code == 404


def test_profile_and_full_assessment_to_roadmap_flow(client: TestClient):
    headers = _register_and_headers(client, "flow@example.com", "Flow Candidate")

    # Update profile
    put_p = client.put(
        "/api/v1/clarity/profile",
        headers=headers,
        json={
            "headline": "Aspiring AI Engineer",
            "educationLevel": "MCA",
            "location": "Pune, India",
            "currentRoleTitle": "Junior Python Developer",
            "skills": [
                {"id": "python", "level": 3, "source": "self_reported"},
                {"id": "sql", "level": 3, "source": "self_reported"},
                {"id": "api-design", "level": 2, "source": "self_reported"},
            ],
            "interests": ["investigative", "realistic"],
        },
    )
    assert put_p.status_code == 200
    assert put_p.json()["displayName"] == "Flow Candidate"
    assert len(put_p.json()["skills"]) == 3

    # Start & validate incomplete submit -> 422 with fieldErrors
    s_resp = client.post("/api/v1/clarity/assessments", json={"type": "aptitude"}, headers=headers)
    assert s_resp.status_code == 200
    aid = s_resp.json()["id"]

    fail_submit = client.post(f"/api/v1/clarity/assessments/{aid}/submit", headers=headers)
    assert fail_submit.status_code == 422
    assert "fieldErrors" in fail_submit.json()

    # Save responses & submit
    save_r = client.post(
        f"/api/v1/clarity/assessments/{aid}/responses",
        headers=headers,
        json={
            "responses": [
                {"questionId": "apt_q1", "value": "trace"},
                {"questionId": "apt_q2", "value": "imbalance"},
                {"questionId": "apt_q3", "value": 5},
            ]
        },
    )
    assert save_r.status_code == 200
    assert save_r.json()["answered"] == 3

    ok_submit = client.post(f"/api/v1/clarity/assessments/{aid}/submit", headers=headers)
    assert ok_submit.status_code == 200
    data = ok_submit.json()
    assert data["status"] == "completed"
    assert len(data["results"]["dimensions"]) >= 3

    # Assessment history
    hist = client.get("/api/v1/clarity/assessments", headers=headers)
    assert hist.status_code == 200
    assert len(hist.json()["assessments"]) == 1

    # Career matches
    matches = client.get("/api/v1/clarity/career-matches", headers=headers)
    assert matches.status_code == 200
    assert len(matches.json()["matches"]) >= 5
    top_career_id = matches.json()["matches"][0]["careerId"]

    # Catalog & shortlist
    cat = client.get("/api/v1/clarity/careers?q=engineer", headers=headers)
    assert cat.status_code == 200
    assert len(cat.json()["careers"]) >= 2

    sl_add = client.put(f"/api/v1/clarity/shortlist/{top_career_id}", headers=headers)
    assert sl_add.status_code == 200
    assert top_career_id in sl_add.json()["careerIds"]

    sl_del = client.delete(f"/api/v1/clarity/shortlist/{top_career_id}", headers=headers)
    assert sl_del.status_code == 200
    assert top_career_id not in sl_del.json()["careerIds"]

    # Skill gaps
    gaps = client.get(f"/api/v1/clarity/skill-gaps?careerId={top_career_id}", headers=headers)
    assert gaps.status_code == 200
    assert gaps.json()["careerId"] == top_career_id
    assert len(gaps.json()["items"]) >= 3

    # Learning recommendations
    recs = client.get("/api/v1/clarity/learning-recommendations", headers=headers)
    assert recs.status_code == 200
    assert len(recs.json()["recommendations"]) >= 5

    # Transition analysis
    trans = client.get(f"/api/v1/clarity/transition?targetCareerId={top_career_id}", headers=headers)
    assert trans.status_code == 200
    assert len(trans.json()["stages"]) == 3

    # Roadmap create + milestone task update
    rm = client.post("/api/v1/clarity/roadmaps", json={"careerId": top_career_id}, headers=headers)
    assert rm.status_code == 200
    rm_data = rm.json()
    assert len(rm_data["milestones"]) == 3
    first_ms = rm_data["milestones"][0]
    first_task = first_ms["tasks"][0]

    patch_ms = client.patch(
        f"/api/v1/clarity/roadmaps/{rm_data['id']}/milestones/{first_ms['id']}",
        headers=headers,
        json={"status": "completed", "tasks": [{"id": first_task["id"], "done": True}]},
    )
    assert patch_ms.status_code == 200
    assert patch_ms.json()["status"] == "completed"
    assert patch_ms.json()["tasks"][0]["done"] is True


def test_langgraph_agents_rag_and_security(client: TestClient):
    headers = _register_and_headers(client, "agents@example.com", "Agent Tester")

    # Tool permission boundary
    with pytest.raises(PermissionError):
        assert_agent_tool_allowed("career_discovery", "generate_roadmap")

    # RAG ingest & search
    ing = client.post(
        "/api/v1/knowledge/documents",
        headers=headers,
        json={
            "slug": "kb-test-mlops",
            "title": "MLOps Evaluation Standards",
            "sourceName": "CareerTech Internal Docs",
            "version": "1.1",
            "content": "MLOps engineers monitor model drift, latency budgets, and reproducible feature pipelines.",
        },
    )
    assert ing.status_code == 201
    assert ing.json()["chunks"] >= 1

    search = client.get("/api/v1/knowledge/search?q=MLOps%20model%20drift", headers=headers)
    assert search.status_code == 200
    assert len(search.json()["results"]) >= 1
    assert search.json()["results"][0]["documentTitle"] == "MLOps Evaluation Standards"

    # Run AI Copilot (5-agent LangGraph workflow)
    run = client.post(
        "/api/v1/agents/runs",
        headers=headers,
        json={"agent": "career_copilot", "input": {"message": "How do I become an AI Engineer?"}},
    )
    assert run.status_code == 200
    run_data = run.json()
    assert run_data["status"] == "completed"
    assert len(run_data["steps"]) == 6
    assert "Deterministic Fallback" in run_data["output"]["text"]

    # Run transition_planner -> enters awaiting_review -> approve via human review
    trun = client.post(
        "/api/v1/agents/runs",
        headers=headers,
        json={
            "agent": "transition_planner",
            "input": {"message": "Plan my transition to AI Engineer", "context": {"targetCareerId": "ai-engineer"}},
        },
    )
    assert trun.status_code == 200
    tdata = trun.json()
    assert tdata["status"] == "awaiting_review"
    assert tdata["review"]["state"] == "pending"

    rev = client.post(
        f"/api/v1/agents/runs/{tdata['id']}/review",
        headers=headers,
        json={"decision": "approved", "note": "Looks solid"},
    )
    assert rev.status_code == 200
    assert rev.json()["status"] == "completed"
    assert rev.json()["review"]["state"] == "approved"

    # User data deletion
    del_me = client.delete("/api/v1/auth/me", headers=headers)
    assert del_me.status_code == 204


def test_email_otp_signup_signin_sessions_and_export(client: TestClient):
    email = "akash.patil@example.com"

    # 1. Sign-up OTP request
    req = client.post(
        "/api/v1/auth/otp/request",
        json={"email": email, "purpose": "signup", "fullName": "Akash Patil", "consentAccepted": True},
    )
    assert req.status_code == 200, req.text
    req_data = req.json()
    assert req_data["deliveryMode"] == "development_preview"
    otp_code = req_data["devOtpPreview"]
    assert len(otp_code) == 6

    # 2. Resend cooldown enforced
    cooldown = client.post(
        "/api/v1/auth/otp/request",
        json={"email": email, "purpose": "signup", "fullName": "Akash Patil", "consentAccepted": True},
    )
    assert cooldown.status_code == 429

    # 3. Wrong OTP increments attempts
    bad_verify = client.post(
        "/api/v1/auth/otp/verify",
        json={"email": email, "code": "000000" if otp_code != "000000" else "999999", "purpose": "signup"},
    )
    assert bad_verify.status_code == 401

    # 4. Correct OTP creates verified user, profile & HttpOnly cookie session
    ok_verify = client.post(
        "/api/v1/auth/otp/verify",
        json={"email": email, "code": otp_code, "purpose": "signup"},
    )
    assert ok_verify.status_code == 200, ok_verify.text
    auth_data = ok_verify.json()
    assert auth_data["displayName"] == "Akash Patil"
    assert auth_data["onboardingCompleted"] is False
    assert "careertech_session" in client.cookies

    # 5. Update full profile via HttpOnly cookie (no Bearer header needed)
    upd = client.put(
        "/api/v1/clarity/profile",
        json={
            "displayName": "Akash Patil",
            "mobileNumber": "+91 9876543210",
            "educationLevel": "MCA",
            "institution": "Pune University",
            "graduationYear": 2026,
            "currentStatus": "Graduate / Postgraduate",
            "targetRole": "AI / LLM Engineer",
            "location": "Pune, India",
            "onboardingCompleted": True,
        },
    )
    assert upd.status_code == 200, upd.text
    prof = upd.json()
    assert prof["displayName"] == "Akash Patil"
    assert prof["verifiedEmail"] == email
    assert prof["institution"] == "Pune University"
    assert prof["onboardingCompleted"] is True

    # 6. Active sessions & export
    sess_list = client.get("/api/v1/auth/sessions")
    assert sess_list.status_code == 200
    assert len(sess_list.json()["sessions"]) >= 1
    assert sess_list.json()["sessions"][0]["isCurrent"] is True

    exp = client.get("/api/v1/auth/export")
    assert exp.status_code == 200
    assert exp.json()["profile"]["displayName"] == "Akash Patil"

    # 7. Sign out revokes session
    lo = client.post("/api/v1/auth/logout")
    assert lo.status_code == 204
    client.cookies.clear()

    # 8. Returning user sign-in via OTP restores Akash Patil
    si_req = client.post("/api/v1/auth/otp/request", json={"email": email, "purpose": "signin"})
    assert si_req.status_code == 200
    si_otp = si_req.json()["devOtpPreview"]
    si_ver = client.post("/api/v1/auth/otp/verify", json={"email": email, "code": si_otp, "purpose": "signin"})
    assert si_ver.status_code == 200
    assert si_ver.json()["displayName"] == "Akash Patil"
    assert si_ver.json()["onboardingCompleted"] is True
    client.cookies.clear()

    # 9. Google Auth providers & Dev Google Sign-In
    prov = client.get("/api/v1/auth/providers")
    assert prov.status_code == 200
    assert prov.json()["emailOtp"] is True

    g_login = client.post(
        "/api/v1/auth/google/dev-login",
        json={"email": "priya.k@gmail.com", "fullName": "Priya Kulkarni"},
    )
    assert g_login.status_code == 200
    assert g_login.json()["displayName"] == "Priya Kulkarni"
    assert "careertech_session" in client.cookies
    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["displayName"] == "Priya Kulkarni"
    client.cookies.clear()
