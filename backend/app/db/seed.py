from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.models import (
    AssessmentQuestion,
    AssessmentTemplate,
    CareerOccupation,
    CareerProfile,
    EducationRecord,
    Interest,
    KnowledgeDocument,
    LearningResource,
    ProfileInterest,
    ProfileSkill,
    Skill,
    Tenant,
    User,
    VerifiedEmail,
)
from app.rag.pipeline import ingest_document

SKILLS_SEED = [
    ("python", "Python Programming", "Engineering"),
    ("sql", "SQL & Relational Databases", "Data"),
    ("ml-fundamentals", "Machine Learning Fundamentals", "AI & Data"),
    ("llm-engineering", "LLM & RAG Engineering", "AI & Data"),
    ("system-design", "System Design & Architecture", "Engineering"),
    ("api-design", "REST & API Design", "Engineering"),
    ("statistics", "Probability & Statistics", "AI & Data"),
    ("data-viz", "Data Visualization & BI", "Data"),
    ("cloud-infra", "Cloud Infrastructure & Containers", "Cloud & DevOps"),
    ("react-ts", "React & TypeScript", "Frontend"),
    ("product-strategy", "Product Strategy & Discovery", "Product"),
    ("user-research", "User Research & UX Testing", "Design"),
    ("security-ops", "Application & Cloud Security", "Security"),
    ("communication", "Technical Communication", "Core"),
]

INTERESTS_SEED = [
    ("investigative", "Investigative & Analytical", "I"),
    ("realistic", "Realistic & Hands-on Building", "R"),
    ("artistic", "Artistic & Design Thinking", "A"),
    ("social", "Social & Mentoring", "S"),
    ("enterprising", "Enterprising & Leadership", "E"),
    ("conventional", "Conventional & Structured Systems", "C"),
]

