'use client';

import React, { useEffect, useState } from 'react';

type FlowMode = 'engines' | 'b2b' | 'parallel';

interface WorkflowNode {
  id: string;
  title: string;
  subtitle: string;
  metricLeft: string;
  metricRight: string;
  branch: 'shared' | 'engines' | 'b2b';
  stepIndex: number;
  details: {
    layer: string;
    stack: string;
    inputs: string;
    outputs: string;
    evidence: string;
  };
}

const WORKFLOW_NODES: WorkflowNode[] = [
  {
    id: 'ingest',
    title: 'User & Tenant Ingestion',
    subtitle: 'Email OTP + JWT + RBAC',
    metricLeft: '< 45ms',
    metricRight: 'Single Identity',
    branch: 'shared',
    stepIndex: 0,
    details: {
      layer: 'Experience & Auth Layer',
      stack: 'Next.js 15 (82 routes) + Email OTP + PyJWT / bcrypt',
      inputs: 'Email address, 6-digit OTP, Tenant / Role context',
      outputs: 'HttpOnly session cookie, unified User & CareerProfile',
      evidence: 'Shared across M01–M03 & P01–P06 (zero duplicate accounts)',
    },
  },
  {
    id: 'router',
    title: 'Master API Router',
    subtitle: 'FastAPI · 201 Endpoints',
    metricLeft: '< 120ms',
    metricRight: 'Tenant Guard',
    branch: 'shared',
    stepIndex: 1,
    details: {
      layer: 'API & Application Layer',
      stack: 'FastAPI, Pydantic v2, Redis/Memory Rate Limiter, CORS',
      inputs: 'Authenticated REST requests (/api/v1/*)',
      outputs: 'Validated payloads routed to Core Engines or B2B Services',
      evidence: '201 verified OpenAPI operations + _require_membership RBAC',
    },
  },
  {
    id: 'm01',
    title: 'Career Clarity (M01)',
    subtitle: 'LangGraph + Career RAG',
    metricLeft: '5 Agents',
    metricRight: 'Deterministic + AI',
    branch: 'engines',
    stepIndex: 2,
    details: {
      layer: 'Core Engine 01 + AI Orchestration',
      stack: 'LangGraph StateGraph, RAG, Deterministic Scoring Fallback',
      inputs: 'Skills, interests, assessment answers, career goals',
      outputs: 'Career matches, skill-gap matrix, personalized roadmap',
      evidence: 'Automatic deterministic fallback if external LLM is unavailable',
    },
  },
  {
    id: 'm02_m03',
    title: 'Positioning & Visibility',
    subtitle: 'ATS · Resume · Portfolio · SEO',
    metricLeft: 'M02 + M03',
    metricRight: 'PDF + Public Web',
    branch: 'engines',
    stepIndex: 3,
    details: {
      layer: 'Core Engines 02 & 03',
      stack: 'pypdf, python-docx, ATS scorer, Portfolio & SEO analyzer',
      inputs: 'Resume PDF/DOCX, Job Description, GitHub/Projects',
      outputs: 'ATS score, tailored cover letter, public portfolio URL',
      evidence: 'Private user PII isolated from public portfolio views',
    },
  },
  {
    id: 'b2b_org',
    title: 'Institutions & Enterprise',
    subtitle: 'P04 Campuses · P05 Workforce',
    metricLeft: 'Bulk CSV',
    metricRight: 'Tenant Isolated',
    branch: 'b2b',
    stepIndex: 2,
    details: {
      layer: 'B2B Programs 04 & 05',
      stack: 'Institution / Enterprise Services, Skill Matrix, IDP Engine',
      inputs: 'Bulk student/employee CSV, department/role frameworks',
      outputs: 'Assessment campaigns, skill gaps, internal mobility plans',
      evidence: 'Strict org-level tenant isolation enforced at API & DB layers',
    },
  },
  {
    id: 'b2b_inc',
    title: 'Incubators & P01–P03',
    subtitle: 'Cohorts · Mentors · Readiness',
    metricLeft: 'P01–P03, P06',
    metricRight: 'Milestone Track',
    branch: 'b2b',
    stepIndex: 3,
    details: {
      layer: 'Programs 01, 02, 03 & 06',
      stack: 'School/Grad/Founder workflows + Incubator Cohort & MVP Tracker',
      inputs: 'Founder applications, cohort reviews, mentor sessions',
      outputs: 'Readiness scores, validation logs, funding-readiness views',
      evidence: 'Human-in-the-loop review with full audit trail',
    },
  },
  {
    id: 'db_gate',
    title: 'Persistence & Security Gate',
    subtitle: 'SQLAlchemy 2.0 · 116 Tables',
    metricLeft: '9 Alembic Revs',
    metricRight: 'Audit Logged',
    branch: 'shared',
    stepIndex: 4,
    details: {
      layer: 'Data & Security Governance Layer',
      stack: 'PostgreSQL 16 + pgvector (SQLite dev fallback), Alembic, AuditLog',
      inputs: 'Transactional domain writes & tenant-scoped queries',
      outputs: 'ACID-persisted records across 116 verified relational tables',
      evidence: 'Production SQLite guard + 100% Alembic schema coverage',
    },
  },
  {
    id: 'output',
    title: 'PDF Reports & Live UI',
    subtitle: 'ReportLab A4 + Mobile PWA',
    metricLeft: '4 PDF Types',
    metricRight: 'SUCCESS',
    branch: 'shared',
    stepIndex: 5,
    details: {
      layer: 'Reporting & Multi-Device Delivery',
      stack: 'ReportLab PDF Engine, OpenPyXL CSV/Excel, Next.js Mobile UI',
      inputs: 'Verified DB records for Clarity, P04, P05, P06 & Resumes',
      outputs: 'Branded downloadable A4 PDFs + responsive 320px–1920px UI',
      evidence: '88/88 Playwright checks + 17/17 pytest + 84/84 Vitest pass',
    },
  },
];

