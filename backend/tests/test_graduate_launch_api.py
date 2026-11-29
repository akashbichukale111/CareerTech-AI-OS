import os
import uuid
from fastapi.testclient import TestClient

os.environ["LLM_PROVIDER"] = "none"
os.environ["GROQ_API_KEY"] = ""

from app.main import app


def _register(client: TestClient, email: str, name: str) -> dict:
    r = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "Password123!", "displayName": name, "consentAccepted": True},
    )
    assert r.status_code == 201, r.text
    return r.json()


def test_graduate_launch_end_to_end_and_isolation():
    tag = uuid.uuid4().hex[:8]
    user_a = _register(client := TestClient(app), f"grad-a-{tag}@example.com", "Riya Graduate")
    user_b = _register(client, f"grad-b-{tag}@example.com", "Other Graduate")
    hdr_a = {"Authorization": f"Bearer {user_a['accessToken']}"}
    hdr_b = {"Authorization": f"Bearer {user_b['accessToken']}"}

    with client:
        # 1. Catalog
        cat = client.get("/api/v1/programs/graduate-launch/catalog")
        assert cat.status_code == 200
        assert len(cat.json()["roles"]) >= 5
        assert len(cat.json()["practiceQuestions"]) >= 5

        # 2. Graduate Onboarding (syncs with shared CareerProfile)
        prof = client.put(
            "/api/v1/programs/graduate-launch/profile",
            headers=hdr_a,
            json={
                "qualificationLevel": "Postgraduate",
                "degree": "MCA",
                "specialization": "AI & Cloud",
                "institution": "Pune University",
                "graduationYear": 2026,
                "academicStatus": "Final-year student",
                "targetRole": "Python Developer",
                "preferredLocations": ["Pune", "Bengaluru"],
                "technicalSkills": ["Python", "SQL"],
                "softSkills": ["Communication"],
                "academicProjects": [{"title": "Smart API"}],
            },
        )
        assert prof.status_code == 200
        assert prof.json()["targetRole"] == "Python Developer"

        # 3. Employability Assessment
        assess = client.post(
            "/api/v1/programs/graduate-launch/assess",
            headers=hdr_a,
            json={"targetRole": "Python Developer", "selfRatings": {"technical": 4, "communication": 4}},
        )
        assert assess.status_code == 201
        assert 0 <= assess.json()["overallScore"] <= 100
        assert "guidance indicators" in assess.json()["disclaimer"]

        # 4. Skill Gap Intelligence
        gap = client.get("/api/v1/programs/graduate-launch/skill-gap?target_role=Python%20Developer", headers=hdr_a)
        assert gap.status_code == 200
        assert any(s["skill"] == "Python" and s["evidenceType"] == "self_declared" for s in gap.json()["skills"])
        assert any(s["gap"] is True for s in gap.json()["skills"])

        # 5. Roadmap Create & Milestone Toggle (+ isolation check)
        rm = client.post("/api/v1/programs/graduate-launch/roadmap", headers=hdr_a, json={"targetRole": "Python Developer", "trackLevel": "beginner"})
        assert rm.status_code == 201
        rm_id = rm.json()["id"]
        tog = client.patch(f"/api/v1/programs/graduate-launch/roadmap/{rm_id}/milestone", headers=hdr_a, json={"milestoneId": "m1", "completed": True})
        assert tog.status_code == 200
        assert any(m["id"] == "m1" and m["completed"] is True for m in tog.json()["milestones"])
        assert client.patch(f"/api/v1/programs/graduate-launch/roadmap/{rm_id}/milestone", headers=hdr_b, json={"milestoneId": "m1", "completed": False}).status_code == 404

        # 6. Practice Session
        pr = client.post("/api/v1/programs/graduate-launch/practice", headers=hdr_a, json={"category": "aptitude", "answers": {"apt-quant-1": "a"}})
        assert pr.status_code == 201
        assert pr.json()["correctCount"] >= 1

        # 7. AI Graduate Copilot
        cop = client.post("/api/v1/programs/graduate-launch/copilot", headers=hdr_a, json={"message": "Am I ready for a Python Developer role?"})
        assert cop.status_code == 200
        assert cop.json()["mode"] in ("live_llm", "deterministic_demo")

        # 8. Dashboard orchestration summary
        dash = client.get("/api/v1/programs/graduate-launch/dashboard", headers=hdr_a)
        assert dash.status_code == 200
        assert dash.json()["latestAssessment"] is not None
        assert "enginesSummary" in dash.json()