ASSESSMENT_TEMPLATES_SEED = [
    {
        "type": "interest",
        "title": "Career Interest Inventory",
        "description": "Explore which work activities, problem domains, and collaboration styles energize you most.",
        "sections_meta": [
            {"id": "sec-int-1", "title": "Work Activity Preferences", "description": "Rate how much you enjoy each type of activity."},
            {"id": "sec-int-2", "title": "Problem Domain Focus", "description": "Choose the domains and reflections that resonate with you."},
        ],
        "questions": [
            {
                "key": "int_q1",
                "section_id": "sec-int-1",
                "prompt": "How much do you enjoy analyzing complex datasets or debugging root causes?",
                "help": "1 = Strongly dislike, 5 = Strongly enjoy",
                "kind": "scale",
                "required": True,
                "scale_meta": {"min": 1, "max": 5, "minLabel": "Dislike", "maxLabel": "Strongly enjoy"},
                "scoring_weights": {"investigative": 1.0},
            },
            {
                "key": "int_q2",
                "section_id": "sec-int-1",
                "prompt": "How much do you enjoy designing visual interfaces, user journeys, or creative prototypes?",
                "kind": "scale",
                "required": True,
                "scale_meta": {"min": 1, "max": 5, "minLabel": "Dislike", "maxLabel": "Strongly enjoy"},
                "scoring_weights": {"artistic": 1.0},
            },
            {
                "key": "int_q3",
                "section_id": "sec-int-1",
                "prompt": "How much do you enjoy building reliable software systems, APIs, or infrastructure?",
                "kind": "scale",
                "required": True,
                "scale_meta": {"min": 1, "max": 5, "minLabel": "Dislike", "maxLabel": "Strongly enjoy"},
                "scoring_weights": {"realistic": 1.0},
            },
            {
                "key": "int_q4",
                "section_id": "sec-int-2",
                "prompt": "Which work themes appeal to you most right now?",
                "kind": "multi_choice",
                "required": True,
                "options": [
                    {"id": "ai_systems", "label": "Building intelligent AI/ML systems"},
                    {"id": "backend_scale", "label": "Designing scalable backend & cloud platforms"},
                    {"id": "product_lead", "label": "Leading product strategy & cross-functional teams"},
                    {"id": "ux_design", "label": "Crafting human-centered UX & interfaces"},
                ],
                "scoring_weights": {
                    "ai_systems": {"investigative": 2},
                    "backend_scale": {"realistic": 2, "conventional": 1},
                    "product_lead": {"enterprising": 2, "social": 1},
                    "ux_design": {"artistic": 2, "social": 1},
                },
            },
            {
                "key": "int_q5",
                "section_id": "sec-int-2",
                "prompt": "Briefly describe a project or problem you lost track of time working on.",
                "kind": "text",
                "required": False,
                "min_length": 10,
                "max_length": 500,
                "scoring_weights": {},
            },
        ],
    },
    {
        "type": "aptitude",
        "title": "Applied Aptitude Check",
        "description": "Measure analytical reasoning, quantitative comfort, and systems thinking.",
        "sections_meta": [
            {"id": "sec-apt-1", "title": "Analytical & Quantitative Reasoning", "description": "Select the strongest approach or answer."},
        ],
        "questions": [
            {
                "key": "apt_q1",
                "section_id": "sec-apt-1",
                "prompt": "An API endpoint's p95 latency doubled after a release. What is your first diagnostic step?",
                "kind": "single_choice",
                "required": True,
                "options": [
                    {"id": "trace", "label": "Inspect database query plans, slow traces, and recent schema/code diffs"},
                    {"id": "restart", "label": "Restart the server and hope latency drops"},
                    {"id": "cache", "label": "Add random caching without measuring bottlenecks"},
                ],
                "scoring_weights": {"trace": {"analytical": 5, "systems": 4}, "restart": {"analytical": 1}, "cache": {"analytical": 2}},
            },
            {
                "key": "apt_q2",
                "section_id": "sec-apt-1",
                "prompt": "A binary classifier has 98% accuracy on a dataset where 98% of samples are negative. What does this indicate?",
                "kind": "single_choice",
                "required": True,
                "options": [
                    {"id": "imbalance", "label": "Class imbalance makes accuracy misleading; inspect precision, recall, and F1"},
                    {"id": "perfect", "label": "The model is production-ready"},
                    {"id": "overfit", "label": "The learning rate was too small"},
                ],
                "scoring_weights": {"imbalance": {"quantitative": 5, "analytical": 4}, "perfect": {"quantitative": 1}, "overfit": {"quantitative": 2}},
            },
            {
                "key": "apt_q3",
                "section_id": "sec-apt-1",
                "prompt": "Rate your comfort breaking down ambiguous, multi-step problems into structured milestones.",
                "kind": "scale",
                "required": True,
                "scale_meta": {"min": 1, "max": 5, "minLabel": "Uncomfortable", "maxLabel": "Very comfortable"},
                "scoring_weights": {"systems": 1.0},
            },
        ],
    },
    {
        "type": "personality",
        "title": "Work Style & Personality",
        "description": "Self-reflection on collaboration, ambiguity tolerance, and structured execution.",
        "sections_meta": [
            {"id": "sec-per-1", "title": "Collaboration & Execution Style", "description": "Answer based on how you typically work."},
        ],
        "questions": [
            {
                "key": "per_q1",
                "section_id": "sec-per-1",
                "prompt": "I prefer clear specifications and well-defined acceptance criteria before starting.",
                "kind": "scale",
                "required": True,
                "scale_meta": {"min": 1, "max": 5, "minLabel": "Disagree", "maxLabel": "Strongly agree"},
                "scoring_weights": {"structured": 1.0},
            },
            {
                "key": "per_q2",
                "section_id": "sec-per-1",
                "prompt": "I enjoy facilitating discussions between technical and non-technical stakeholders.",
                "kind": "scale",
                "required": True,
                "scale_meta": {"min": 1, "max": 5, "minLabel": "Disagree", "maxLabel": "Strongly agree"},
                "scoring_weights": {"collaborative": 1.0},
            },
            {
                "key": "per_q3",
                "section_id": "sec-per-1",
                "prompt": "Which environment helps you do your best work?",
                "kind": "single_choice",
                "required": True,
                "options": [
                    {"id": "deep_focus", "label": "Long uninterrupted blocks for deep technical building"},
                    {"id": "fast_collab", "label": "Rapid cross-functional iteration with users and teams"},
                    {"id": "balanced", "label": "A mix of independent research and structured team reviews"},
                ],
                "scoring_weights": {
                    "deep_focus": {"autonomy": 5},
                    "fast_collab": {"collaborative": 5},
                    "balanced": {"autonomy": 3, "collaborative": 3, "structured": 3},
                },
            },
        ],
    },
    {
        "type": "technical",
        "title": "Technical Skill Self-Audit",
        "description": "Calibrate your current proficiency across core software, data, AI, and product skills.",
        "sections_meta": [
            {"id": "sec-tec-1", "title": "Core Technical Proficiency", "description": "Rate your hands-on experience honestly (1 = Beginner, 5 = Production expert)."},
        ],
        "questions": [
            {
                "key": "tec_q1",
                "section_id": "sec-tec-1",
                "prompt": "Python programming (data structures, async/APIs, testing)",
                "kind": "scale",
                "required": True,
                "scale_meta": {"min": 1, "max": 5, "minLabel": "Novice", "maxLabel": "Expert"},
                "scoring_weights": {"python": 1.0},
            },
            {
                "key": "tec_q2",
                "section_id": "sec-tec-1",
                "prompt": "SQL & relational database modeling (joins, indexing, migrations)",
                "kind": "scale",
                "required": True,
                "scale_meta": {"min": 1, "max": 5, "minLabel": "Novice", "maxLabel": "Expert"},
                "scoring_weights": {"sql": 1.0},
            },
            {
                "key": "tec_q3",
                "section_id": "sec-tec-1",
                "prompt": "Machine Learning & LLM/RAG application engineering",
                "kind": "scale",
                "required": True,
                "scale_meta": {"min": 1, "max": 5, "minLabel": "Novice", "maxLabel": "Expert"},
                "scoring_weights": {"ml-fundamentals": 0.6, "llm-engineering": 0.6},
            },
            {
                "key": "tec_q4",
                "section_id": "sec-tec-1",
                "prompt": "Frontend engineering with React & TypeScript",
                "kind": "scale",
                "required": True,
                "scale_meta": {"min": 1, "max": 5, "minLabel": "Novice", "maxLabel": "Expert"},
                "scoring_weights": {"react-ts": 1.0},
            },
        ],
    },
]

