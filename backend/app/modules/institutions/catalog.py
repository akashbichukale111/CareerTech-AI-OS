"""Catalogs, assessment definitions, and transparent metric metadata for Program 04: Educational Institutions."""

INSTITUTION_TYPES = [
    "College",
    "University",
    "Engineering College",
    "Management Institute",
    "Arts, Commerce and Science College",
    "Technical Institute",
    "Professional Education Institute",
    "Autonomous College",
    "Multi-campus Educational Group",
    "Skill Development Institute",
]

INSTITUTION_ROLES = [
    {"key": "platform_super_admin", "label": "Platform Super Admin", "scope": "Platform-wide administration"},
    {"key": "organization_owner", "label": "Organization Owner", "scope": "Multi-campus organization & billing"},
    {"key": "institution_admin", "label": "Institution Admin", "scope": "Full institution configuration & analytics"},
    {"key": "department_admin", "label": "Department Admin", "scope": "Assigned department courses, faculty & students"},
    {"key": "placement_officer", "label": "Placement Officer", "scope": "Employability readiness & placement campaigns"},
    {"key": "faculty", "label": "Faculty / Counsellor", "scope": "Assigned students, guidance notes & program progress"},
    {"key": "student", "label": "Student", "scope": "Own assessments, roadmaps, portfolio & employability"},
]

ASSESSMENT_TYPES = [
    {
        "key": "career_interest",
        "name": "Career Interest Assessment",
        "description": "Explores student interest clusters across technical, analytical, creative, and leadership domains.",
        "disclaimer": "Interest profiles guide career exploration and are not definitive limits on student potential.",
    },
    {
        "key": "aptitude",
        "name": "Aptitude Assessment",
        "description": "Measures quantitative reasoning, logical problem-solving, and structured analytical thinking.",
        "disclaimer": "Aptitude scores reflect current practice readiness and improve with targeted preparation.",
    },
    {
        "key": "strength_exploration",
        "name": "Strength Exploration",
        "description": "Identifies core behavioural and execution strengths to align with career tracks.",
        "disclaimer": "Self-reported strengths should be paired with project evidence and mentor feedback.",
    },
    {
        "key": "personality_exploration",
        "name": "Personality-Related Exploration",
        "description": "Maps collaboration style, communication preference, and structured vs. exploratory work styles.",
        "disclaimer": "Personality exploration supports self-awareness and is never used as a pass/fail hiring gate.",
    },
    {
        "key": "technical_skills",
        "name": "Technical Skills Assessment",
        "description": "Evaluates domain fundamentals, coding/analytical fluency, and applied problem-solving.",
        "disclaimer": "Reflects current technical readiness against benchmarked role competencies.",
    },
    {
        "key": "employability",
        "name": "Employability Assessment",
        "description": "Evaluates holistic job readiness across resume quality, communication, and workplace habits.",
        "disclaimer": "Readiness indicators highlight preparation priorities, not actual hiring probabilities.",
    },
    {
        "key": "communication",
        "name": "Communication Assessment",
        "description": "Assesses written clarity, structured articulation, and professional presentation.",
        "disclaimer": "Designed for formative feedback and communication coaching.",
    },
    {
        "key": "job_readiness",
        "name": "Job Readiness Assessment",
        "description": "Benchmarks interview readiness, portfolio completeness, and target-role alignment.",
        "disclaimer": "Readiness is a preparation metric, distinct from verified placement outcomes.",
    },
    {
        "key": "role_specific",
        "name": "Role-Specific Assessment",
        "description": "Evaluates readiness for targeted campus roles (e.g., Software Engineer, Data Analyst, Management Trainee).",
        "disclaimer": "Results guide role-specific upskilling via the Career Clarity and Positioning engines.",
    },
]

PROGRAM_CATEGORIES = [
    "Career Awareness",
    "Career Discovery",
    "Skill Development",
    "Employability Development",
    "Interview Preparation",
    "Resume Development",
    "Technical Preparation",
    "Communication Development",
    "Industry Readiness",
    "Career Transition Preparation",
]

SETUP_WIZARD_STEPS = [
    {"step": 1, "title": "Register Institution", "description": "Organization identity, type, and contact details"},
    {"step": 2, "title": "Institution Administrator", "description": "Primary admin and governance setup"},
    {"step": 3, "title": "Campuses & Departments", "description": "Configure campuses and academic departments"},
    {"step": 4, "title": "Courses & Programs", "description": "Add degrees/programs (BCA, B.Tech, MBA, etc.)"},
    {"step": 5, "title": "Academic Years & Batches", "description": "Define cohorts and graduation years"},
    {"step": 6, "title": "Invite Faculty & Placement Officers", "description": "Assign role-based staff access"},
    {"step": 7, "title": "Onboard Students", "description": "Individual invite or validated CSV import"},
    {"step": 8, "title": "Career Development Programs", "description": "Configure campus career & placement tracks"},
    {"step": 9, "title": "Launch Institutional Dashboard", "description": "Activate live analytics and student portals"},
]

METRIC_DEFINITIONS = {
    "enrolledStudents": "Total students with an enrollment record in the institution.",
    "activeStudents": "Enrolled students whose enrollment status is active.",
    "assessmentParticipants": "Students who have started or submitted at least one assigned assessment.",
    "assessmentCompleters": "Students who have submitted at least one assigned assessment.",
    "programParticipants": "Students enrolled in at least one campus career development program.",
    "jobReadyStudents": "Students meeting institutional readiness criteria (readiness score >= 70 and resume completed). Not a hiring guarantee.",
    "verifiedPlacedStudents": "Students with an explicitly verified placement record entered by an authorized Placement Officer or Admin.",
}
