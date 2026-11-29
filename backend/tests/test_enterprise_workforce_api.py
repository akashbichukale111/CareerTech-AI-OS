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


def test_enterprise_workforce_end_to_end_isolation_and_rbac():
    tag = uuid.uuid4().hex[:8]
    with TestClient(app) as client:
        admin_a = _register(client, f"ew-admin-a-{tag}@example.com", "Neha Enterprise Admin")
        admin_b = _register(client, f"ew-admin-b-{tag}@example.com", "Other Corp Admin")
        mgr_eng = _register(client, f"ew-mgr-{tag}@example.com", "Rajesh Eng Manager")
        emp_1 = _register(client, f"ew-emp1-{tag}@example.com", "Priya Engineer")
        emp_2 = _register(client, f"ew-emp2-{tag}@example.com", "Karan Finance")

        ha = {"Authorization": f"Bearer {admin_a['accessToken']}"}
        hb = {"Authorization": f"Bearer {admin_b['accessToken']}"}
        hm = {"Authorization": f"Bearer {mgr_eng['accessToken']}"}
        he1 = {"Authorization": f"Bearer {emp_1['accessToken']}"}

        # 1. Catalog
        cat = client.get("/api/v1/programs/enterprise-workforce/catalog")
        assert cat.status_code == 200
        assert len(cat.json()["roles"]) == 10
        assert len(cat.json()["skillCategories"]) == 9

        # 2. Register Org A & Org B
        org_a = client.post(
            "/api/v1/programs/enterprise-workforce/register",
            headers=ha,
            json={"name": f"NovaTech Systems {tag}", "industry": "Technology", "officialEmail": f"hr-{tag}@novatech.io"},
        )
        assert org_a.status_code == 201
        org_a_id = org_a.json()["organization"]["id"]

        org_b = client.post(
            "/api/v1/programs/enterprise-workforce/register",
            headers=hb,
            json={"name": f"Apex Manufacturing {tag}", "industry": "Manufacturing", "officialEmail": f"hr-{tag}@apex.io"},
        )
        assert org_b.status_code == 201

        # 3. Multi-tenant isolation: Org B admin cannot access Org A
        assert client.get(f"/api/v1/programs/enterprise-workforce/{org_a_id}/dashboard", headers=hb).status_code == 403
        assert client.get(f"/api/v1/programs/enterprise-workforce/{org_a_id}/employees", headers=hb).status_code == 403
        assert client.get(f"/api/v1/programs/enterprise-workforce/{org_a_id}/reports/export.csv", headers=hb).status_code == 403

        # 4. Departments, Job Roles, Staff Roles
        dept_eng = client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/departments",
            headers=ha,
            json={"name": "Cloud Engineering", "code": "ENG"},
        ).json()
        dept_fin = client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/departments",
            headers=ha,
            json={"name": "Finance", "code": "FIN"},
        ).json()

        role = client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/job-roles",
            headers=ha,
            json={"jobFamily": "Engineering", "title": "Platform Architect", "requiredSkills": ["Kubernetes", "Python", "System Design"]},
        )
        assert role.status_code == 201

        assert client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/staff/invite",
            headers=ha,
            json={"email": f"ew-mgr-{tag}@example.com", "role": "department_manager", "departmentId": dept_eng["id"]},
        ).status_code == 201

        # 5. Employee Onboarding + CSV import
        e1 = client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/employees",
            headers=ha,
            json={"fullName": "Priya Engineer", "email": f"ew-emp1-{tag}@example.com", "employeeCode": "EMP001", "departmentId": dept_eng["id"]},
        ).json()
        client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/employees",
            headers=ha,
            json={"fullName": "Karan Finance", "email": f"ew-emp2-{tag}@example.com", "employeeCode": "EMP002", "departmentId": dept_fin["id"]},
        )

        csv_imp = client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/employees/import-csv",
            headers=ha,
            json={
                "departmentId": dept_eng["id"],
                "csvText": f"full_name,email,employee_code\n=FormulaAttack,formula-{tag}@novatech.io,EMP003\nInvalid,bad-email,EMP004\n",
            },
        )
        assert csv_imp.status_code == 200
        assert csv_imp.json()["imported"] == 1
        assert csv_imp.json()["skipped"] == 1

        # 6. Skill evidence rules: employee cannot self-assign manager_validated
        assert client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/skills",
            headers=he1,
            json={"employeeId": e1["id"], "skillName": "Python", "proficiency": 4, "evidenceType": "manager_validated"},
        ).status_code == 403
        assert client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/skills",
            headers=he1,
            json={"employeeId": e1["id"], "skillName": "Python", "proficiency": 4, "evidenceType": "employee_declared"},
        ).status_code == 200
        assert client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/skills",
            headers=hm,
            json={"employeeId": e1["id"], "skillName": "Kubernetes", "proficiency": 4, "evidenceType": "manager_validated"},
        ).status_code == 200

        # 7. Individual Development Plan + Internal Mobility
        idp = client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/development-plans",
            headers=he1,
            json={"employeeId": e1["id"], "title": "Architect Readiness Plan", "skillsToImprove": ["System Design"]},
        )
        assert idp.status_code == 201

        opp = client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/opportunities",
            headers=ha,
            json={"title": "Staff Platform Engineer", "requiredSkills": ["Python", "Kubernetes", "System Design"]},
        ).json()

        # Employee cannot auto-approve themselves
        assert client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/opportunities/{opp['id']}/apply",
            headers=he1,
            json={"status": "approved"},
        ).status_code == 403

        app_res = client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/opportunities/{opp['id']}/apply",
            headers=he1,
            json={"status": "applied"},
        )
        assert app_res.status_code == 200
        assert app_res.json()["matchScore"] == 67
        assert "System Design" in app_res.json()["missingSkills"]

        # 8. Reskilling + Private Outplacement (Manager cannot see outplacement programs)
        assert client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/reskilling",
            headers=ha,
            json={"title": "AI Cloud Transformation", "targetCapabilities": ["GenAI", "Kubernetes"], "departmentId": dept_eng["id"]},
        ).status_code == 201

        assert client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/outplacement",
            headers=hm,
            json={"title": "Unauthorized Outplacement"},
        ).status_code == 403

        assert client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/outplacement",
            headers=ha,
            json={"title": "Executive Transition Support", "employeeEmails": [f"ew-emp2-{tag}@example.com"]},
        ).status_code == 201

        mgr_dash = client.get(f"/api/v1/programs/enterprise-workforce/{org_a_id}/dashboard", headers=hm).json()
        assert mgr_dash["outplacementPrograms"] == []
        assert all(e["departmentId"] == dept_eng["id"] for e in mgr_dash["employees"])

        # 9. CSV Export sanitization + Copilot
        csv_out = client.get(f"/api/v1/programs/enterprise-workforce/{org_a_id}/reports/export.csv", headers=ha)
        assert csv_out.status_code == 200
        assert "'=FormulaAttack" in csv_out.text

        cop = client.post(
            f"/api/v1/programs/enterprise-workforce/{org_a_id}/copilot",
            headers=ha,
            json={"message": "Summarize workforce skill coverage and reskilling."},
        )
        assert cop.status_code == 200
        assert cop.json()["mode"] in {"live_llm", "deterministic_demo"}
        assert cop.json()["reply"]