CAREERS_SEED = [
    {
        "slug": "ai-engineer",
        "title": "AI / LLM Engineer",
        "category": "AI & Data",
        "description": "Design, evaluate, and ship production AI systems combining LLMs, RAG pipelines, and backend APIs.",
        "responsibilities": [
            "Architect retrieval-augmented generation (RAG) and agentic workflows",
            "Build fast, observable FastAPI inference and orchestration services",
            "Evaluate model outputs for grounding, latency, and safety",
        ],
        "competencies": [
            {"id": "python", "name": "Python Programming", "requiredLevel": 4, "importance": "core"},
            {"id": "llm-engineering", "name": "LLM & RAG Engineering", "requiredLevel": 4, "importance": "core"},
            {"id": "api-design", "name": "REST & API Design", "requiredLevel": 4, "importance": "core"},
            {"id": "sql", "name": "SQL & Relational Databases", "requiredLevel": 3, "importance": "important"},
            {"id": "ml-fundamentals", "name": "Machine Learning Fundamentals", "requiredLevel": 3, "importance": "important"},
            {"id": "system-design", "name": "System Design & Architecture", "requiredLevel": 3, "importance": "helpful"},
        ],
        "education_requirements": ["B.Tech / MCA / B.Sc in Computer Science or equivalent portfolio"],
        "industries": ["SaaS", "FinTech", "HealthTech", "Enterprise AI"],
        "industry_notes": "Strong demand for engineers who pair LLM orchestration with solid software engineering and evaluation.",
        "interest_weights": {"investigative": 0.5, "realistic": 0.35, "conventional": 0.15},
        "aptitude_weights": {"analytical": 0.45, "quantitative": 0.3, "systems": 0.25},
    },
    {
        "slug": "backend-engineer",
        "title": "Backend & API Engineer",
        "category": "Software Engineering",
        "description": "Build resilient, secure server-side services, relational schemas, and scalable APIs.",
        "responsibilities": [
            "Design clean REST/GraphQL APIs and relational database schemas",
            "Optimize query performance, caching, and background job queues",
            "Ensure authentication, authorization, and observability in production",
        ],
        "competencies": [
            {"id": "python", "name": "Python Programming", "requiredLevel": 4, "importance": "core"},
            {"id": "sql", "name": "SQL & Relational Databases", "requiredLevel": 4, "importance": "core"},
            {"id": "api-design", "name": "REST & API Design", "requiredLevel": 4, "importance": "core"},
            {"id": "system-design", "name": "System Design & Architecture", "requiredLevel": 4, "importance": "important"},
            {"id": "cloud-infra", "name": "Cloud Infrastructure & Containers", "requiredLevel": 3, "importance": "important"},
            {"id": "security-ops", "name": "Application & Cloud Security", "requiredLevel": 3, "importance": "helpful"},
        ],
        "education_requirements": ["B.Tech / MCA / BCA or equivalent engineering experience"],
        "industries": ["SaaS", "E-Commerce", "FinTech", "Developer Tools"],
        "industry_notes": "Foundational role across startups and enterprises; PostgreSQL and Docker fluency are key differentiators.",
        "interest_weights": {"realistic": 0.45, "investigative": 0.35, "conventional": 0.2},
        "aptitude_weights": {"systems": 0.45, "analytical": 0.4, "quantitative": 0.15},
    },
    {
        "slug": "data-scientist",
        "title": "Data Scientist",
        "category": "AI & Data",
        "description": "Turn raw operational data into statistical models, experiments, and actionable product insights.",
        "responsibilities": [
            "Frame business questions into measurable hypotheses and experiments",
            "Build, validate, and monitor predictive and classification models",
            "Communicate findings clearly to product and leadership teams",
        ],
        "competencies": [
            {"id": "python", "name": "Python Programming", "requiredLevel": 4, "importance": "core"},
            {"id": "statistics", "name": "Probability & Statistics", "requiredLevel": 4, "importance": "core"},
            {"id": "ml-fundamentals", "name": "Machine Learning Fundamentals", "requiredLevel": 4, "importance": "core"},
            {"id": "sql", "name": "SQL & Relational Databases", "requiredLevel": 4, "importance": "important"},
            {"id": "data-viz", "name": "Data Visualization & BI", "requiredLevel": 3, "importance": "important"},
            {"id": "communication", "name": "Technical Communication", "requiredLevel": 3, "importance": "helpful"},
        ],
        "education_requirements": ["MCA / M.Sc / B.Tech in CS, Statistics, or Mathematics"],
        "industries": ["FinTech", "E-Commerce", "Analytics", "Healthcare"],
        "industry_notes": "Employers value strong SQL + experimentation skills alongside classical ML.",
        "interest_weights": {"investigative": 0.6, "conventional": 0.25, "social": 0.15},
        "aptitude_weights": {"quantitative": 0.5, "analytical": 0.4, "systems": 0.1},
    },
    {
        "slug": "fullstack-developer",
        "title": "Full-Stack Product Engineer",
        "category": "Software Engineering",
        "description": "Own end-to-end web features from accessible React/TypeScript UIs to tested backend APIs.",
        "responsibilities": [
            "Deliver responsive, accessible Next.js and TypeScript interfaces",
            "Build and integrate REST APIs with relational persistence",
            "Write unit, component, and end-to-end integration tests",
        ],
        "competencies": [
            {"id": "react-ts", "name": "React & TypeScript", "requiredLevel": 4, "importance": "core"},
            {"id": "api-design", "name": "REST & API Design", "requiredLevel": 4, "importance": "core"},
            {"id": "sql", "name": "SQL & Relational Databases", "requiredLevel": 3, "importance": "important"},
            {"id": "python", "name": "Python Programming", "requiredLevel": 3, "importance": "important"},
            {"id": "system-design", "name": "System Design & Architecture", "requiredLevel": 3, "importance": "helpful"},
        ],
        "education_requirements": ["B.Tech / MCA / BCA or demonstrated full-stack portfolio"],
        "industries": ["SaaS", "EdTech", "Startups", "Digital Agencies"],
        "industry_notes": "High versatility; ideal for product-minded engineers who enjoy both UI and backend.",
        "interest_weights": {"realistic": 0.4, "artistic": 0.3, "investigative": 0.3},
        "aptitude_weights": {"systems": 0.4, "analytical": 0.35, "quantitative": 0.25},
    },
    {
        "slug": "product-manager",
        "title": "Technical Product Manager",
        "category": "Product & Strategy",
        "description": "Define product vision, prioritize roadmaps from user evidence, and align engineering and design.",
        "responsibilities": [
            "Conduct user discovery and synthesize qualitative/quantitative feedback",
            "Write clear PRDs, success metrics, and prioritized roadmaps",
            "Partner with engineering and design to ship high-impact releases",
        ],
        "competencies": [
            {"id": "product-strategy", "name": "Product Strategy & Discovery", "requiredLevel": 4, "importance": "core"},
            {"id": "communication", "name": "Technical Communication", "requiredLevel": 4, "importance": "core"},
            {"id": "user-research", "name": "User Research & UX Testing", "requiredLevel": 3, "importance": "important"},
            {"id": "data-viz", "name": "Data Visualization & BI", "requiredLevel": 3, "importance": "important"},
            {"id": "sql", "name": "SQL & Relational Databases", "requiredLevel": 2, "importance": "helpful"},
        ],
        "education_requirements": ["Any degree; technical background or MBA/MCA is advantageous"],
        "industries": ["SaaS", "Consumer Tech", "FinTech", "B2B Platforms"],
        "industry_notes": "Strong transition path for engineers or analysts with high stakeholder empathy.",
        "interest_weights": {"enterprising": 0.45, "social": 0.3, "investigative": 0.25},
        "aptitude_weights": {"analytical": 0.45, "systems": 0.35, "quantitative": 0.2},
    },
    {
        "slug": "ux-designer",
        "title": "Product & UX Designer",
        "category": "Design & Research",
        "description": "Design intuitive, accessible digital experiences grounded in user research and design systems.",
        "responsibilities": [
            "Run user interviews, usability tests, and information architecture flows",
            "Create wireframes, interactive prototypes, and accessible UI systems",
            "Collaborate closely with frontend engineers on implementation quality",
        ],
        "competencies": [
            {"id": "user-research", "name": "User Research & UX Testing", "requiredLevel": 4, "importance": "core"},
            {"id": "communication", "name": "Technical Communication", "requiredLevel": 4, "importance": "important"},
            {"id": "product-strategy", "name": "Product Strategy & Discovery", "requiredLevel": 3, "importance": "important"},
            {"id": "react-ts", "name": "React & TypeScript", "requiredLevel": 2, "importance": "helpful"},
        ],
        "education_requirements": ["Design degree, HCI certification, or case-study portfolio"],
        "industries": ["SaaS", "EdTech", "Consumer Apps", "Design Studios"],
        "industry_notes": "Accessibility (WCAG) and systems thinking are increasingly expected in product teams.",
        "interest_weights": {"artistic": 0.55, "social": 0.3, "investigative": 0.15},
        "aptitude_weights": {"analytical": 0.4, "systems": 0.4, "quantitative": 0.2},
    },
    {
        "slug": "cloud-architect",
        "title": "Cloud & Platform Engineer",
        "category": "Cloud & DevOps",
        "description": "Automate cloud infrastructure, CI/CD pipelines, container orchestration, and reliability engineering.",
        "responsibilities": [
            "Manage containerized workloads, IaC, and automated CI/CD pipelines",
            "Implement monitoring, alerting, and disaster recovery practices",
            "Harden network boundaries and IAM policies",
        ],
        "competencies": [
            {"id": "cloud-infra", "name": "Cloud Infrastructure & Containers", "requiredLevel": 4, "importance": "core"},
            {"id": "system-design", "name": "System Design & Architecture", "requiredLevel": 4, "importance": "core"},
            {"id": "security-ops", "name": "Application & Cloud Security", "requiredLevel": 3, "importance": "important"},
            {"id": "python", "name": "Python Programming", "requiredLevel": 3, "importance": "important"},
            {"id": "sql", "name": "SQL & Relational Databases", "requiredLevel": 3, "importance": "helpful"},
        ],
        "education_requirements": ["B.Tech / MCA + cloud certifications (AWS/GCP/Azure) or labs"],
        "industries": ["Cloud SaaS", "FinTech", "Enterprise IT", "Telecom"],
        "industry_notes": "Docker, Kubernetes, Terraform, and observability tooling form the core baseline.",
        "interest_weights": {"realistic": 0.5, "conventional": 0.3, "investigative": 0.2},
        "aptitude_weights": {"systems": 0.55, "analytical": 0.35, "quantitative": 0.1},
    },
    {
        "slug": "cybersecurity-analyst",
        "title": "Application & Cloud Security Engineer",
        "category": "Security",
        "description": "Protect applications, APIs, and cloud infrastructure through threat modeling and security automation.",
        "responsibilities": [
            "Perform OWASP threat modeling, code reviews, and vulnerability triage",
            "Secure authentication, secrets management, and API gateways",
            "Maintain audit logging and incident response playbooks",
        ],
        "competencies": [
            {"id": "security-ops", "name": "Application & Cloud Security", "requiredLevel": 4, "importance": "core"},
            {"id": "cloud-infra", "name": "Cloud Infrastructure & Containers", "requiredLevel": 3, "importance": "core"},
            {"id": "api-design", "name": "REST & API Design", "requiredLevel": 3, "importance": "important"},
            {"id": "python", "name": "Python Programming", "requiredLevel": 3, "importance": "important"},
            {"id": "system-design", "name": "System Design & Architecture", "requiredLevel": 3, "importance": "helpful"},
        ],
        "education_requirements": ["B.Tech / MCA in CS or Cybersecurity certifications"],
        "industries": ["FinTech", "Banking", "Enterprise SaaS", "Consulting"],
        "industry_notes": "AppSec and AI/LLM security are rapidly growing specializations.",
        "interest_weights": {"investigative": 0.5, "conventional": 0.3, "realistic": 0.2},
        "aptitude_weights": {"analytical": 0.5, "systems": 0.4, "quantitative": 0.1},
    },
]

