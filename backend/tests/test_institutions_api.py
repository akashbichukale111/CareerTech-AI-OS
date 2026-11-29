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


def test_institutions_end_to_end_tenant_isolation_and_rbac():
    tag = uuid.uuid4().hex[:8]
    with TestClient(app) as client:
        admin_a = _register(client, f"admin-a-{tag}@example.com", "Dr. Asha Admin")
        admin_b = _register(client, f"admin-b-{tag}@example.com", "Dr. Vikram Other")
        faculty_cs = _register(client, f"faculty-cs-{tag}@example.com", "Prof. Meera CS")
        placement_off = _register(client, f"placement-{tag}@example.com", "Rohan Placement")
        student_1 = _register(client, f"stu1-{tag}@example.com", "Aarav Student")
        student_2 = _register(client, f"stu2-{tag}@example.com", "Diya Mech")

        ha = {"Authorization": f"Bearer {admin_a['accessToken']}"}
        hb = {"Authorization": f"Bearer {admin_b['accessToken']}"}
        hf = {"Authorization": f"Bearer {faculty_cs['accessToken']}"}
        hp = {"Authorization": f"Bearer {placement_off['accessToken']}"}
        hs1 = {"Authorization": f"Bearer {student_1['accessToken']}"}

        # 1. Catalog
        cat = client.get("/api/v1/programs/institutions/catalog")
        assert cat.status_code == 200
        cat_data = cat.json()
        assert len(cat_data["assessmentTypes"]) == 9
        assert len(cat_data["programCategories"]) == 10
        assert len(cat_data["setupSteps"]) == 9

        # 2. Register Institution A & Institution B
        reg_a = client.post(
            "/api/v1/programs/institutions/register",
            headers=ha,
            json={
                "name": f"ABC Engineering College {tag}",
                "institutionType": "Engineering College",
                "officialEmail": f"dean-{tag}@abccollege.edu",
                "website": "https://abccollege.edu",
                "contactPerson": "Dr. Asha",
                "address": "Pune, India",
                "campusCount": 2,
                "estimatedStudents": 1200,
            },
        )
        assert reg_a.status_code == 201, reg_a.text
        inst_a_id = reg_a.json()["institution"]["id"]

        reg_b = client.post(
            "/api/v1/programs/institutions/register",
            headers=hb,
            json={
                "name": f"XYZ Management Institute {tag}",
                "institutionType": "Management Institute",
                "officialEmail": f"info-{tag}@xyz.edu",
            },
        )
        assert reg_b.status_code == 201, reg_b.text
        inst_b_id = reg_b.json()["institution"]["id"]

        # 3. Multi-tenant isolation: Admin B cannot access Institution A
        assert client.get(f"/api/v1/programs/institutions/{inst_a_id}/dashboard", headers=hb).status_code == 403
        assert client.get(f"/api/v1/programs/institutions/{inst_a_id}/students", headers=hb).status_code == 403
        assert client.get(f"/api/v1/programs/institutions/{inst_a_id}/reports/export.csv", headers=hb).status_code == 403
        assert client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/copilot",
            headers=hb,
            json={"message": "Show metrics"},
        ).status_code == 403

        # 4. Setup Wizard: Campus, Departments, Programs, Batches
        dept_cs = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/departments",
            headers=ha,
            json={"name": "Computer Science", "code": "CS"},
        )
        assert dept_cs.status_code == 201
        dept_cs_id = dept_cs.json()["id"]

        dept_mech = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/departments",
            headers=ha,
            json={"name": "Mechanical Engineering", "code": "ME"},
        )
        assert dept_mech.status_code == 201
        dept_mech_id = dept_mech.json()["id"]

        prog = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/academic-programs",
            headers=ha,
            json={"name": "B.Tech CS", "departmentId": dept_cs_id, "degreeLevel": "UG", "durationYears": 4},
        )
        assert prog.status_code == 201
        prog_id = prog.json()["id"]

        batch = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/batches",
            headers=ha,
            json={"programId": prog_id, "academicYear": "2026-27", "batchName": "CS-2027", "graduationYear": 2027},
        )
        assert batch.status_code == 201
        batch_id = batch.json()["id"]

        setup_res = client.put(
            f"/api/v1/programs/institutions/{inst_a_id}/setup",
            headers=ha,
            json={"setupStep": 9, "setupCompleted": True},
        )
        assert setup_res.status_code == 200
        assert setup_res.json()["institution"]["setupCompleted"] is True

        # 5. Invite Faculty (scoped to CS) & Placement Officer
        assert client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/staff/invite",
            headers=ha,
            json={"email": f"faculty-cs-{tag}@example.com", "role": "faculty", "departmentId": dept_cs_id},
        ).status_code == 201
        assert client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/staff/invite",
            headers=ha,
            json={"email": f"placement-{tag}@example.com", "role": "placement_officer"},
        ).status_code == 201

        # 6. Enroll students (individual + CSV import with validation)
        s1_res = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/students",
            headers=ha,
            json={
                "fullName": "Aarav Student",
                "email": f"stu1-{tag}@example.com",
                "rollNumber": "CS001",
                "departmentId": dept_cs_id,
                "programId": prog_id,
                "batchId": batch_id,
                "skills": ["Python", "SQL"],
            },
        )
        assert s1_res.status_code == 201
        s1_id = s1_res.json()["id"]

        s2_res = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/students",
            headers=ha,
            json={
                "fullName": "Diya Mech",
                "email": f"stu2-{tag}@example.com",
                "rollNumber": "ME001",
                "departmentId": dept_mech_id,
            },
        )
        assert s2_res.status_code == 201
        s2_id = s2_res.json()["id"]

        csv_res = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/students/import-csv",
            headers=ha,
            json={
                "departmentId": dept_cs_id,
                "csvText": f"full_name,email,roll_number,skills\n=EvilFormula,evil-{tag}@example.com,CS002,Java;SQL\nBadEmailRow,not-an-email,CS003,Python\n",
            },
        )
        assert csv_res.status_code == 200
        assert csv_res.json()["imported"] == 1
        assert csv_res.json()["skipped"] == 1

        # 7. Faculty isolation: CS Faculty sees CS students only, cannot add note to Mech student
        fac_students = client.get(f"/api/v1/programs/institutions/{inst_a_id}/students", headers=hf).json()["students"]
        assert all(s["departmentId"] == dept_cs_id for s in fac_students)
        assert client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/notes",
            headers=hf,
            json={"enrollmentId": s2_id, "noteType": "guidance", "content": "Cross-dept attempt"},
        ).status_code == 403
        assert client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/notes",
            headers=hf,
            json={"enrollmentId": s1_id, "noteType": "guidance", "content": "Focus on DSA and system design."},
        ).status_code == 201

        # 8. Assessment Campaign + Student submission
        camp = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/assessments/campaigns",
            headers=ha,
            json={"title": "CS Job Readiness Baseline", "assessmentType": "job_readiness", "targetDepartmentId": dept_cs_id, "dueDate": "2027-02-01"},
        )
        assert camp.status_code == 201
        camp_id = camp.json()["id"]

        sub = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/assessments/{camp_id}/submit",
            headers=hs1,
            json={"scorePct": 85, "strengths": ["Python"], "skillGaps": ["System Design"], "recommendedPaths": ["Backend Engineer"]},
        )
        assert sub.status_code == 200
        assert sub.json()["status"] == "submitted"

        # Student RBAC: cannot view other students, cannot export CSV, cannot verify placements
        stu_list = client.get(f"/api/v1/programs/institutions/{inst_a_id}/students", headers=hs1).json()["students"]
        assert len(stu_list) == 1 and stu_list[0]["id"] == s1_id
        assert client.get(f"/api/v1/programs/institutions/{inst_a_id}/reports/export.csv", headers=hs1).status_code == 403
        assert client.patch(
            f"/api/v1/programs/institutions/{inst_a_id}/students/{s1_id}",
            headers=hs1,
            json={"placementStatus": "verified_placed", "placedCompany": "Fake Corp"},
        ).status_code == 403

        # 9. Campus Program + Placement Officer verification + CSV Export sanitization
        cp = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/campus-programs",
            headers=hp,
            json={"title": "Campus Placement Bootcamp", "category": "Employability Development", "departmentId": dept_cs_id, "durationWeeks": 6},
        )
        assert cp.status_code == 201

        pl_up = client.patch(
            f"/api/v1/programs/institutions/{inst_a_id}/students/{s1_id}",
            headers=hp,
            json={"resumeCompleted": True, "placementStatus": "verified_placed", "placedCompany": "Acme Cloud"},
        )
        assert pl_up.status_code == 200
        assert pl_up.json()["placementStatus"] == "verified_placed"

        csv_out = client.get(f"/api/v1/programs/institutions/{inst_a_id}/reports/export.csv", headers=ha)
        assert csv_out.status_code == 200
        assert "'=EvilFormula" in csv_out.text

        # 10. Institutional Copilot
        cop = client.post(
            f"/api/v1/programs/institutions/{inst_a_id}/copilot",
            headers=ha,
            json={"message": "Generate an institution progress summary."},
        )
        assert cop.status_code == 200
        assert cop.json()["mode"] in {"live_llm", "deterministic_demo"}
        assert cop.json()["reply"]
