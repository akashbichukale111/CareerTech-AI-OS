"""Configurable role skill benchmarks, aptitude & communication practice bank, and launch stages."""

ROLE_CATALOG = [
    {
        "role": "Software Developer",
        "track": "Technical",
        "requiredSkills": ["Python", "Data Structures", "SQL", "Git", "REST APIs", "Testing"],
        "projects": ["Build a REST API service with automated unit tests and PostgreSQL persistence"],
        "resources": [
            {"title": "CS50's Introduction to Computer Science (Harvard/edX)", "pricing": "Free to audit", "url": "https://cs50.harvard.edu/"},
            {"title": "FastAPI Official Tutorial", "pricing": "Free", "url": "https://fastapi.tiangolo.com/tutorial/"},
        ],
    },
    {
        "role": "Python Developer",
        "track": "Technical",
        "requiredSkills": ["Python", "FastAPI", "SQL", "Pytest", "Docker", "Git"],
        "projects": ["Create a CLI or web automation microservice with pytest coverage"],
        "resources": [
            {"title": "Official Python Documentation & Tutorial", "pricing": "Free", "url": "https://docs.python.org/3/tutorial/"},
            {"title": "Pytest Official Docs", "pricing": "Free", "url": "https://docs.pytest.org/"},
        ],
    },
    {
        "role": "AI / ML Engineer",
        "track": "Technical",
        "requiredSkills": ["Python", "Machine Learning", "SQL", "LLM & RAG", "Statistics", "APIs"],
        "projects": ["Build an evaluation-backed RAG document Q&A assistant"],
        "resources": [
            {"title": "Scikit-learn User Guide", "pricing": "Free", "url": "https://scikit-learn.org/stable/user_guide.html"},
            {"title": "DeepLearning.AI Short Courses", "pricing": "Free / Paid options (verify on site)", "url": "https://www.deeplearning.ai/"},
        ],
    },
    {
        "role": "Data Analyst",
        "track": "Technical",
        "requiredSkills": ["SQL", "Excel", "Python", "Data Visualization", "Statistics", "Communication"],
        "projects": ["Analyze a public dataset and publish a clean KPI dashboard with insights"],
        "resources": [
            {"title": "PostgreSQL Official Tutorial", "pricing": "Free", "url": "https://www.postgresql.org/docs/current/tutorial.html"},
        ],
    },
    {
        "role": "Business Analyst",
        "track": "Business",
        "requiredSkills": ["SQL", "Excel", "Requirements Gathering", "Process Mapping", "Communication", "Stakeholder Management"],
        "projects": ["Write a full BRD + user stories + process flowchart for a campus workflow"],
        "resources": [
            {"title": "Atlassian Agile Coach", "pricing": "Free", "url": "https://www.atlassian.com/agile"},
        ],
    },
    {
        "role": "Product Management",
        "track": "Business",
        "requiredSkills": ["Product Strategy", "User Research", "SQL", "Wireframing", "Prioritization", "Communication"],
        "projects": ["Write a PRD with success metrics and user interviews for an existing app feature"],
        "resources": [
            {"title": "Product School Free Resources", "pricing": "Free / Paid options (verify on site)", "url": "https://productschool.com/resources"},
        ],
    },
    {
        "role": "UX / UI Design",
        "track": "Business",
        "requiredSkills": ["User Research", "Wireframing", "Figma", "Accessibility", "Design Systems", "Communication"],
        "projects": ["Redesign an onboarding flow with usability test notes and WCAG contrast checks"],
        "resources": [
            {"title": "Google Material Design 3 Guidelines", "pricing": "Free", "url": "https://m3.material.io/"},
        ],
    },
]

