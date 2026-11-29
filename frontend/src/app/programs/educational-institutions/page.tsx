'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  Globe2,
  Layers,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { INST_BASE } from '@/modules/institutions/routes';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Multi-Tenant B2B Isolation',
    desc: 'Every institution gets an isolated workspace with granular RBAC for Admins, Department Heads, Placement Officers, Faculty, and Students.',
  },
  {
    icon: Layers,
    title: 'Configurable Academic Hierarchy',
    desc: 'Model Campuses, Departments, Courses (BCA, B.Tech, MBA), Academic Years, and Batches without hardcoding.',
  },
  {
    icon: ClipboardCheck,
    title: '9 Assessment Campaigns',
    desc: 'Assign Career Interest, Aptitude, Technical, Communication, and Job Readiness campaigns with transparent scoring.',
  },
  {
    icon: Users,
    title: 'Student Onboarding & CSV Import',
    desc: 'Enroll students individually or via validated bulk CSV import, reusing existing CareerTech user identities.',
  },
  {
    icon: BarChart3,
    title: 'Institutional Analytics & Reports',
    desc: 'Department comparisons with privacy group-size safeguards, readiness indicators, and CSV exports.',
  },
  {
    icon: Bot,
    title: 'Institutional AI Copilot',
    desc: 'Tenant-isolated intelligence assistant grounded strictly in verified database metrics and role permissions.',
  },
];

export default function EducationalInstitutionsLandingPage() {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 via-blue-700 to-indigo-700 p-8 text-white shadow-xl lg:p-10">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold backdrop-blur">
            <Building2 className="h-3.5 w-3.5" aria-hidden /> Program 04 · B2B Institutional Platform
          </span>
          <h2 className="font-display text-3xl font-extrabold tracking-tight lg:text-4xl">
            Transform Campus Career Development with AI-Powered Intelligence.
          </h2>
          <p className="text-base text-blue-100">
            Assess Students. Develop Careers. Improve Employability. Measure Institutional Outcomes — inside one secure,
            multi-tenant B2B operating system connected to Career Clarity, Professional Positioning, and Digital Visibility.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`${INST_BASE}/dashboard`}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-blue-900 shadow-md hover:bg-blue-50"
            >
              Register / Open Institution Workspace <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href={`${INST_BASE}/analytics`}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20"
            >
              View Institutional Analytics
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <Icon className="h-5 w-5" aria-hidden />
            </div>
            <h3 className="font-display text-base font-bold text-ink">{title}</h3>
            <p className="mt-1.5 text-sm text-mute">{desc}</p>
          </div>
        ))}
      </section>

      <section className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs">
        <h3 className="font-display text-lg font-extrabold text-ink">Connected Core Engines (Reused, Never Duplicated)</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Link href="/clarity" className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 hover:bg-blue-50">
            <Compass className="h-5 w-5 text-blue-700" aria-hidden />
            <p className="mt-2 font-bold text-ink">Career Clarity Engine (M01)</p>
            <p className="mt-1 text-xs text-mute">Assessments, career discovery, skill gaps, and student roadmaps.</p>
          </Link>
          <Link href="/positioning" className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 hover:bg-indigo-50">
            <FileSpreadsheet className="h-5 w-5 text-indigo-700" aria-hidden />
            <p className="mt-2 font-bold text-ink">Professional Positioning (M02)</p>
            <p className="mt-1 text-xs text-mute">ATS resume builder, interview practice, and job matching.</p>
          </Link>
          <Link href="/visibility" className="rounded-2xl border border-sky-100 bg-sky-50/50 p-4 hover:bg-sky-50">
            <Globe2 className="h-5 w-5 text-sky-700" aria-hidden />
            <p className="mt-2 font-bold text-ink">Digital Visibility Engine (M03)</p>
            <p className="mt-1 text-xs text-mute">Student portfolios, project showcases, and personal websites.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}
