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


def test_founder_growth_end_to_end_and_isolation():
    tag = uuid.uuid4().hex[:8]
    with TestClient(app) as client:
        u1 = _register(client, f"exec-a-{tag}@example.com", "Vikram Leader")
        u2 = _register(client, f"exec-b-{tag}@example.com", "Other Founder")
        h1 = {"Authorization": f"Bearer {u1['accessToken']}"}
        h2 = {"Authorization": f"Bearer {u2['accessToken']}"}

        # 1. Catalog
        cat = client.get("/api/v1/programs/founder-growth/catalog")
        assert cat.status_code == 200
        assert len(cat.json()["leadershipScenarios"]) >= 3
        assert len(cat.json()["pitchDeckSections"]) == 12
        assert len(cat.json()["incubators"]) >= 3

        # 2. Onboarding with selected goals
        prof = client.put(
            "/api/v1/programs/founder-growth/profile",
            headers=h1,
            json={
                "userCategory": "Founder",
                "currentRole": "Senior Software Engineer",
                "currentIndustry": "SaaS",
                "yearsExperience": 6,
                "targetRole": "Product Management",
                "skills": ["SQL / Analytics", "Roadmapping", "Python"],
                "selectedGoals": ["career_transition", "leadership", "founder_clarity", "venture_development"],
                "startupStage": "Validating",
            },
        )
        assert prof.status_code == 200
        assert "founder_clarity" in prof.json()["selectedGoals"]

        # 3. Career Transition Intelligence
        tr = client.post(
            "/api/v1/programs/founder-growth/transition/analyze",
            headers=h1,
            json={"targetRole": "Product Management"},
        )
        assert tr.status_code == 200
        assert "SQL / Analytics" in tr.json()["transferableSkills"]

        # 4. Leadership Simulation Lab
        lead = client.post(
            "/api/v1/programs/founder-growth/leadership/run",
            headers=h1,
            json={"scenarioKey": "team-conflict", "selectedOptionId": "align_criteria", "reasoning": "Focus on customer release"},
        )
        assert lead.status_code == 201
        assert "facilitation" in lead.json()["feedback"].lower()

        # 5. Growth Goals
        gg = client.post(
            "/api/v1/programs/founder-growth/goals",
            headers=h1,
            json={"horizon": "medium_term", "category": "leadership", "title": "Lead cross-functional AI squad"},
        )
        assert gg.status_code == 201

        # 6. Venture Lab: Create Idea -> Update BMC, MVP, Pitch -> Isolation check
        idea = client.post(
            "/api/v1/programs/founder-growth/ideas",
            headers=h1,
            json={
                "title": "CampusSkill AI",
                "problemStatement": "Graduates lack verifiable project proof.",
                "targetCustomer": "Final-year engineering students",
                "valueProposition": "AI-guided skill verification & portfolio builder",
                "assumptions": ["Colleges will pilot for placement prep"],
            },
        )
        assert idea.status_code == 201
        idea_id = idea.json()["id"]

        upd = client.patch(
            f"/api/v1/programs/founder-growth/ideas/{idea_id}",
            headers=h1,
            json={
                "stage": "validating",
                "personas": [{"name": "Placement Officer", "pain": "Low interview conversion"}],
                "businessModel": {"revenueStreams": "B2B College SaaS Pilot (Assumption)"},
                "mvpPlan": {"coreFeatures": ["Skill Assessment", "Portfolio Export"]},
                "pitchDeck": {"Problem": "Verified skill gap", "Solution": "Unified Career OS"},
            },
        )
        assert upd.status_code == 200
        assert upd.json()["stage"] == "validating"

        # User 2 cannot mutate User 1's private startup idea
        assert client.patch(
            f"/api/v1/programs/founder-growth/ideas/{idea_id}",
            headers=h2,
            json={"stage": "launched"},
        ).status_code == 404

        # 7. AI Growth Copilot
        cop = client.post(
            "/api/v1/programs/founder-growth/copilot",
            headers=h1,
            json={"message": "How should I validate my CampusSkill AI MVP?"},
        )
        assert cop.status_code == 200
        assert cop.json()["mode"] in ("live_llm", "deterministic_demo")

        # 8. Dashboard
        dash = client.get("/api/v1/programs/founder-growth/dashboard", headers=h1)
        assert dash.status_code == 200
        assert len(dash.json()["ideas"]) == 1
        assert len(dash.json()["goals"]) == 1
