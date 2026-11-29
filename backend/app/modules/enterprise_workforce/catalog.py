"""Catalogs, skill frameworks, RBAC roles, and transparent metric definitions for Program 05: Enterprise Workforce."""

ENTERPRISE_ROLES = [
    {"key": "platform_super_admin", "label": "Platform Super Admin", "scope": "Platform-wide administration"},
    {"key": "organization_owner", "label": "Organization Owner", "scope": "Enterprise ownership & governance"},
    {"key": "enterprise_admin", "label": "Enterprise Admin", "scope": "Full enterprise configuration & analytics"},
    {"key": "hr_admin", "label": "HR Administrator", "scope": "Workforce directory, mobility, reskilling & outplacement"},
    {"key": "hr_bp", "label": "HR Business Partner", "scope": "Assigned business unit / department HR intelligence"},
    {"key": "ld_manager", "label": "Learning & Development Manager", "scope": "Skill frameworks, IDPs & reskilling programs"},
    {"key": "department_manager", "label": "Department Manager", "scope": "Assigned department employees & skill validation"},
    {"key": "team_lead", "label": "Team Lead", "scope": "Team skill development & mentorship"},
    {"key": "employee", "label": "Employee", "scope": "Own skills, IDP, internal mobility & career copilot"},
    {"key": "workforce_advisor", "label": "Workforce / Career Advisor", "scope": "Authorized career & outplacement guidance"},
]

SKILL_CATEGORIES = [
    "Technical Skills",
    "Functional Skills",
    "Domain Knowledge",
    "Leadership Skills",
    "Communication Skills",
    "Problem-Solving",
    "Collaboration",
    "Digital Skills",
    "Emerging Technology Skills",
]

PROFICIENCY_LEVELS = [
    {"level": 1, "label": "Beginner"},
    {"level": 2, "label": "Developing"},
    {"level": 3, "label": "Intermediate"},
    {"level": 4, "label": "Advanced"},
    {"level": 5, "label": "Expert"},
]

EVIDENCE_TYPES = [
    {"key": "employee_declared", "label": "Employee-Declared", "verified": False},
    {"key": "assessment_supported", "label": "Assessment-Supported", "verified": True},
    {"key": "manager_validated", "label": "Manager-Validated", "verified": True},
    {"key": "project_evidenced", "label": "Project-Evidenced", "verified": True},
    {"key": "expired", "label": "Expired / Unverified", "verified": False},
]

MOBILITY_STATUSES = [
    "exploring",
    "interested",
    "development_required",
    "ready_for_review",
    "applied",
    "in_discussion",
    "approved",
    "not_selected",
    "withdrawn",
]

OPPORTUNITY_TYPES = [
    "Internal Job Opening",
    "Role Transition Opportunity",
    "Cross-Functional Project",
    "Temporary Assignment",
    "Mentorship Opportunity",
    "Development Assignment",
]

SETUP_WIZARD_STEPS = [
    {"step": 1, "title": "Register Organization", "description": "Enterprise identity, industry, and locations"},
    {"step": 2, "title": "Configure Workspace", "description": "Tenant governance and privacy defaults"},
    {"step": 3, "title": "Business Units & Departments", "description": "Model corporate hierarchy"},
    {"step": 4, "title": "Job Roles & Families", "description": "Define role skill requirements"},
    {"step": 5, "title": "Skill Frameworks", "description": "Configure proficiency levels & evidence rules"},
    {"step": 6, "title": "Invite HR & L&D Admins", "description": "Assign role-based access"},
    {"step": 7, "title": "Import Employees", "description": "Individual or validated CSV onboarding"},
    {"step": 8, "title": "Development & Reskilling", "description": "Configure IDPs and reskilling tracks"},
    {"step": 9, "title": "Launch Workforce Dashboard", "description": "Activate live talent intelligence"},
]

METRIC_DEFINITIONS = {
    "totalEmployees": "Total active employee records in the organization.",
    "verifiedSkillsCount": "Skills backed by assessment, manager validation, or project evidence (excludes self-declared only).",
    "declaredSkillsCount": "Employee self-declared skills awaiting independent validation.",
    "activeDevelopmentPlans": "Individual Development Plans (IDPs) currently in progress.",
    "openInternalOpportunities": "Published internal mobility roles, projects, and assignments.",
    "reskillingPrograms": "Active workforce transformation and reskilling initiatives.",
    "outplacementPrograms": "Private transition support programs visible only to authorized HR/Advisors and enrolled employees.",
}