interface UmlClassDef {
  id: string;
  name: string;
  stereotype?: string;
  domain: string;
  attributes: string[];
  methods: string[];
  relations: string;
}

const UML_CLASSES: UmlClassDef[] = [
  {
    id: 'User',
    name: 'User',
    stereotype: '«Identity»',
    domain: 'Core Auth & RBAC',
    attributes: [
      '- id: UUID [PK]',
      '- email: String [Unique]',
      '- role: Enum(UserRole)',
      '- is_active: Boolean',
      '- created_at: DateTime',
    ],
    methods: [
      '+ requestOTP(): Boolean',
      '+ verifyOTP(code): JWT',
      '+ hasPermission(scope): Boolean',
    ],
    relations: '1 ─── 1 CareerProfile | 1 ─── 0..* OrgMembership | 1 ─── 0..* AuditLog',
  },
  {
    id: 'CareerProfile',
    name: 'CareerProfile',
    stereotype: '«SharedCore»',
    domain: 'Unified Profile (M01–M03)',
    attributes: [
      '- id: UUID [PK]',
      '- user_id: UUID [FK]',
      '- education_level: String',
      '- skills: JSONB',
      '- target_roles: JSONB',
    ],
    methods: [
      '+ updateSkills(skills): void',
      '+ computeReadiness(): Float',
      '+ syncAcrossEngines(): void',
    ],
    relations: 'Belongs to 1 User | Shared by Assessment, Resume, Portfolio',
  },
  {
    id: 'Assessment',
    name: 'AssessmentCampaign',
    stereotype: '«Engine M01»',
    domain: 'Career Clarity',
    attributes: [
      '- id: UUID [PK]',
      '- user_id: UUID [FK]',
      '- scores: JSONB',
      '- skill_gaps: JSONB',
      '- roadmap_id: UUID [FK]',
    ],
    methods: [
      '+ submitResponses(): Result',
      '+ runDeterministicScore(): Map',
      '+ exportClarityPDF(): Bytes',
    ],
    relations: 'Many-to-1 User | Linked to Roadmap & LearningPlan',
  },
  {
    id: 'Resume',
    name: 'ResumeDocument',
    stereotype: '«Engine M02»',
    domain: 'Professional Positioning',
    attributes: [
      '- id: UUID [PK]',
      '- user_id: UUID [FK]',
      '- parsed_text: Text',
      '- ats_score: Float',
      '- target_jd: Text',
    ],
    methods: [
      '+ parseUpload(file): JSON',
      '+ analyzeATS(jd): ATSReport',
      '+ generateCoverLetter(): PDF',
    ],
    relations: 'Many-to-1 User | 1 ─── 0..* JobApplication',
  },
  {
    id: 'Portfolio',
    name: 'DigitalPortfolio',
    stereotype: '«Engine M03»',
    domain: 'Digital Visibility',
    attributes: [
      '- id: UUID [PK]',
      '- user_id: UUID [FK]',
      '- slug: String [Unique]',
      '- seo_score: Float',
      '- is_published: Boolean',
    ],
    methods: [
      '+ addProject(proj): void',
      '+ runSEOAudit(): SEOReport',
      '+ publishPublicPage(): URL',
    ],
    relations: '1-to-1 User | 1 ─── 0..* ProjectShowcase',
  },
  {
    id: 'B2BTenant',
    name: 'OrganizationTenant',
    stereotype: '«Multi-Tenant»',
    domain: 'Programs P04, P05, P06',
    attributes: [
      '- id: UUID [PK]',
      '- org_type: Enum(Inst|Ent|Inc)',
      '- name: String',
      '- config: JSONB',
      '- is_verified: Boolean',
    ],
    methods: [
      '+ bulkImportCSV(file): Summary',
      '+ enforceIsolation(uid): Guard',
      '+ generateTenantPDF(): Bytes',
    ],
    relations: '1 ─── 0..* Department/Cohort | 1 ─── 0..* OrgMembership',
  },
];

