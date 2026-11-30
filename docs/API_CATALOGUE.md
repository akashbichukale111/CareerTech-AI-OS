# Verified API Catalogue (201 OpenAPI Operations)

Extracted directly from `app.openapi()` (`backend/app/main.py`).

| Method | Endpoint | Tags | Summary |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/agents/providers/health` | AI Agents | Read Providers Health |
| `POST` | `/api/v1/agents/runs` | AI Agents | Create Run |
| `GET` | `/api/v1/agents/runs/{run_id}` | AI Agents | Read Run |
| `POST` | `/api/v1/agents/runs/{run_id}/review` | AI Agents | Review Run |
| `GET` | `/api/v1/auth/export` | Authentication | Export My Data |
| `GET` | `/api/v1/auth/google/callback` | Authentication | Google Oauth Callback |
| `POST` | `/api/v1/auth/google/dev-login` | Authentication | Google Dev Login |
| `GET` | `/api/v1/auth/google/login` | Authentication | Google Oauth Login |
| `POST` | `/api/v1/auth/login` | Authentication | Login |
| `POST` | `/api/v1/auth/logout` | Authentication | Logout |
| `DELETE` | `/api/v1/auth/me` | Authentication | Delete My Data |
| `GET` | `/api/v1/auth/me` | Authentication | Read Me |
| `POST` | `/api/v1/auth/otp/request` | Authentication | Request Email Otp |
| `POST` | `/api/v1/auth/otp/verify` | Authentication | Verify Email Otp |
| `GET` | `/api/v1/auth/providers` | Authentication | Get Auth Providers |
| `POST` | `/api/v1/auth/register` | Authentication | Register |
| `GET` | `/api/v1/auth/sessions` | Authentication | List Sessions |
| `DELETE` | `/api/v1/auth/sessions/{session_id}` | Authentication | Revoke Session |
| `GET` | `/api/v1/clarity/assessments` | Career Clarity Engine | Get Assessment History |
| `POST` | `/api/v1/clarity/assessments` | Career Clarity Engine | Start Assessment |
| `GET` | `/api/v1/clarity/assessments/{assessment_id}` | Career Clarity Engine | Read Assessment |
| `GET` | `/api/v1/clarity/assessments/{assessment_id}/report.pdf` | Career Clarity Engine | Export Assessment Pdf |
| `POST` | `/api/v1/clarity/assessments/{assessment_id}/responses` | Career Clarity Engine | Save Assessment Responses |
| `POST` | `/api/v1/clarity/assessments/{assessment_id}/submit` | Career Clarity Engine | Submit Assessment Session |
| `GET` | `/api/v1/clarity/career-matches` | Career Clarity Engine | Read Career Matches |
| `GET` | `/api/v1/clarity/careers` | Career Clarity Engine | Read Career Catalog |
| `GET` | `/api/v1/clarity/careers/{career_id}` | Career Clarity Engine | Read Career Detail |
| `GET` | `/api/v1/clarity/learning-recommendations` | Career Clarity Engine | Read Learning Recommendations |
| `GET` | `/api/v1/clarity/memories` | Career Clarity Engine | Read Memories |
| `POST` | `/api/v1/clarity/memories` | Career Clarity Engine | Save Memory |
| `DELETE` | `/api/v1/clarity/memories/{memory_id}` | Career Clarity Engine | Remove Memory |
| `GET` | `/api/v1/clarity/profile` | Career Clarity Engine | Read Profile |
| `PUT` | `/api/v1/clarity/profile` | Career Clarity Engine | Write Profile |
| `GET` | `/api/v1/clarity/roadmaps` | Career Clarity Engine | Read Roadmaps |
| `POST` | `/api/v1/clarity/roadmaps` | Career Clarity Engine | Generate Roadmap |
| `PATCH` | `/api/v1/clarity/roadmaps/{roadmap_id}/milestones/{milestone_id}` | Career Clarity Engine | Patch Milestone |
| `GET` | `/api/v1/clarity/shortlist` | Career Clarity Engine | Read Shortlist |
| `DELETE` | `/api/v1/clarity/shortlist/{career_id}` | Career Clarity Engine | Remove Shortlist Item |
| `PUT` | `/api/v1/clarity/shortlist/{career_id}` | Career Clarity Engine | Add Shortlist Item |
| `GET` | `/api/v1/clarity/skill-gaps` | Career Clarity Engine | Read Skill Gaps |
| `GET` | `/api/v1/clarity/transition` | Career Clarity Engine | Read Transition Analysis |
| `POST` | `/api/v1/knowledge/documents` | Career Knowledge RAG | Ingest Knowledge Document |
| `GET` | `/api/v1/knowledge/search` | Career Knowledge RAG | Search Knowledge |
| `POST` | `/api/v1/positioning/agents/runs` | Module 02: Professional Positioning Engine | Run Positioning Agent |
| `POST` | `/api/v1/positioning/agents/runs/{run_id}/review` | Module 02: Professional Positioning Engine | Review Positioning Agent |
| `GET` | `/api/v1/positioning/applications` | Module 02: Professional Positioning Engine | List Applications |
| `POST` | `/api/v1/positioning/applications` | Module 02: Professional Positioning Engine | Create Application |
| `PATCH` | `/api/v1/positioning/applications/{app_id}` | Module 02: Professional Positioning Engine | Update Application |
| `GET` | `/api/v1/positioning/ats-analysis` | Module 02: Professional Positioning Engine | List Ats |
| `POST` | `/api/v1/positioning/ats-analysis` | Module 02: Professional Positioning Engine | Run Ats |
| `POST` | `/api/v1/positioning/ats-analysis/upload` | Module 02: Professional Positioning Engine | Upload And Run Ats |
| `GET` | `/api/v1/positioning/cover-letters` | Module 02: Professional Positioning Engine | List Cover Letters |
| `POST` | `/api/v1/positioning/cover-letters` | Module 02: Professional Positioning Engine | Create Cover Letter |
| `PATCH` | `/api/v1/positioning/cover-letters/{letter_id}` | Module 02: Professional Positioning Engine | Update Cover Letter |
| `GET` | `/api/v1/positioning/cover-letters/{letter_id}/export` | Module 02: Professional Positioning Engine | Export Cover Letter |
| `GET` | `/api/v1/positioning/dashboard` | Module 02: Professional Positioning Engine | Read Dashboard |
| `GET` | `/api/v1/positioning/interviews` | Module 02: Professional Positioning Engine | List Interviews |
| `POST` | `/api/v1/positioning/interviews` | Module 02: Professional Positioning Engine | Create Interview |
| `POST` | `/api/v1/positioning/interviews/{session_id}/answers` | Module 02: Professional Positioning Engine | Submit Interview Answer |
| `POST` | `/api/v1/positioning/interviews/{session_id}/evaluate` | Module 02: Professional Positioning Engine | Finalize Interview |
| `GET` | `/api/v1/positioning/job-matches` | Module 02: Professional Positioning Engine | List Job Matches |
| `POST` | `/api/v1/positioning/job-matches` | Module 02: Professional Positioning Engine | Run Job Match |
| `GET` | `/api/v1/positioning/jobs` | Module 02: Professional Positioning Engine | List Jobs |
| `POST` | `/api/v1/positioning/jobs` | Module 02: Professional Positioning Engine | Create Job |
| `POST` | `/api/v1/positioning/linkedin-analysis` | Module 02: Professional Positioning Engine | Analyze Linkedin |
| `GET` | `/api/v1/positioning/linkedin-drafts` | Module 02: Professional Positioning Engine | List Linkedin Drafts |
| `PATCH` | `/api/v1/positioning/linkedin-drafts/{draft_id}` | Module 02: Professional Positioning Engine | Update Linkedin Draft |
| `GET` | `/api/v1/positioning/readiness` | Module 02: Professional Positioning Engine | Read Readiness |
| `POST` | `/api/v1/positioning/resume-analysis` | Module 02: Professional Positioning Engine | Upload And Analyze Resume |
| `POST` | `/api/v1/positioning/resume-analysis/import` | Module 02: Professional Positioning Engine | Import Parsed Resume |
| `GET` | `/api/v1/positioning/resumes` | Module 02: Professional Positioning Engine | List Resumes |
| `POST` | `/api/v1/positioning/resumes` | Module 02: Professional Positioning Engine | Create Resume |
| `GET` | `/api/v1/positioning/resumes/{resume_id}` | Module 02: Professional Positioning Engine | Get Resume |
| `PUT` | `/api/v1/positioning/resumes/{resume_id}` | Module 02: Professional Positioning Engine | Update Resume |
| `POST` | `/api/v1/positioning/resumes/{resume_id}/assist` | Module 02: Professional Positioning Engine | Assist Resume |
| `POST` | `/api/v1/positioning/resumes/{resume_id}/assist/review` | Module 02: Professional Positioning Engine | Review Resume Assist |
| `GET` | `/api/v1/positioning/resumes/{resume_id}/export` | Module 02: Professional Positioning Engine | Export Resume |
| `GET` | `/api/v1/programs/enterprise-workforce/catalog` | Program 05: Enterprise Workforce | Read Catalog |
| `GET` | `/api/v1/programs/enterprise-workforce/my` | Program 05: Enterprise Workforce | Read My Orgs |
| `POST` | `/api/v1/programs/enterprise-workforce/register` | Program 05: Enterprise Workforce | Register |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/business-units` | Program 05: Enterprise Workforce | Add Bu |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/copilot` | Program 05: Enterprise Workforce | Query Copilot |
| `GET` | `/api/v1/programs/enterprise-workforce/{org_id}/dashboard` | Program 05: Enterprise Workforce | Read Dashboard |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/departments` | Program 05: Enterprise Workforce | Add Dept |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/development-plans` | Program 05: Enterprise Workforce | Add Idp |
| `GET` | `/api/v1/programs/enterprise-workforce/{org_id}/employees` | Program 05: Enterprise Workforce | Get Employees |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/employees` | Program 05: Enterprise Workforce | Add Employee |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/employees/import-csv` | Program 05: Enterprise Workforce | Import Csv |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/job-roles` | Program 05: Enterprise Workforce | Add Job Role |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/opportunities` | Program 05: Enterprise Workforce | Add Opportunity |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/opportunities/{opportunity_id}/apply` | Program 05: Enterprise Workforce | Apply Opportunity |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/outplacement` | Program 05: Enterprise Workforce | Add Outplacement |
| `GET` | `/api/v1/programs/enterprise-workforce/{org_id}/reports/export.csv` | Program 05: Enterprise Workforce | Export Csv |
| `GET` | `/api/v1/programs/enterprise-workforce/{org_id}/reports/export.pdf` | Program 05: Enterprise Workforce | Export Pdf |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/reskilling` | Program 05: Enterprise Workforce | Add Reskilling |
| `PUT` | `/api/v1/programs/enterprise-workforce/{org_id}/setup` | Program 05: Enterprise Workforce | Save Setup |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/skills` | Program 05: Enterprise Workforce | Upsert Skill |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/staff/invite` | Program 05: Enterprise Workforce | Invite Staff |
| `POST` | `/api/v1/programs/enterprise-workforce/{org_id}/teams` | Program 05: Enterprise Workforce | Add Team |
| `GET` | `/api/v1/programs/founder-growth/catalog` | Program 03: Professional & Founder Growth | Read Catalog |
| `POST` | `/api/v1/programs/founder-growth/copilot` | Program 03: Professional & Founder Growth | Ask Copilot |
| `GET` | `/api/v1/programs/founder-growth/dashboard` | Program 03: Professional & Founder Growth | Read Dashboard |
| `POST` | `/api/v1/programs/founder-growth/goals` | Program 03: Professional & Founder Growth | Create Goal |
| `POST` | `/api/v1/programs/founder-growth/ideas` | Program 03: Professional & Founder Growth | Create Idea |
| `PATCH` | `/api/v1/programs/founder-growth/ideas/{idea_id}` | Program 03: Professional & Founder Growth | Update Idea |
| `POST` | `/api/v1/programs/founder-growth/leadership/run` | Program 03: Professional & Founder Growth | Run Leadership |
| `PUT` | `/api/v1/programs/founder-growth/profile` | Program 03: Professional & Founder Growth | Save Profile |
| `POST` | `/api/v1/programs/founder-growth/transition/analyze` | Program 03: Professional & Founder Growth | Analyze Transition |
| `POST` | `/api/v1/programs/graduate-launch/assess` | Program 02: Graduate Career Launch | Assess Employability |
| `GET` | `/api/v1/programs/graduate-launch/catalog` | Program 02: Graduate Career Launch | Read Catalog |
| `POST` | `/api/v1/programs/graduate-launch/copilot` | Program 02: Graduate Career Launch | Ask Copilot |
| `GET` | `/api/v1/programs/graduate-launch/dashboard` | Program 02: Graduate Career Launch | Read Dashboard |
| `POST` | `/api/v1/programs/graduate-launch/practice` | Program 02: Graduate Career Launch | Submit Practice |
| `PUT` | `/api/v1/programs/graduate-launch/profile` | Program 02: Graduate Career Launch | Save Profile |
| `POST` | `/api/v1/programs/graduate-launch/roadmap` | Program 02: Graduate Career Launch | Create Roadmap |
| `PATCH` | `/api/v1/programs/graduate-launch/roadmap/{roadmap_id}/milestone` | Program 02: Graduate Career Launch | Toggle Milestone |
| `GET` | `/api/v1/programs/graduate-launch/skill-gap` | Program 02: Graduate Career Launch | Read Skill Gap |
| `GET` | `/api/v1/programs/incubators/catalog` | Program 06: Incubator Programs | Read Catalog |
| `GET` | `/api/v1/programs/incubators/my` | Program 06: Incubator Programs | Read My Incubators |
| `POST` | `/api/v1/programs/incubators/register` | Program 06: Incubator Programs | Register |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/applications` | Program 06: Incubator Programs | Submit App |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/applications/{application_id}/review` | Program 06: Incubator Programs | Review App |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/capabilities` | Program 06: Incubator Programs | Add Capability |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/cohorts` | Program 06: Incubator Programs | Add Cohort |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/copilot` | Program 06: Incubator Programs | Query Copilot |
| `GET` | `/api/v1/programs/incubators/{incubator_id}/dashboard` | Program 06: Incubator Programs | Read Dashboard |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/experiments` | Program 06: Incubator Programs | Add Experiment |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/mentors` | Program 06: Incubator Programs | Add Mentor |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/mentorship/request` | Program 06: Incubator Programs | Request Mentorship |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/milestones` | Program 06: Incubator Programs | Add Milestone |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/programs` | Program 06: Incubator Programs | Add Program |
| `GET` | `/api/v1/programs/incubators/{incubator_id}/reports/export.csv` | Program 06: Incubator Programs | Export Csv |
| `GET` | `/api/v1/programs/incubators/{incubator_id}/reports/export.pdf` | Program 06: Incubator Programs | Export Pdf |
| `PUT` | `/api/v1/programs/incubators/{incubator_id}/setup` | Program 06: Incubator Programs | Save Setup |
| `POST` | `/api/v1/programs/incubators/{incubator_id}/staff/invite` | Program 06: Incubator Programs | Invite Staff |
| `PATCH` | `/api/v1/programs/incubators/{incubator_id}/startups/{startup_id}/funding` | Program 06: Incubator Programs | Update Funding |
| `GET` | `/api/v1/programs/institutions/catalog` | Program 04: Educational Institutions | Read Catalog |
| `GET` | `/api/v1/programs/institutions/my` | Program 04: Educational Institutions | Read My Institutions |
| `POST` | `/api/v1/programs/institutions/register` | Program 04: Educational Institutions | Register |
| `POST` | `/api/v1/programs/institutions/{institution_id}/academic-programs` | Program 04: Educational Institutions | Add Academic Program |
| `POST` | `/api/v1/programs/institutions/{institution_id}/assessments/campaigns` | Program 04: Educational Institutions | Create Campaign |
| `POST` | `/api/v1/programs/institutions/{institution_id}/assessments/{campaign_id}/submit` | Program 04: Educational Institutions | Submit Campaign |
| `POST` | `/api/v1/programs/institutions/{institution_id}/batches` | Program 04: Educational Institutions | Add Batch |
| `POST` | `/api/v1/programs/institutions/{institution_id}/campus-programs` | Program 04: Educational Institutions | Create Campus Program |
| `POST` | `/api/v1/programs/institutions/{institution_id}/campus-programs/{program_id}/progress` | Program 04: Educational Institutions | Update Prog Progress |
| `POST` | `/api/v1/programs/institutions/{institution_id}/campuses` | Program 04: Educational Institutions | Add Campus |
| `POST` | `/api/v1/programs/institutions/{institution_id}/copilot` | Program 04: Educational Institutions | Query Copilot |
| `GET` | `/api/v1/programs/institutions/{institution_id}/dashboard` | Program 04: Educational Institutions | Read Dashboard |
| `POST` | `/api/v1/programs/institutions/{institution_id}/departments` | Program 04: Educational Institutions | Add Department |
| `POST` | `/api/v1/programs/institutions/{institution_id}/notes` | Program 04: Educational Institutions | Create Note |
| `GET` | `/api/v1/programs/institutions/{institution_id}/reports/export.csv` | Program 04: Educational Institutions | Export Csv Report |
| `GET` | `/api/v1/programs/institutions/{institution_id}/reports/export.pdf` | Program 04: Educational Institutions | Export Pdf Report |
| `PUT` | `/api/v1/programs/institutions/{institution_id}/setup` | Program 04: Educational Institutions | Save Setup |
| `POST` | `/api/v1/programs/institutions/{institution_id}/staff/invite` | Program 04: Educational Institutions | Invite Staff |
| `GET` | `/api/v1/programs/institutions/{institution_id}/students` | Program 04: Educational Institutions | Get Students |
| `POST` | `/api/v1/programs/institutions/{institution_id}/students` | Program 04: Educational Institutions | Add Student |
| `POST` | `/api/v1/programs/institutions/{institution_id}/students/import-csv` | Program 04: Educational Institutions | Import Csv |
| `PATCH` | `/api/v1/programs/institutions/{institution_id}/students/{enrollment_id}` | Program 04: Educational Institutions | Patch Student |
| `POST` | `/api/v1/programs/school-career/activities` | Program 01: School Career Programs | Submit Activity |
| `GET` | `/api/v1/programs/school-career/catalog` | Program 01: School Career Programs | Read Catalog |
| `POST` | `/api/v1/programs/school-career/counsellor/assign` | Program 01: School Career Programs | Assign Counsellor |
| `GET` | `/api/v1/programs/school-career/counsellor/dashboard` | Program 01: School Career Programs | Read Counsellor Dashboard |
| `POST` | `/api/v1/programs/school-career/counsellor/notes` | Program 01: School Career Programs | Add Counsellor Note |
| `GET` | `/api/v1/programs/school-career/dashboard` | Program 01: School Career Programs | Read Student Dashboard |
| `POST` | `/api/v1/programs/school-career/guide` | Program 01: School Career Programs | Ask Guide |
| `PUT` | `/api/v1/programs/school-career/parent/controls` | Program 01: School Career Programs | Update Parent Controls |
| `GET` | `/api/v1/programs/school-career/parent/dashboard` | Program 01: School Career Programs | Read Parent Dashboard |
| `POST` | `/api/v1/programs/school-career/parent/link` | Program 01: School Career Programs | Link Parent |
| `POST` | `/api/v1/programs/school-career/school-admin/classes` | Program 01: School Career Programs | Create School Class |
| `GET` | `/api/v1/programs/school-career/school-admin/dashboard` | Program 01: School Career Programs | Read School Admin Dashboard |
| `POST` | `/api/v1/programs/school-career/school-admin/enroll` | Program 01: School Career Programs | Enroll Student |
| `POST` | `/api/v1/programs/school-career/school-admin/organization` | Program 01: School Career Programs | Create School Org |
| `POST` | `/api/v1/programs/school-career/stream-guidance` | Program 01: School Career Programs | Run Stream Guidance |
| `DELETE` | `/api/v1/programs/school-career/student` | Program 01: School Career Programs | Delete Student Data |
| `PUT` | `/api/v1/programs/school-career/student` | Program 01: School Career Programs | Save Student Onboarding |
| `POST` | `/api/v1/visibility/achievements` | Module 03: Digital Visibility Engine | Add Achievement |
| `GET` | `/api/v1/visibility/advisor` | Module 03: Digital Visibility Engine | Get Advisor |
| `GET` | `/api/v1/visibility/analytics` | Module 03: Digital Visibility Engine | Get Analytics |
| `POST` | `/api/v1/visibility/branding` | Module 03: Digital Visibility Engine | Generate Branding |
| `POST` | `/api/v1/visibility/branding/{gen_id}/approve` | Module 03: Digital Visibility Engine | Approve Branding |
| `GET` | `/api/v1/visibility/dashboard` | Module 03: Digital Visibility Engine | Read Dashboard |
| `POST` | `/api/v1/visibility/education` | Module 03: Digital Visibility Engine | Add Education |
| `POST` | `/api/v1/visibility/experience` | Module 03: Digital Visibility Engine | Add Experience |
| `GET` | `/api/v1/visibility/github` | Module 03: Digital Visibility Engine | List Github |
| `POST` | `/api/v1/visibility/github` | Module 03: Digital Visibility Engine | Import Github |
| `DELETE` | `/api/v1/visibility/portfolio` | Module 03: Digital Visibility Engine | Delete Portfolio |
| `GET` | `/api/v1/visibility/portfolio` | Module 03: Digital Visibility Engine | Get Portfolio |
| `POST` | `/api/v1/visibility/portfolio` | Module 03: Digital Visibility Engine | Create Portfolio |
| `PUT` | `/api/v1/visibility/portfolio` | Module 03: Digital Visibility Engine | Update Portfolio |
| `POST` | `/api/v1/visibility/portfolio/publish` | Module 03: Digital Visibility Engine | Publish Portfolio |
| `POST` | `/api/v1/visibility/portfolio/unpublish` | Module 03: Digital Visibility Engine | Unpublish Portfolio |
| `POST` | `/api/v1/visibility/project-intelligence` | Module 03: Digital Visibility Engine | Generate Project Story |
| `POST` | `/api/v1/visibility/projects` | Module 03: Digital Visibility Engine | Add Project |
| `DELETE` | `/api/v1/visibility/projects/{project_id}` | Module 03: Digital Visibility Engine | Delete Project |
| `GET` | `/api/v1/visibility/public/{username}` | Module 03: Digital Visibility Engine | Read Public Portfolio |
| `POST` | `/api/v1/visibility/public/{username}/events` | Module 03: Digital Visibility Engine | Track Public Event |
| `POST` | `/api/v1/visibility/seo` | Module 03: Digital Visibility Engine | Run Seo |
| `POST` | `/api/v1/visibility/skills` | Module 03: Digital Visibility Engine | Add Skill |
| `DELETE` | `/api/v1/visibility/skills/{skill_id}` | Module 03: Digital Visibility Engine | Delete Skill |
| `POST` | `/api/v1/visibility/social-links` | Module 03: Digital Visibility Engine | Add Social Link |
| `GET` | `/health` | Health | Health Check |
