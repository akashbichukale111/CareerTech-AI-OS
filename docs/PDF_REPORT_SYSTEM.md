# CareerTech AI OS — Downloadable PDF Report System

**Status:** `IMPLEMENTED` (ReportLab A4 Engine)

## 1. Unified PDF Service
- **Source:** `backend/app/services/pdf_report_service.py`
- **Library:** `reportlab>=4.2.5` (A4 layout, branded headers/footers, UTC timestamp, page numbering, wrapped tables).
- **Data Integrity:** Uses only persisted database records; never fabricates assessment scores, placement outcomes, employee performance, or startup traction.

## 2. Implemented PDF Endpoints
| Report | Endpoint | Authorization |
| :--- | :--- | :--- |
| **Career Clarity Assessment & Roadmap** | `GET /api/v1/clarity/assessments/{assessment_id}/report.pdf` | Owner `user_id` (`404` for others) |
| **Educational Institutions** | `GET /api/v1/programs/institutions/{institution_id}/reports/export.pdf` | Institution Admin / Dept Admin / Placement Officer (`403` cross-tenant; respects `MIN_GROUP_SIZE=3` privacy suppression) |
| **Enterprise Workforce** | `GET /api/v1/programs/enterprise-workforce/{org_id}/reports/export.pdf` | Enterprise Admin / HR Admin / HR BP / L&D Manager (`403` cross-tenant; excludes private outplacement records) |
| **Incubator Cohort & Startups** | `GET /api/v1/programs/incubators/{incubator_id}/reports/export.pdf` | Incubator Admin / Owner / Program Manager (`403` cross-tenant) |
| **Resume & Cover Letter** | `GET /api/v1/positioning/resumes/{id}/export?fmt=pdf`, `/cover-letters/{id}/export?fmt=pdf` | Owner `user_id` |