interface ErdEntityDef {
  id: string;
  table: string;
  group: 'core' | 'engines' | 'b2b';
  groupLabel: string;
  columns: { name: string; type: string; key?: 'PK' | 'FK' | 'UQ' }[];
  links: string[];
}

const ERD_ENTITIES: ErdEntityDef[] = [
  {
    id: 'users',
    table: 'users',
    group: 'core',
    groupLabel: 'Identity & Governance',
    columns: [
      { name: 'id', type: 'UUID', key: 'PK' },
      { name: 'email', type: 'VARCHAR(255)', key: 'UQ' },
      { name: 'role', type: 'ENUM', },
      { name: 'is_active', type: 'BOOLEAN' },
    ],
    links: ['1:1 → career_profiles', '1:N → audit_logs', '1:N → org_memberships'],
  },
  {
    id: 'career_profiles',
    table: 'career_profiles',
    group: 'core',
    groupLabel: 'Identity & Governance',
    columns: [
      { name: 'id', type: 'UUID', key: 'PK' },
      { name: 'user_id', type: 'UUID', key: 'FK' },
      { name: 'skills_json', type: 'JSONB' },
      { name: 'career_goals', type: 'TEXT' },
    ],
    links: ['FK user_id → users.id'],
  },
  {
    id: 'assessments',
    table: 'clarity_assessments',
    group: 'engines',
    groupLabel: 'Core Engines (M01–M03)',
    columns: [
      { name: 'id', type: 'UUID', key: 'PK' },
      { name: 'user_id', type: 'UUID', key: 'FK' },
      { name: 'scores_json', type: 'JSONB' },
      { name: 'readiness_index', type: 'FLOAT' },
    ],
    links: ['FK user_id → users.id', '1:N → career_roadmaps'],
  },
  {
    id: 'resumes',
    table: 'positioning_resumes',
    group: 'engines',
    groupLabel: 'Core Engines (M01–M03)',
    columns: [
      { name: 'id', type: 'UUID', key: 'PK' },
      { name: 'user_id', type: 'UUID', key: 'FK' },
      { name: 'ats_score', type: 'FLOAT' },
      { name: 'storage_key', type: 'VARCHAR(500)' },
    ],
    links: ['FK user_id → users.id', '1:N → job_applications'],
  },
  {
    id: 'portfolios',
    table: 'visibility_portfolios',
    group: 'engines',
    groupLabel: 'Core Engines (M01–M03)',
    columns: [
      { name: 'id', type: 'UUID', key: 'PK' },
      { name: 'user_id', type: 'UUID', key: 'FK' },
      { name: 'slug', type: 'VARCHAR(120)', key: 'UQ' },
      { name: 'seo_score', type: 'FLOAT' },
    ],
    links: ['FK user_id → users.id', '1:N → portfolio_projects'],
  },
  {
    id: 'institutions',
    table: 'edu_institutions (P04)',
    group: 'b2b',
    groupLabel: 'B2B Multi-Tenant (P04–P06)',
    columns: [
      { name: 'id', type: 'UUID', key: 'PK' },
      { name: 'owner_id', type: 'UUID', key: 'FK' },
      { name: 'name', type: 'VARCHAR(255)' },
      { name: 'tenant_code', type: 'VARCHAR(64)', key: 'UQ' },
    ],
    links: ['1:N → edu_departments', '1:N → edu_students', '1:N → edu_campaigns'],
  },
  {
    id: 'enterprises',
    table: 'ent_organizations (P05)',
    group: 'b2b',
    groupLabel: 'B2B Multi-Tenant (P04–P06)',
    columns: [
      { name: 'id', type: 'UUID', key: 'PK' },
      { name: 'owner_id', type: 'UUID', key: 'FK' },
      { name: 'industry', type: 'VARCHAR(120)' },
      { name: 'size_band', type: 'VARCHAR(50)' },
    ],
    links: ['1:N → ent_employees', '1:N → ent_skill_frameworks', '1:N → ent_idps'],
  },
  {
    id: 'incubators',
    table: 'inc_organizations (P06)',
    group: 'b2b',
    groupLabel: 'B2B Multi-Tenant (P04–P06)',
    columns: [
      { name: 'id', type: 'UUID', key: 'PK' },
      { name: 'owner_id', type: 'UUID', key: 'FK' },
      { name: 'sector_focus', type: 'JSONB' },
      { name: 'capacity', type: 'INTEGER' },
    ],
    links: ['1:N → inc_cohorts', '1:N → inc_startups', '1:N → inc_mentors'],
  },
];

