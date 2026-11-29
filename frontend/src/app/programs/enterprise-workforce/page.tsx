'use client';

import Link from 'next/link';
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Bot,
  BriefcaseBusiness,
  Compass,
  FileSpreadsheet,
  Globe2,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { EW_BASE } from '@/modules/enterprise_workforce/routes';

const CAPABILITIES = [
  {
    icon: ShieldCheck,
    title: 'Multi-Tenant Enterprise Isolation',
    desc: 'Every organization gets an isolated workspace with 10-role RBAC across Admins, HR, L&D, Managers, Team Leads, Advisors, and Employees.',
  },
  {
    icon: Users,
    title: 'Workforce Skill Mapping & Evidence',
    desc: 'Distinguishes self-declared skills from assessment-supported, manager-validated, and project-evidenced capabilities.',
  },
  {
    icon: ArrowLeftRight,
    title: 'Internal Career Mobility',
    desc: 'Publish internal roles & projects with transparent skill-match explanations, keeping human decision-makers in control.',
  },
  {
    icon: RefreshCw,
    title: 'Reskilling & Private Outplacement',
    desc: 'Plan transformation reskilling programs and handle outplacement support privately without exposing sensitive records.',
  },
  {
    icon: BarChart3,
    title: 'Workforce Intelligence & CSV Export',
    desc: 'Department & role capability metrics with clear definitions and formula-safe CSV reporting.',
  },
  {
    icon: Bot,
    title: 'Responsible AI Workforce Copilot',
    desc: 'Context-aware intelligence grounded in verified data — never ranks employees for termination or makes automated HR decisions.',
  },
];

export default function EnterpriseWorkforceLandingPage() {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-700 via-orange-600 to-amber-500 p-8 text-white shadow-xl lg:p-10">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold backdrop-blur">
            <BriefcaseBusiness className="h-3.5 w-3.5" aria-hidden /> Program 05 · B2B Enterprise Workforce
          </span>
          <h2 className="font-display text-3xl font-extrabold tracking-tight lg:text-4xl">
            Build a Future-Ready Workforce with AI-Powered Talent Intelligence.
          </h2>
          <p className="text-base text-orange-50">
            Map Workforce Skills. Develop Employee Potential. Enable Internal Mobility. Transform Workforce Capabilities —
            connected to Career Clarity, Professional Positioning, and Digital Visibility.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`${EW_BASE}/dashboard`}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-orange-800 shadow-md hover:bg-orange-50"
            >
              Register / Open Enterprise Workspace <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href={`${EW_BASE}/analytics`}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20"
            >
              View Workforce Analytics
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CAPABILITIES.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
              <Icon className="h-5 w-5" aria-hidden />
            </div>
            <h3 className="font-display text-base font-bold text-ink">{title}</h3>
            <p className="mt-1.5 text-sm text-mute">{desc}</p>
          </div>
        ))}
      </section>

      <section className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs">
        <h3 className="font-display text-lg font-extrabold text-ink">Connected Core Engines (Reused, Never Duplicated)</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Link href="/clarity" className="rounded-2xl border border-orange-100 bg-orange-50/50 p-4 hover:bg-orange-50">
            <Compass className="h-5 w-5 text-orange-600" aria-hidden />
            <p className="mt-2 font-bold text-ink">Career Clarity Engine (M01)</p>
            <p className="mt-1 text-xs text-mute">Career transition guidance, skill gaps, and employee roadmaps.</p>
          </Link>
          <Link href="/positioning" className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4 hover:bg-amber-50">
            <FileSpreadsheet className="h-5 w-5 text-amber-600" aria-hidden />
            <p className="mt-2 font-bold text-ink">Professional Positioning (M02)</p>
            <p className="mt-1 text-xs text-mute">Resume intelligence, interview prep, and transition readiness.</p>
          </Link>
          <Link href="/visibility" className="rounded-2xl border border-orange-100 bg-orange-50/40 p-4 hover:bg-orange-50">
            <Globe2 className="h-5 w-5 text-orange-700" aria-hidden />
            <p className="mt-2 font-bold text-ink">Digital Visibility Engine (M03)</p>
            <p className="mt-1 text-xs text-mute">Employee portfolios, project showcases, and achievements.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}
