import os
import uuid
from unittest.mock import patch
from fastapi.testclient import TestClient

os.environ["LLM_PROVIDER"] = "none"
os.environ["GROQ_API_KEY"] = ""

from app.core.errors import AppError
from app.main import app
from app.services.assessment_methodology import get_methodology_adapter
from app.services.storage_service import store_bytes


def _register(client: TestClient, email: str, name: str) -> dict:
    r = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "Password123!", "displayName": name, "consentAccepted": True},
    )
    assert r.status_code == 201, r.text
    return r.json()


def test_pdf_reports_careerdon_shakti_and_storage():
    tag = uuid.uuid4().hex[:8]
    with TestClient(app) as client:
        u1 = _register(client, f"gap-u1-{tag}@example.com", "Asha Gap Tester")
        u2 = _register(client, f"gap-u2-{tag}@example.com", "Other Tenant")
        h1 = {"Authorization": f"Bearer {u1['accessToken']}"}
        h2 = {"Authorization": f"Bearer {u2['accessToken']}"}

        # 1. Health & Provider health
        hl = client.get("/health")
        assert hl.status_code == 200
        assert "db_mode" in hl.json()

        ph = client.get("/api/v1/agents/providers/health")
        assert ph.status_code == 200
        assert ph.json()["providers"]["shakti_studio"]["status"] == "disabled_awaiting_yotta_specs"

        # 2. Career Clarity PDF export
        sess = client.post("/api/v1/clarity/assessments", headers=h1, json={"type": "interest"})
        assert sess.status_code == 200
        sid = sess.json()["id"]
        pdf_clarity = client.get(f"/api/v1/clarity/assessments/{sid}/report.pdf", headers=h1)
        assert pdf_clarity.status_code == 200
        assert pdf_clarity.headers["content-type"].startswith("application/pdf")
        assert pdf_clarity.content.startswith(b"%PDF-1.")
        assert client.get(f"/api/v1/clarity/assessments/{sid}/report.pdf", headers=h2).status_code == 404

        # 3. Educational Institution PDF export + tenant isolation
        inst = client.post(
            "/api/v1/programs/institutions/register",
            headers=h1,
            json={"name": f"Gap College {tag}", "institutionType": "College", "officialEmail": f"dean-{tag}@gap.edu"},
        ).json()
        inst_id = inst["institution"]["id"]
        pdf_inst = client.get(f"/api/v1/programs/institutions/{inst_id}/reports/export.pdf", headers=h1)
        assert pdf_inst.status_code == 200
        assert pdf_inst.content.startswith(b"%PDF-1.")
        assert client.get(f"/api/v1/programs/institutions/{inst_id}/reports/export.pdf", headers=h2).status_code == 403

        # 4. Enterprise Workforce PDF export + tenant isolation
        org = client.post(
            "/api/v1/programs/enterprise-workforce/register",
            headers=h1,
            json={"name": f"Gap Corp {tag}", "industry": "Tech", "officialEmail": f"hr-{tag}@gap.io"},
        ).json()
        org_id = org["organization"]["id"]
        pdf_ew = client.get(f"/api/v1/programs/enterprise-workforce/{org_id}/reports/export.pdf", headers=h1)
        assert pdf_ew.status_code == 200
        assert pdf_ew.content.startswith(b"%PDF-1.")
        assert client.get(f"/api/v1/programs/enterprise-workforce/{org_id}/reports/export.pdf", headers=h2).status_code == 403

        # 5. Incubator PDF export + tenant isolation
        inc = client.post(
            "/api/v1/programs/incubators/register",
            headers=h1,
            json={"name": f"Gap Incubator {tag}", "orgType": "Startup Accelerator", "officialEmail": f"inc-{tag}@gap.io"},
        ).json()
        inc_id = inc["incubator"]["id"]
        pdf_inc = client.get(f"/api/v1/programs/incubators/{inc_id}/reports/export.pdf", headers=h1)
        assert pdf_inc.status_code == 200
        assert pdf_inc.content.startswith(b"%PDF-1.")
        assert client.get(f"/api/v1/programs/incubators/{inc_id}/reports/export.pdf", headers=h2).status_code == 403

        # 6. CAREERDON pending methodology adapter
        det = get_methodology_adapter("deterministic_v1")
        assert det.describe().status == "active"
        careerdon = get_methodology_adapter("careerdon_pending")
        assert careerdon.describe().status == "awaiting_company_specification"
        try:
            careerdon.score([], {})
            assert False, "Expected AppError"
        except AppError as exc:
            assert exc.status_code == 501
            assert exc.code == "CAREERDON_AWAITING_APPROVAL"

        # 7. Storage validation
        try:
            store_bytes("test", "malware.exe", b"123")
            assert False, "Expected AppError"
        except AppError as exc:
            assert exc.code == "UNSUPPORTED_FILE_TYPE"

        saved = store_bytes("test_reports", "sample.pdf", b"%PDF-1.4\n%test")
        assert saved["backend"] == "local"

        # 8. Shakti Studio mocked adapter test
        with patch("app.agents.providers.get_settings") as mock_s, patch("app.agents.providers.httpx.post") as mock_post:
            mock_s.return_value.shakti_studio_api_url = "https://shakti.example.test/v1"
            mock_s.return_value.shakti_studio_api_key = "test-key"
            mock_s.return_value.shakti_studio_model = "shakti-model"
            mock_post.return_value.json.return_value = {"choices": [{"message": {"content": "Shakti reply"}}]}
            mock_post.return_value.raise_for_status.return_value = None
            from app.agents.providers import call_shakti_studio

            assert call_shakti_studio("sys", "usr") == "Shakti reply"