export function ArchitectureShowcase() {
  const [flowMode, setFlowMode] = useState<FlowMode>('parallel');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('router');
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [activeStep, setActiveStep] = useState<number>(-1);
  const [selectedClassId, setSelectedClassId] = useState<string>('User');
  const [erdFilter, setErdFilter] = useState<'all' | 'core' | 'engines' | 'b2b'>('all');
  const [selectedErdId, setSelectedErdId] = useState<string>('users');

  useEffect(() => {
    if (!isExecuting) return;
    setActiveStep(0);
    const interval = setInterval(() => {
      setActiveStep((prev) => {
        if (prev >= 5) {
          setIsExecuting(false);
          return 5;
        }
        return prev + 1;
      });
    }, 650);
    return () => clearInterval(interval);
  }, [isExecuting]);

  const handleRunFlow = () => {
    setActiveStep(0);
    setIsExecuting(true);
  };

  const isNodeActiveInMode = (node: WorkflowNode) => {
    if (flowMode === 'parallel') return true;
    return node.branch === 'shared' || node.branch === flowMode;
  };

  const isNodeLit = (node: WorkflowNode) => {
    if (!isNodeActiveInMode(node)) return false;
    if (activeStep >= 0) return node.stepIndex <= activeStep;
    return node.id === selectedNodeId;
  };

  const isNodeCurrent = (node: WorkflowNode) =>
    isNodeActiveInMode(node) && activeStep === node.stepIndex;

  const selectedNode =
    WORKFLOW_NODES.find((n) => n.id === selectedNodeId) ?? WORKFLOW_NODES[0];
  const selectedClass =
    UML_CLASSES.find((c) => c.id === selectedClassId) ?? UML_CLASSES[0];
  const visibleEntities =
    erdFilter === 'all'
      ? ERD_ENTITIES
      : ERD_ENTITIES.filter((e) => e.group === erdFilter);
  const selectedErd =
    ERD_ENTITIES.find((e) => e.id === selectedErdId) ?? ERD_ENTITIES[0];

  const renderCanvasNode = (node: WorkflowNode) => {
    const active = isNodeActiveInMode(node);
    const lit = isNodeLit(node);
    const current = isNodeCurrent(node);
    const isSelected = selectedNodeId === node.id;

    return (
      <button
        key={node.id}
        type="button"
        onClick={() => setSelectedNodeId(node.id)}
        className={`group relative w-full text-left rounded-xl border px-3.5 py-3 transition-all duration-300 ${
          !active
            ? 'opacity-30 border-slate-800 bg-slate-900/40'
            : current
              ? 'border-emerald-400 bg-emerald-950/60 shadow-[0_0_24px_rgba(16,185,129,0.55)] scale-[1.02]'
              : lit || isSelected
                ? 'border-emerald-400/90 bg-slate-900/95 shadow-[0_0_18px_rgba(16,185,129,0.32)]'
                : 'border-emerald-500/35 bg-slate-900/80 hover:border-emerald-400/70 hover:shadow-[0_0_14px_rgba(16,185,129,0.2)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
            <span
              className={`h-2.5 w-2.5 rounded-full transition-colors ${
                current
                  ? 'bg-emerald-300 animate-ping'
                  : lit
                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                    : 'bg-slate-600'
              }`}
            />
            {node.title}
          </span>
          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300 border border-emerald-500/30">
            {node.stepIndex + 1}
          </span>
        </div>
        <div className="mt-1 text-[11px] text-slate-300">{node.subtitle}</div>
        <div className="mt-2.5 flex items-center justify-between border-t border-slate-800 pt-1.5 text-[10px] font-mono">
          <span className="text-emerald-300">✓ {node.metricLeft}</span>
          <span className="text-cyan-300">{node.metricRight}</span>
        </div>
      </button>
    );
  };

  return (
    <div className="mt-12 space-y-12" id="architecture-diagrams">
      {/* 1. INTERACTIVE AUTONOMOUS WORKFLOW CANVAS */}
      <div className="overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#050a12] text-slate-100 shadow-2xl">
        {/* Top Canvas Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#09111e] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            <span className="font-mono text-xs sm:text-sm font-semibold text-white">
              CareerTech_AI_OS_Workflow.canvas
            </span>
            <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-300">
              Click any node to inspect
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'engines', label: 'Core Engines (M01–M03)' },
                { key: 'b2b', label: 'B2B Programs (P04–P06)' },
                { key: 'parallel', label: 'Both Parallel' },
              ] as const
            ).map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  setFlowMode(m.key);
                  setActiveStep(-1);
                  setIsExecuting(false);
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  flowMode === m.key
                    ? 'border border-emerald-400/70 bg-emerald-500/20 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.28)]'
                    : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                }`}
              >
                {m.label}
              </button>
            ))}

            <button
              type="button"
              onClick={handleRunFlow}
              className="rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 shadow-[0_0_16px_rgba(16,185,129,0.45)] transition hover:brightness-110"
            >
              {isExecuting ? 'Executing Flow...' : '▶ Execute Live Flow'}
            </button>
          </div>
        </div>

        {/* Canvas Grid Area */}
        <div
          className="relative overflow-x-auto p-5 sm:p-7"
          style={{
            backgroundImage:
              'radial-gradient(rgba(16, 185, 129, 0.14) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        >
          <div className="min-w-[820px] grid grid-cols-12 items-center gap-3">
            {/* Col 1-2: Node 1 */}
            <div className="col-span-2">{renderCanvasNode(WORKFLOW_NODES[0])}</div>

            {/* Connector 1 -> 2 */}
            <div className="col-span-1 flex items-center justify-center">
              <div
                className={`h-0.5 w-full border-t-2 border-dashed transition-colors duration-300 ${
                  activeStep >= 1
                    ? 'border-emerald-400 shadow-[0_0_8px_#34d399]'
                    : 'border-emerald-700/60'
                }`}
              />
            </div>

            {/* Col 4-5: Node 2 */}
            <div className="col-span-2">{renderCanvasNode(WORKFLOW_NODES[1])}</div>

            {/* Split Connectors */}
            <div className="col-span-1 flex flex-col items-center justify-between h-40 py-6">
              <div
                className={`w-full border-t-2 border-dashed -rotate-12 transition-colors ${
                  activeStep >= 2 && flowMode !== 'b2b'
                    ? 'border-emerald-400'
                    : 'border-emerald-700/50'
                }`}
              />
              <div
                className={`w-full border-t-2 border-dashed rotate-12 transition-colors ${
                  activeStep >= 2 && flowMode !== 'engines'
                    ? 'border-emerald-400'
                    : 'border-emerald-700/50'
                }`}
              />
            </div>

            {/* Parallel Middle Columns (Top = Engines, Bottom = B2B) */}
            <div className="col-span-3 space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                {renderCanvasNode(WORKFLOW_NODES[2])}
                {renderCanvasNode(WORKFLOW_NODES[3])}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {renderCanvasNode(WORKFLOW_NODES[4])}
                {renderCanvasNode(WORKFLOW_NODES[5])}
              </div>
            </div>

            {/* Merge Connectors */}
            <div className="col-span-1 flex flex-col items-center justify-between h-40 py-6">
              <div
                className={`w-full border-t-2 border-dashed rotate-12 transition-colors ${
                  activeStep >= 4 && flowMode !== 'b2b'
                    ? 'border-emerald-400'
                    : 'border-emerald-700/50'
                }`}
              />
              <div
                className={`w-full border-t-2 border-dashed -rotate-12 transition-colors ${
                  activeStep >= 4 && flowMode !== 'engines'
                    ? 'border-emerald-400'
                    : 'border-emerald-700/50'
                }`}
              />
            </div>

            {/* Final 2 Columns: DB Gate & Output */}
            <div className="col-span-2 space-y-3">
              {renderCanvasNode(WORKFLOW_NODES[6])}
              {renderCanvasNode(WORKFLOW_NODES[7])}
            </div>
          </div>
        </div>

        {/* Bottom Node Inspector Bar */}
        <div className="border-t border-slate-800 bg-[#08101c] px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Node Inspector · {selectedNode.title}
            </span>
            <span className="text-xs text-slate-400">{selectedNode.details.layer}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Tech Stack</div>
              <div className="mt-0.5 text-slate-100">{selectedNode.details.stack}</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Inputs</div>
              <div className="mt-0.5 text-slate-100">{selectedNode.details.inputs}</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Outputs</div>
              <div className="mt-0.5 text-slate-100">{selectedNode.details.outputs}</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Verified Proof</div>
              <div className="mt-0.5 text-emerald-300">{selectedNode.details.evidence}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. UML CLASS DIAGRAM (MCA SE&PM) */}
      <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div>
            <span className="inline-block rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
              UML Class Diagram · SE &amp; PM
            </span>
            <h3 className="mt-1 text-lg font-bold text-slate-900">
              CareerTech AI OS — Object-Oriented Domain Class Diagram
            </h3>
            <p className="text-xs text-slate-600">
              Unified Identity, Shared CareerProfile, 3 Core Engines (M01–M03), and Multi-Tenant B2B Organizations (P04–P06). Click any class to inspect associations.
            </p>
          </div>
          <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800">
            Selected: {selectedClass.name}
          </span>
        </div>

        <div className="p-5 bg-slate-50/50">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {UML_CLASSES.map((cls) => {
              const active = cls.id === selectedClassId;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setSelectedClassId(cls.id)}
                  className={`text-left rounded-xl border bg-white transition-all overflow-hidden ${
                    active
                      ? 'border-indigo-600 ring-2 ring-indigo-500/30 shadow-md'
                      : 'border-slate-300 hover:border-indigo-400 shadow-sm'
                  }`}
                >
                  {/* Class Header */}
                  <div
                    className={`px-3.5 py-2.5 border-b text-center ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-800 text-white border-slate-800'
                    }`}
                  >
                    {cls.stereotype && (
                      <div className="text-[10px] font-mono opacity-85">
                        {cls.stereotype}
                      </div>
                    )}
                    <div className="text-sm font-bold tracking-wide">{cls.name}</div>
                  </div>
                  {/* Attributes */}
                  <div className="px-3.5 py-2.5 border-b border-slate-200 font-mono text-[11px] text-slate-700 space-y-0.5 bg-white">
                    {cls.attributes.map((attr) => (
                      <div key={attr}>{attr}</div>
                    ))}
                  </div>
                  {/* Methods */}
                  <div className="px-3.5 py-2.5 font-mono text-[11px] text-indigo-900 space-y-0.5 bg-slate-50/70">
                    {cls.methods.map((method) => (
                      <div key={method}>{method}</div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* UML Relationship Bar */}
          <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-slate-800">
            <span className="font-semibold text-indigo-900">
              {selectedClass.name} ({selectedClass.domain}) Associations:
            </span>{' '}
            <span className="font-mono text-indigo-800">{selectedClass.relations}</span>
          </div>

          {/* Visual UML Class Diagram Image */}
          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                Visual UML Class Diagram — CareerTech AI OS
              </span>
              <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                Full Architecture View
              </span>
            </div>
            <img
              src="/images/architecture/class-diagram.jpg"
              alt="CareerTech AI OS UML Class Diagram"
              className="w-full h-auto rounded-lg border border-slate-100 object-contain"
            />
          </div>
        </div>
      </div>

      {/* 3. ENTITY RELATIONSHIP DIAGRAM (ERD) */}
      <div className="overflow-hidden rounded-2xl border border-teal-200 bg-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div>
            <span className="inline-block rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
              Database ERD · 116 Tables / 9 Alembic Revisions
            </span>
            <h3 className="mt-1 text-lg font-bold text-slate-900">
              CareerTech AI OS — Relational Entity Relationship Diagram (ERD)
            </h3>
            <p className="text-xs text-slate-600">
              Normalized PostgreSQL 16 + pgvector schema connecting Core Identity, Engines M01–M03, and Multi-Tenant B2B Tables.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'all', label: 'All Entities' },
                { key: 'core', label: 'Identity' },
                { key: 'engines', label: 'Engines (M01–M03)' },
                { key: 'b2b', label: 'B2B (P04–P06)' },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setErdFilter(f.key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  erdFilter === f.key
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'border border-slate-300 bg-white text-slate-700 hover:border-teal-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 bg-slate-50/50">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleEntities.map((ent) => {
              const active = ent.id === selectedErdId;
              return (
                <button
                  key={ent.id}
                  type="button"
                  onClick={() => setSelectedErdId(ent.id)}
                  className={`text-left rounded-xl border bg-white overflow-hidden transition-all ${
                    active
                      ? 'border-teal-600 ring-2 ring-teal-500/30 shadow-md'
                      : 'border-slate-300 hover:border-teal-400 shadow-sm'
                  }`}
                >
                  <div
                    className={`px-3 py-2 border-b flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-800 text-white border-slate-800'
                    }`}
                  >
                    <span className="font-mono text-xs font-bold truncate">
                      {ent.table}
                    </span>
                    <span className="text-[10px] rounded bg-white/15 px-1.5 py-0.5">
                      Table
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 text-[11px] font-mono">
                    {ent.columns.map((col) => (
                      <div
                        key={col.name}
                        className="flex items-center justify-between px-3 py-1.5"
                      >
                        <span className="flex items-center gap-1.5 text-slate-800">
                          {col.key && (
                            <span
                              className={`rounded px-1 text-[9px] font-bold ${
                                col.key === 'PK'
                                  ? 'bg-amber-100 text-amber-800'
                                  : col.key === 'FK'
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-purple-100 text-purple-800'
                              }`}
                            >
                              {col.key}
                            </span>
                          )}
                          {col.name}
                        </span>
                        <span className="text-slate-500 text-[10px]">{col.type}</span>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Cardinality & Foreign Key Inspector */}
          <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs text-slate-800">
            <span className="font-semibold text-teal-900">
              {selectedErd.table} ({selectedErd.groupLabel}) Foreign Keys &amp; Cardinality:
            </span>{' '}
            <span className="font-mono text-teal-800">
              {selectedErd.links.join('  |  ')}
            </span>
          </div>

          {/* Visual ER Diagram Image */}
          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                Visual Conceptual ER Diagram — CareerTech AI OS
              </span>
              <span className="rounded bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700">
                Entity Relationships &amp; Cardinality
              </span>
            </div>
            <img
              src="/images/architecture/er-diagram.jpg"
              alt="CareerTech AI OS Conceptual ER Diagram"
              className="w-full h-auto rounded-lg border border-slate-100 object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