PRACTICE_QUESTIONS = [
    {
        "id": "apt-quant-1",
        "category": "aptitude",
        "topic": "Quantitative Aptitude",
        "difficulty": "beginner",
        "question": "A project sprint takes 12 days for 5 engineers. How many days will 6 engineers take at the same pace?",
        "options": [
            {"id": "a", "label": "10 days"},
            {"id": "b", "label": "14.4 days"},
            {"id": "c", "label": "8 days"},
            {"id": "d", "label": "11 days"},
        ],
        "correctId": "a",
        "explanation": "Total work = 12 × 5 = 60 engineer-days. With 6 engineers: 60 / 6 = 10 days.",
    },
    {
        "id": "apt-logic-1",
        "category": "aptitude",
        "topic": "Logical Reasoning",
        "difficulty": "beginner",
        "question": "All APIs return JSON. Some services use GraphQL instead of REST. Which statement MUST be true?",
        "options": [
            {"id": "a", "label": "All services use REST"},
            {"id": "b", "label": "Any service exposed as an API returns JSON"},
            {"id": "c", "label": "GraphQL services cannot return JSON"},
            {"id": "d", "label": "No service uses REST"},
        ],
        "correctId": "b",
        "explanation": "The first premise states all APIs return JSON; nothing contradicts GraphQL returning JSON.",
    },
    {
        "id": "apt-di-1",
        "category": "aptitude",
        "topic": "Data Interpretation",
        "difficulty": "intermediate",
        "question": "An app had 400 signups in Week 1 and 500 signups in Week 2. What is the percentage growth?",
        "options": [
            {"id": "a", "label": "20%"},
            {"id": "b", "label": "25%"},
            {"id": "c", "label": "100%"},
            {"id": "d", "label": "15%"},
        ],
        "correctId": "b",
        "explanation": "Growth = (500 - 400) / 400 × 100 = 100 / 400 × 100 = 25%.",
    },
    {
        "id": "comm-email-1",
        "category": "communication",
        "topic": "Professional Email Writing",
        "difficulty": "beginner",
        "question": "Which opening is best when emailing a recruiter after submitting an application?",
        "options": [
            {"id": "a", "label": "Hey, did u check my resume yet?"},
            {"id": "b", "label": "Dear [Name], I recently applied for the Junior Developer role (Ref #...) and wanted to briefly highlight my Python/SQL project."},
            {"id": "c", "label": "Pls hire me urgently."},
            {"id": "d", "label": "Respected Sir/Madam, kindly do the needful."},
        ],
        "correctId": "b",
        "explanation": "Clear, polite, specific about the role, and concise.",
    },
    {
        "id": "comm-intro-1",
        "category": "communication",
        "topic": "Self-Introduction & HR",
        "difficulty": "beginner",
        "question": "What is the strongest 60-second self-introduction structure for a fresher?",
        "options": [
            {"id": "a", "label": "Recite your 10th/12th marksheet line by line"},
            {"id": "b", "label": "Present education + 1-2 verified projects with skills + why you're excited for this role"},
            {"id": "c", "label": "Read hobbies for 2 minutes"},
            {"id": "d", "label": "Ask the interviewer what the company does first"},
        ],
        "correctId": "b",
        "explanation": "Present-Past-Future (Education + Verified Project Evidence + Role Alignment) is crisp and impactful.",
    },
]

LAUNCH_STAGES = [
    {"id": "discover", "title": "Stage 1 — Discover", "summary": "Interests, target roles & graduate profile"},
    {"id": "assess", "title": "Stage 2 — Assess", "summary": "Employability readiness & skill gaps"},
    {"id": "build", "title": "Stage 3 — Build", "summary": "Skill roadmap & hands-on projects"},
    {"id": "position", "title": "Stage 4 — Position", "summary": "Resume, ATS & LinkedIn optimization"},
    {"id": "prepare", "title": "Stage 5 — Prepare", "summary": "Aptitude, communication & mock interviews"},
    {"id": "apply", "title": "Stage 6 — Apply", "summary": "Job matching & application tracker"},
    {"id": "grow", "title": "Stage 7 — Grow", "summary": "Portfolio & continuous readiness growth"},
]
