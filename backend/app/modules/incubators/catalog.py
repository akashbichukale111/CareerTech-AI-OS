"""Catalogs, RBAC roles, capability domains, pitch sections, and metric definitions for Program 06: Incubator Programs."""

INCUBATOR_TYPES = [
    "University Incubation Center",
    "College Incubator",
    "Government-Supported Incubator",
    "Private Incubator",
    "Startup Accelerator",
    "Corporate Incubator",
    "Innovation Hub",
    "Entrepreneurship Development Center",
    "Research & Innovation Center",
    "Sector-Specific Incubator",
]

INCUBATOR_ROLES = [
    {"key": "platform_super_admin", "label": "Platform Super Admin"},
    {"key": "incubator_owner", "label": "Incubator Owner"},
    {"key": "incubator_admin", "label": "Incubator Admin"},
    {"key": "program_manager", "label": "Program Manager"},
    {"key": "selection_reviewer", "label": "Startup Selection Committee Member"},
    {"key": "mentor", "label": "Mentor"},
    {"key": "founder", "label": "Founder"},
    {"key": "co_founder", "label": "Co-Founder"},
    {"key": "startup_member", "label": "Startup Team Member"},
    {"key": "investor_reviewer", "label": "Authorized Investor / Reviewer"},
]

CAPABILITY_DOMAINS = ["Founder", "Technical", "Business", "Financial", "Product"]

MENTOR_EXPERTISE = [
    "Technology",
    "AI / ML",
    "Product Management",
    "Startup Strategy",
    "Marketing",
    "Sales",
    "Finance",
    "Legal and Compliance",
    "Operations",
    "Fundraising",
    "Leadership",
    "Industry Expertise",
]

APPLICATION_STATUSES = [
    "draft",
    "submitted",
    "under_review",
    "info_required",
    "shortlisted",
    "interview_scheduled",
    "accepted",
    "waitlisted",
    "rejected",
    "withdrawn",
]

PITCH_DECK_SECTIONS = [
    "Problem",
    "Solution",
    "Product",
    "Target Market",
    "Market Evidence",
    "Business Model",
    "Competition",
    "Differentiation",
    "Go-to-Market Strategy",
    "Team",
    "Financial Assumptions",
    "Milestones",
    "Funding Requirement",
]

SETUP_WIZARD_STEPS = [
    {"step": 1, "title": "Register Incubator", "description": "Organization identity, type & capacity"},
    {"step": 2, "title": "Configure Profile", "description": "Address, website & branding"},
    {"step": 3, "title": "Administrator Accounts", "description": "Assign program managers & reviewers"},
    {"step": 4, "title": "Startup Sectors", "description": "Configure focus sectors"},
    {"step": 5, "title": "Add Mentors", "description": "Build verified mentor directory"},
    {"step": 6, "title": "Incubation Programs", "description": "Define programs & eligibility"},
    {"step": 7, "title": "Application Requirements", "description": "Configure evaluation rubrics"},
    {"step": 8, "title": "Create Cohorts", "description": "Launch active startup cohorts"},
    {"step": 9, "title": "Launch Incubator", "description": "Activate live cohort & startup workspace"},
]

METRIC_DEFINITIONS = {
    "totalApplications": "Total startup applications submitted to the incubator.",
    "acceptedStartups": "Applications explicitly accepted by human selection committee reviewers.",
    "activeStartups": "Startups currently enrolled in incubator cohorts.",
    "mvpCompletionAvg": "Average self-tracked MVP build progress; does not imply market validation.",
    "fundingReadinessAvg": "Average pitch & checklist preparation score; distinct from actual funding received.",
}
