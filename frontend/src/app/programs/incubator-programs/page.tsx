'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Bot,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  Globe2,
  Rocket,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { INC_BASE } from '@/modules/incubators/routes';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Multi-Tenant Incubator Isolation',
    desc: 'Every university, corporate, or government incubator runs an isolated workspace with 10-role RBAC and confidential startup workspaces.',
  },
  {
    icon: ClipboardCheck,
    title: 'Applications & Selection Committee',
    desc: 'Structured application intake, rubric-based human review, waitlisting, and cohort assignment.',
  },
  {
    icon: Rocket,
    title: 'Capability Mapping & MVP Lab',
    desc: '5-domain startup capability mapping, validation experiments, and MVP product milestones without fabricating traction.',
  },
  {
    icon: Users,
    title: 'Mentor Directory & Sessions',
    desc: 'Match founders with domain mentors, schedule sessions, and track action items with private mentor note permissions.',
  },
  {
    icon: BarChart3,
    title: 'Funding Readiness & CSV Reports',
    desc: '13-section pitch deck preparation, funding readiness checklists, and formula-safe cohort reports.',
  },
  {
    icon: Bot,
    title: 'AI Incubator Copilot',
    desc: 'Tenant-isolated startup & cohort intelligence grounded in verified progress data.',
  },
];

export default function IncubatorLandingPage() {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 via-teal-600 to-emerald-600 p-8 text-white shadow-xl lg:p-10">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold backdrop-blur">
            <Rocket className="h-3.5 w-3.5" aria-hidden /> Program 06 · B2B Incubator Programs
          </span>
          <h2 className="font-display text-3xl font-extrabold tracking-tight lg:text-4xl">
            From Idea to Innovation. From MVP to Scale.
          </h2>
          <p className="text-base text-teal-50">
            Discover Founders. Build Startup Capabilities. Enable Mentorship. Accelerate Venture Growth — integrated with
            Career Clarity, Professional Positioning, and Digital Visibility.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`${INC_BASE}/dashboard`}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-teal-900 shadow-md hover:bg-teal-50"
            >
              Register / Open Incubator Workspace <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href={`${INC_BASE}/applications`}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20"
            >
              Applications &amp; Cohorts
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <Icon className="h-5 w-5" aria-hidden />
            </div>
            <h3 className="font-display text-base font-bold text-ink">{title}</h3>
            <p className="mt-1.5 text-sm text-mute">{desc}</p>
          </div>
        ))}
      </section>

      <section className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs">
        <h3 className="font-display text-lg font-extrabold text-ink">Connected Core Engines (Reused, Never Duplicated)</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Link href="/clarity" className="rounded-2xl border border-teal-100 bg-teal-50/50 p-4 hover:bg-teal-50">
            <Compass className="h-5 w-5 text-teal-700" aria-hidden />
            <p className="mt-2 font-bold text-ink">Career Clarity Engine (M01)</p>
            <p className="mt-1 text-xs text-mute">Founder transition, capability discovery, and roadmaps.</p>
          </Link>
          <Link href="/positioning" className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 hover:bg-emerald-50">
            <FileSpreadsheet className="h-5 w-5 text-emerald-700" aria-hidden />
            <p className="mt-2 font-bold text-ink">Professional Positioning (M02)</p>
            <p className="mt-1 text-xs text-mute">Founder profiles, executive narratives, and readiness.</p>
          </Link>
          <Link href="/visibility" className="rounded-2xl border border-teal-100 bg-teal-50/40 p-4 hover:bg-teal-50">
            <Globe2 className="h-5 w-5 text-teal-700" aria-hidden />
            <p className="mt-2 font-bold text-ink">Digital Visibility Engine (M03)</p>
            <p className="mt-1 text-xs text-mute">Startup showcases, founder branding, and public portfolios.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}