LEARNING_RESOURCES_SEED = [
    {
        "slug": "lr-fastapi-official",
        "kind": "course",
        "title": "FastAPI Official Tutorial & Architecture Guide",
        "provider": "Tiangolo / FastAPI Docs",
        "description": "Master typed REST APIs, Pydantic v2 validation, dependency injection, and OpenAPI generation.",
        "url": "https://fastapi.tiangolo.com/tutorial/",
        "skills": ["python", "api-design"],
        "level": "intermediate",
        "duration_label": "2 weeks",
    },
    {
        "slug": "lr-postgres-pgvector",
        "kind": "skill",
        "title": "PostgreSQL Indexing, Transactions & pgvector",
        "provider": "PostgreSQL & pgvector Docs",
        "description": "Learn relational modeling, query planning, Alembic migrations, and vector similarity search.",
        "url": "https://www.postgresql.org/docs/current/",
        "skills": ["sql", "llm-engineering"],
        "level": "intermediate",
        "duration_label": "2 weeks",
    },
    {
        "slug": "lr-langgraph-agents",
        "kind": "path",
        "title": "Stateful Multi-Agent Workflows with LangGraph",
        "provider": "LangChain Academy",
        "description": "Build typed agent state graphs, tool permissions, human-in-the-loop review, and retries.",
        "url": "https://langchain-ai.github.io/langgraph/",
        "skills": ["llm-engineering", "python"],
        "level": "intermediate",
        "duration_label": "3 weeks",
    },
    {
        "slug": "lr-cs229-ml",
        "kind": "course",
        "title": "Machine Learning Foundations & Evaluation",
        "provider": "Stanford / DeepLearning.AI",
        "description": "Supervised/unsupervised learning, bias-variance, precision-recall, and model validation.",
        "url": "https://www.deeplearning.ai/",
        "skills": ["ml-fundamentals", "statistics"],
        "level": "beginner",
        "duration_label": "4 weeks",
    },
    {
        "slug": "lr-system-design-primer",
        "kind": "path",
        "title": "System Design & Distributed Architecture",
        "provider": "Roadmap.sh / System Design",
        "description": "Caching, queues, load balancing, database partitioning, and API reliability patterns.",
        "url": "https://roadmap.sh/system-design",
        "skills": ["system-design", "cloud-infra"],
        "level": "intermediate",
        "duration_label": "4 weeks",
    },
    {
        "slug": "lr-react-ts-nextjs",
        "kind": "course",
        "title": "Next.js App Router & TypeScript Patterns",
        "provider": "Vercel / React Docs",
        "description": "Server/client components, accessible UI patterns, state management, and Vitest testing.",
        "url": "https://nextjs.org/docs",
        "skills": ["react-ts"],
        "level": "intermediate",
        "duration_label": "3 weeks",
    },
    {
        "slug": "lr-rag-eval-project",
        "kind": "project",
        "title": "Build & Evaluate a Grounded Career Knowledge RAG",
        "provider": "CareerTech Capstone Lab",
        "description": "Ingest occupation guides, chunk with overlap, store embeddings, and verify citation provenance.",
        "url": None,
        "skills": ["llm-engineering", "python", "sql"],
        "level": "intermediate",
        "duration_label": "10 hours",
    },
    {
        "slug": "lr-owasp-api-sec",
        "kind": "skill",
        "title": "OWASP API Security Top 10 & Prompt Safety",
        "provider": "OWASP Foundation",
        "description": "Authentication, rate limiting, input validation, and prompt-injection defenses.",
        "url": "https://owasp.org/API-Security/",
        "skills": ["security-ops", "api-design"],
        "level": "intermediate",
        "duration_label": "1 week",
    },
    {
        "slug": "lr-product-discovery",
        "kind": "course",
        "title": "Continuous Product Discovery & Metrics",
        "provider": "Product Talk / SVPG",
        "description": "Opportunity solution trees, user interviews, and outcome-driven roadmaps.",
        "url": "https://www.producttalk.org/",
        "skills": ["product-strategy", "user-research", "communication"],
        "level": "beginner",
        "duration_label": "2 weeks",
    },
    {
        "slug": "lr-docker-compose",
        "kind": "project",
        "title": "Containerize a Full-Stack FastAPI + Postgres App",
        "provider": "Docker Docs",
        "description": "Multi-service Docker Compose with healthchecks, migrations, and environment secrets.",
        "url": "https://docs.docker.com/compose/",
        "skills": ["cloud-infra", "system-design"],
        "level": "beginner",
        "duration_label": "1 week",
    },
]

