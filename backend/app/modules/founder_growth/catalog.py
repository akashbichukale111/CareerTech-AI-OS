"""Catalog of Leadership Simulation scenarios, transition role benchmarks, pitch outline & verified incubator sources."""

LEADERSHIP_SCENARIOS = [
    {
        "key": "team-conflict",
        "title": "Handling Cross-Team Conflict Under Tight Deadlines",
        "competency": "Conflict Management & Influence",
        "context": "Two senior leads disagree sharply on API architecture two weeks before a client release, slowing down their teams.",
        "options": [
            {
                "id": "align_criteria",
                "label": "Facilitate a 30-minute decision session using shared release criteria, trade-offs, and a clear owner",
                "feedback": "Strong executive facilitation! Framing around shared customer/release criteria depersonalizes conflict and drives ownership.",
                "alternative": "Follow up with a written Architecture Decision Record (ADR) so both teams align on next steps.",
            },
            {
                "id": "pick_side",
                "label": "Pick one person's design immediately without discussion to save time",
                "feedback": "Fast in the moment, but skipping alignment risks silent resistance and rework later.",
                "alternative": "Even in urgent decisions, spend 15 minutes hearing key risks before committing.",
            },
        ],
    },
    {
        "key": "uncertainty-decision",
        "title": "Making Strategic Decisions Under Uncertainty",
        "competency": "Strategic Thinking & Prioritization",
        "context": "Your enterprise division has budget for only 1 of 2 new initiatives, and market data is incomplete.",
        "options": [
            {
                "id": "reversible_pilot",
                "label": "Run a time-boxed 3-week validation pilot on the highest-leverage hypothesis before full commitment",
                "feedback": "Excellent risk management! Separating reversible pilots from irreversible bets preserves capital while generating real evidence.",
                "alternative": "Define clear kill/scale criteria upfront with stakeholders.",
            },
            {
                "id": "delay_indefinitely",
                "label": "Wait until 100% market certainty is available before acting",
                "feedback": "Waiting for complete certainty often means missing the window; structured small experiments reduce uncertainty faster.",
                "alternative": "Identify the top 2 assumptions and test them cheaply.",
            },
        ],
    },
    {
        "key": "delegation-scale",
        "title": "Delegating Ownership While Growing Senior Leaders",
        "competency": "Delegation & Coaching",
        "context": "You were promoted to Director and still find yourself reviewing every minor deliverable, creating a bottleneck.",
        "options": [
            {
                "id": "outcome_guardrails",
                "label": "Define clear outcomes, decision guardrails, and weekly check-ins instead of micromanaging tasks",
                "feedback": "Spot on! Delegating outcomes with clear guardrails scales team capability and frees executive bandwidth.",
                "alternative": "Pair delegation with a blameless retrospective cadence.",
            },
            {
                "id": "do_it_yourself",
                "label": "Continue reviewing everything yourself to guarantee quality",
                "feedback": "Protects short-term polish but caps team growth and leads to leadership burnout.",
                "alternative": "Delegate low-risk deliverables first to build trust.",
            },
        ],
    },
]

TRANSITION_BENCHMARKS = {
    "Product Management": ["Product Strategy", "User Research", "Stakeholder Management", "SQL / Analytics", "Roadmapping", "Prioritization"],
    "Engineering Manager": ["People Leadership", "System Design", "Delivery Planning", "Hiring & Coaching", "Stakeholder Alignment"],
    "AI / ML Architect": ["LLM & RAG Systems", "Distributed Architecture", "MLOps", "Security & Governance", "Python"],
    "Startup Founder": ["Problem Discovery", "Customer Interviews", "MVP Scoping", "Go-to-Market", "Unit Economics"],
}

PITCH_DECK_SECTIONS = [
    "Problem", "Solution", "Product", "Target Market", "Business Model",
    "Competition", "Differentiation", "Go-to-Market Strategy", "Team",
    "Financial Assumptions", "Milestones", "Funding Requirement",
]

INCUBATORS_CATALOG = [
    {
        "id": "aim-niti",
        "name": "Atal Incubation Centres (AIM — NITI Aayog)",
        "location": "Pan-India",
        "eligibility": "Early-stage startups & founders (verify specific AIC host criteria)",
        "focus": "Sector-agnostic & deep-tech incubation, mentorship, workspace",
        "officialSource": "aim.gov.in (Official Portal — verify active cohort dates)",
    },
    {
        "id": "startup-india-seed",
        "name": "Startup India Seed Fund Scheme (SISFS)",
        "location": "India (via recognized incubators)",
        "eligibility": "DPIIT-recognized startups <= 2 years old (verify official guidelines)",
        "focus": "Proof of concept, prototype development, product trials, market entry",
        "officialSource": "seedfund.startupindia.gov.in (Official Government Portal)",
    },
    {
        "id": "t-hub-nasscom",
        "name": "NASSCOM 10,000 Startups / University Incubation Centers",
        "location": "Bengaluru, Hyderabad, Pune, Delhi NCR & Campuses",
        "eligibility": "Tech & software startups with MVP or early customer discovery",
        "focus": "Mentorship, enterprise connect, cloud credits & investor readiness",
        "officialSource": "10000startups.com (Verify cohort schedules officially)",
    },
]
