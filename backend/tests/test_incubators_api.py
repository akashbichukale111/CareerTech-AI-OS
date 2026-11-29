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


def test_incubators_end_to_end_isolation_and_rbac():
    tag = uuid.uuid4().hex[:8]
    with TestClient(app) as client:
        admin_a = _register(client, f"inc-admin-a-{tag}@example.com", "Meera Incubator Director")
        admin_b = _register(client, f"inc-admin-b-{tag}@example.com", "Other Incubator Director")
        founder_1 = _register(client, f"inc-f1-{tag}@example.com", "Rohan Founder")
        founder_2 = _register(client, f"inc-f2-{tag}@example.com", "Sana Founder")
        mentor_u = _register(client, f"inc-mentor-{tag}@example.com", "Vikram Mentor")

        ha = {"Authorization": f"Bearer {admin_a['accessToken']}"}
        hb = {"Authorization": f"Bearer {admin_b['accessToken']}"}
        hf1 = {"Authorization": f"Bearer {founder_1['accessToken']}"}
        hf2 = {"Authorization": f"Bearer {founder_2['accessToken']}"}

        # 1. Catalog
        cat = client.get("/api/v1/programs/incubators/catalog")
        assert cat.status_code == 200
        assert len(cat.json()["pitchDeckSections"]) == 13
        assert len(cat.json()["roles"]) == 10

        # 2. Register Incubator A & B
        inc_a = client.post(
            "/api/v1/programs/incubators/register",
            headers=ha,
            json={"name": f"IIT Tech Incubator {tag}", "orgType": "University Incubation Center", "officialEmail": f"inc-{tag}@iit.edu"},
        )
        assert inc_a.status_code == 201
        inc_a_id = inc_a.json()["incubator"]["id"]

        inc_b = client.post(
            "/api/v1/programs/incubators/register",
            headers=hb,
            json={"name": f"Global Venture Hub {tag}", "orgType": "Startup Accelerator", "officialEmail": f"hub-{tag}@gvh.io"},
        )
        assert inc_b.status_code == 201

        # 3. Tenant isolation: Incubator B cannot access Incubator A
        assert client.get(f"/api/v1/programs/incubators/{inc_a_id}/dashboard", headers=hb).status_code == 403
        assert client.get(f"/api/v1/programs/incubators/{inc_a_id}/reports/export.csv", headers=hb).status_code == 403

        # 4. Program, Cohort, Mentor
        prog = client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/programs",
            headers=ha,
            json={"name": "DeepTech Cohort 2027", "durationWeeks": 16},
        ).json()
        cohort = client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/cohorts",
            headers=ha,
            json={"programId": prog["id"], "name": "Spring 2027"},
        ).json()
        mentor = client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/mentors",
            headers=ha,
            json={"name": "Vikram Mentor", "email": f"inc-mentor-{tag}@example.com", "expertiseCategories": ["AI / ML", "Fundraising"]},
        ).json()

        # 5. Startup Applications + Human Selection Committee Review
        app1 = client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/applications",
            headers=hf1,
            json={"programId": prog["id"], "startupName": f"=FinPulse {tag}", "founderName": "Rohan Founder", "founderEmail": f"inc-f1-{tag}@example.com"},
        ).json()
        app2 = client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/applications",
            headers=hf2,
            json={"programId": prog["id"], "startupName": f"AgroSense {tag}", "founderName": "Sana Founder", "founderEmail": f"inc-f2-{tag}@example.com"},
        ).json()

        # Founder cannot self-accept
        assert client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/applications/{app1['id']}/review",
            headers=hf1,
            json={"status": "accepted"},
        ).status_code == 403

        rev1 = client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/applications/{app1['id']}/review",
            headers=ha,
            json={"status": "accepted", "cohortId": cohort["id"], "reviewNotes": "Strong problem clarity."},
        ).json()
        rev2 = client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/applications/{app2['id']}/review",
            headers=ha,
            json={"status": "accepted", "cohortId": cohort["id"]},
        ).json()
        s1_id = rev1["startupId"]
        s2_id = rev2["startupId"]

        # 6. Founder confidentiality: Founder 1 cannot modify or access Founder 2's startup
        assert client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/experiments",
            headers=hf1,
            json={"startupId": s2_id, "hypothesis": "Cross-startup access"},
        ).status_code == 403

        # Founder cannot self-verify capability
        assert client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/capabilities",
            headers=hf1,
            json={"startupId": s1_id, "domain": "Technical", "capabilityName": "AI / ML", "proficiency": 4, "verified": True},
        ).status_code == 403
        assert client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/capabilities",
            headers=hf1,
            json={"startupId": s1_id, "domain": "Technical", "capabilityName": "AI / ML", "proficiency": 4, "verified": False},
        ).status_code == 201

        # 7. Validation, MVP Milestones, Mentorship, Funding Readiness
        assert client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/experiments",
            headers=hf1,
            json={"startupId": s1_id, "hypothesis": "MSMEs need automated GST reconciliation", "validationMethod": "Customer Interviews"},
        ).status_code == 201
        assert client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/milestones",
            headers=hf1,
            json={"startupId": s1_id, "title": "Build Invoice Parser MVP", "phase": "MVP"},
        ).status_code == 201
        assert client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/mentorship/request",
            headers=hf1,
            json={"startupId": s1_id, "mentorId": mentor["id"], "topic": "Go-to-Market Strategy"},
        ).status_code == 201
        assert client.patch(
            f"/api/v1/programs/incubators/{inc_a_id}/startups/{s1_id}/funding",
            headers=hf1,
            json={"mvpStatus": "building", "mvpCompletionPct": 60, "fundingReadinessPct": 45},
        ).status_code == 200

        # 8. CSV Export sanitization + Copilot
        csv_out = client.get(f"/api/v1/programs/incubators/{inc_a_id}/reports/export.csv", headers=ha)
        assert csv_out.status_code == 200
        assert f"'=FinPulse {tag}" in csv_out.text

        cop = client.post(
            f"/api/v1/programs/incubators/{inc_a_id}/copilot",
            headers=ha,
            json={"message": "Summarize active cohort progress."},
        )
        assert cop.status_code == 200
        assert cop.json()["mode"] in {"live_llm", "deterministic_demo"}
        assert cop.json()["reply"]