KNOWLEDGE_DOCS_SEED = [
    {
        "slug": "kb-ai-engineer-guide",
        "title": "AI & LLM Engineer Competency Framework",
        "source_name": "CareerTech Occupational Knowledge Base",
        "source_url": "https://careertech.ai/kb/ai-engineer",
        "version": "1.0",
        "metadata": {"domain": "AI & Data", "role": "ai-engineer"},
        "content": (
            "An AI / LLM Engineer bridges software engineering and applied machine learning. "
            "Core competencies include Python programming (level 4+), REST API design with FastAPI, "
            "SQL and vector database indexing (such as PostgreSQL with pgvector), and RAG evaluation. "
            "Entry-level candidates should build at least two end-to-end projects featuring grounded retrieval, "
            "structured outputs, latency measurement, and clear fallback behavior when external LLM keys are unavailable."
        ),
    },
    {
        "slug": "kb-backend-engineer-guide",
        "title": "Backend & API Engineer Progression Guide",
        "source_name": "CareerTech Occupational Knowledge Base",
        "source_url": "https://careertech.ai/kb/backend-engineer",
        "version": "1.0",
        "metadata": {"domain": "Software Engineering", "role": "backend-engineer"},
        "content": (
            "Backend engineers own data integrity, API contracts, authentication, and service reliability. "
            "Key milestones include mastering relational schema design with foreign keys and indexes, "
            "writing database migrations with Alembic, implementing JWT authentication and role-based isolation, "
            "and containerizing services with Docker. Testing should cover unit logic, API endpoints, and database transactions."
        ),
    },
    {
        "slug": "kb-career-transition-playbook",
        "title": "Structured Career Transition Playbook",
        "source_name": "CareerTech Career Science Notes",
        "source_url": "https://careertech.ai/kb/transition-playbook",
        "version": "1.0",
        "metadata": {"domain": "Career Transition"},
        "content": (
            "Successful career transitions rely on identifying transferable competencies first rather than starting from zero. "
            "Stage 1 focuses on mapping existing skills (such as Python, SQL, or stakeholder communication) to the target role. "
            "Stage 2 closes high-priority core gaps through focused practice. "
            "Stage 3 builds 1-2 verifiable portfolio projects that demonstrate target-role readiness."
        ),
    },
    {
        "slug": "kb-psychometric-limitations",
        "title": "Assessment Methodology & Responsible Guidance",
        "source_name": "CareerTech Ethics & Methodology",
        "source_url": "https://careertech.ai/kb/methodology",
        "version": "1.0",
        "metadata": {"domain": "Assessments"},
        "content": (
            "Structured self-reflection inventories (interests, aptitude checks, work-style questionnaires, and skill audits) "
            "help learners organize their preferences and spot skill gaps. "
            "These tools are decision-support aids—not clinically validated psychometric instruments—and should be combined "
            "with real project exploration, mentor feedback, and market research."
        ),
    },
]


def seed_database(db: Session) -> None:
    # 1. Default B2C Tenant
    tenant = db.scalar(select(Tenant).where(Tenant.slug == "b2c-default"))
    if tenant is None:
        tenant = Tenant(name="CareerTech Individual (B2C)", slug="b2c-default", plan="b2c_default")
        db.add(tenant)
        db.flush()

    # 2. Skills
    skill_map: dict[str, Skill] = {}
    for slug, name, category in SKILLS_SEED:
        sk = db.scalar(select(Skill).where(Skill.slug == slug))
        if sk is None:
            sk = Skill(slug=slug, name=name, category=category)
            db.add(sk)
            db.flush()
        skill_map[slug] = sk

    # 3. Interests
    interest_map: dict[str, Interest] = {}
    for slug, name, code in INTERESTS_SEED:
        it = db.scalar(select(Interest).where(Interest.slug == slug))
        if it is None:
            it = Interest(slug=slug, name=name, riasec_code=code)
            db.add(it)
            db.flush()
        interest_map[slug] = it

    # 4. Assessment Templates & Questions
    for tpl_data in ASSESSMENT_TEMPLATES_SEED:
        tpl = db.scalar(select(AssessmentTemplate).where(AssessmentTemplate.assessment_type == tpl_data["type"]))
        if tpl is None:
            tpl = AssessmentTemplate(
                assessment_type=tpl_data["type"],
                title=tpl_data["title"],
                description=tpl_data["description"],
                sections_meta=tpl_data["sections_meta"],
                version="1.0",
            )
            db.add(tpl)
            db.flush()
            for idx, q in enumerate(tpl_data["questions"]):
                db.add(
                    AssessmentQuestion(
                        template_id=tpl.id,
                        question_key=q["key"],
                        section_id=q["section_id"],
                        order_index=idx,
                        prompt=q["prompt"],
                        help_text=q.get("help"),
                        kind=q["kind"],
                        required=q.get("required", True),
                        options=q.get("options"),
                        scale_meta=q.get("scale_meta"),
                        min_length=q.get("min_length"),
                        max_length=q.get("max_length"),
                        scoring_weights=q.get("scoring_weights", {}),
                    )
                )

    # 5. Career Occupations
    for c in CAREERS_SEED:
        occ = db.scalar(select(CareerOccupation).where(CareerOccupation.slug == c["slug"]))
        if occ is None:
            db.add(
                CareerOccupation(
                    slug=c["slug"],
                    title=c["title"],
                    category=c["category"],
                    description=c["description"],
                    responsibilities=c["responsibilities"],
                    competencies=c["competencies"],
                    education_requirements=c["education_requirements"],
                    industries=c["industries"],
                    industry_notes=c["industry_notes"],
                    interest_weights=c["interest_weights"],
                    aptitude_weights=c["aptitude_weights"],
                )
            )

    # 6. Learning Resources
    for lr in LEARNING_RESOURCES_SEED:
        existing_lr = db.scalar(select(LearningResource).where(LearningResource.slug == lr["slug"]))
        if existing_lr is None:
            db.add(
                LearningResource(
                    slug=lr["slug"],
                    kind=lr["kind"],
                    title=lr["title"],
                    provider=lr["provider"],
                    description=lr["description"],
                    url=lr["url"],
                    skills=lr["skills"],
                    level=lr["level"],
                    duration_label=lr["duration_label"],
                )
            )

    # 7. Knowledge Documents (RAG)
    for kd in KNOWLEDGE_DOCS_SEED:
        existing_kd = db.scalar(select(KnowledgeDocument).where(KnowledgeDocument.slug == kd["slug"]))
        if existing_kd is None:
            ingest_document(
                db,
                slug=kd["slug"],
                title=kd["title"],
                source_name=kd["source_name"],
                source_url=kd["source_url"],
                version=kd["version"],
                content=kd["content"],
                metadata=kd["metadata"],
            )

    # 8. Demo User & Starter Profile
    demo_user = db.scalar(select(User).where(User.email == "demo@careertech.ai"))
    if demo_user is None:
        demo_user = User(
            tenant_id=tenant.id,
            email="demo@careertech.ai",
            password_hash=hash_password("CareerTech@2026"),
            is_active=True,
            email_verified_at=datetime.now(timezone.utc),
            consent_accepted_at=datetime.now(timezone.utc),
        )
        db.add(demo_user)
        db.flush()

        db.add(
            VerifiedEmail(
                user_id=demo_user.id,
                email="demo@careertech.ai",
                is_primary=True,
            )
        )

        profile = CareerProfile(
            user_id=demo_user.id,
            tenant_id=tenant.id,
            display_name="Aarav Sharma",
            headline="MCA Candidate exploring AI & Backend Engineering",
            education_level="MCA (Computer Applications)",
            institution="Savitribai Phule Pune University",
            graduation_year=2026,
            current_status="Graduate / Postgraduate",
            target_role="AI / LLM Engineer",
            location="Pune, India",
            current_role_title="Software Engineering Intern",
            current_role_industry="Technology",
            years_experience=1,
            onboarding_completed=True,
            preferences={"remote": True, "industries": ["SaaS", "Enterprise AI"]},
        )
        db.add(profile)
        db.flush()

        db.add(
            EducationRecord(
                profile_id=profile.id,
                degree="Master of Computer Applications (MCA)",
                field_of_study="Computer Science",
                institution="Savitribai Phule Pune University",
                graduation_year=2026,
            )
        )

        starter_skills = [
            ("python", 3, "self_reported"),
            ("sql", 3, "self_reported"),
            ("api-design", 2, "self_reported"),
            ("react-ts", 2, "self_reported"),
            ("ml-fundamentals", 2, "self_reported"),
            ("communication", 3, "self_reported"),
        ]
        for slug, lvl, src in starter_skills:
            if slug in skill_map:
                db.add(ProfileSkill(profile_id=profile.id, skill_id=skill_map[slug].id, level=lvl, source=src))

        for islg, aff in [("investigative", 5), ("realistic", 4), ("artistic", 3)]:
            if islg in interest_map:
                db.add(ProfileInterest(profile_id=profile.id, interest_id=interest_map[islg].id, affinity=aff))

    db.commit()
