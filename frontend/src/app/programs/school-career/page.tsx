'use client';

import Link from 'next/link';
import { ArrowRight, Bot, Building2, CheckCircle2, Compass, GitCompare, GraduationCap, HeartHandshake, ShieldCheck, Sparkles, Users } from 'lucide-react';

const PATHWAYS = [
  {
    badge: 'Grades 3–7 · Ages 8–12',
    title: 'Potential Discovery',
    subtitle: 'Explore Interests. Discover Strengths.',
    description:
      'Playful, stress-free curiosity games, creative invention labs, logic puzzles, and learning style exploration—with adult supervision and zero career pressure.',
    points: ['Interest Discovery Games', 'Creative & Logic Puzzles', 'Learning Style Explorer', 'Student Potential Profile'],
    href: '/programs/school-career/potential-discovery',
    gradient: 'from-violet-600 to-purple-500',
  },
  {
    badge: 'Grades 8–10 · Ages 13–15',
    title: 'Stream Clarity',
    subtitle: 'Understand Subjects. Explore Academic Streams.',
    description:
      'Interactive Stream Comparison Lab across Science (PCM/PCB), Commerce, Arts & Humanities, and Vocational paths—never decided by marks alone.',
    points: ['Stream Comparison Lab', 'Subject-to-Career Mapper', 'Explainable Stream Report', 'Parent-Student Discussion'],
    href: '/programs/school-career/stream-clarity',
    gradient: 'from-indigo-600 to-violet-600',
  },
  {
    badge: 'Grades 11–12 · Ages 16–18',
    title: 'Degree Guidance',
    subtitle: 'Discover Degrees. Plan Higher Education.',
    description:
      'Explore B.Tech, B.Sc, B.Com/BBA, BA/Law, B.Des, and Diploma/B.Voc pathways, entrance exams, eligibility, and scholarships with verification labels.',
    points: ['Degree & Course Explorer', 'Entrance Exam Guidance', 'Scholarship Finder', 'Admission Prep Roadmap'],
    href: '/programs/school-career/degree-guidance',
    gradient: 'from-purple-600 to-fuchsia-600',
  },
];

export default function SchoolCareerLandingPage() {
  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-violet-200/80 bg-gradient-to-br from-violet-700 via-purple-600 to-indigo-700 p-6 text-white shadow-xl shadow-violet-500/15 sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" /> Program 01 · CareerTech AI OS
            </span>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              School Career Programs
            </h2>
            <p className="text-lg font-semibold text-violet-100">
              Discover Your Potential. Explore Your Future.
            </p>
            <p className="max-w-xl text-sm leading-relaxed text-violet-100/90 sm:text-base">
              An intelligent career discovery and academic guidance experience designed to help school students explore
              their interests, understand their strengths, and make informed educational decisions—safely connected with
              parents and counsellors.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/programs/school-career/student"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-extrabold text-violet-800 shadow-md transition hover:bg-violet-50"
              >
                Start Your Journey <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#grade-pathways"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                Explore Grade Programs
              </a>
            </div>
          </div>

          <div className="rounded-3xl bg-white/95 p-4 shadow-2xl">
            <img
              src="/assets/program-01-school.png"
              alt="School Career Programs — Grades 3-7, Grades 8-10, Grades 11-12"
              className="h-auto w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      </section>

      {/* Three Grade Pathway Cards */}
      <section id="grade-pathways" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-violet-700">Age-Appropriate Pathways</p>
            <h3 className="font-display text-2xl font-extrabold text-ink">Choose Your Educational Stage</h3>
          </div>
          <Link href="/programs/school-career/student" className="text-xs font-bold text-violet-700 hover:underline">
            Complete Student Onboarding →
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {PATHWAYS.map((p) => (
            <article
              key={p.title}
              className="flex flex-col justify-between rounded-3xl border border-violet-900/10 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                <span className={`inline-block rounded-full bg-gradient-to-r ${p.gradient} px-3 py-1 text-[11px] font-bold text-white`}>
                  {p.badge}
                </span>
                <h4 className="mt-4 font-display text-xl font-extrabold text-ink">{p.title}</h4>
                <p className="mt-0.5 text-xs font-bold text-violet-700">{p.subtitle}</p>
                <p className="mt-3 text-sm leading-relaxed text-mute">{p.description}</p>
                <ul className="mt-4 space-y-2">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600" />
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={p.href}
                className={`mt-6 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r ${p.gradient} px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95`}
              >
                Explore {p.title} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* Connected Workspaces */}
      <section className="space-y-4">
        <h3 className="font-display text-xl font-extrabold text-ink">Ecosystem Workspaces &amp; Child Safety</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/programs/school-career/guide" className="rounded-2xl border border-violet-900/10 bg-white p-5 hover:border-violet-400">
            <Bot className="h-6 w-6 text-violet-600" />
            <h4 className="mt-3 font-bold text-ink">AI Career Guide &amp; Sim Lab</h4>
            <p className="mt-1 text-xs text-mute">Age-aware conversational guidance &amp; interactive field simulations.</p>
          </Link>
          <Link href="/programs/school-career/parent" className="rounded-2xl border border-violet-900/10 bg-white p-5 hover:border-violet-400">
            <Users className="h-6 w-6 text-violet-600" />
            <h4 className="mt-3 font-bold text-ink">Parent Dashboard</h4>
            <p className="mt-1 text-xs text-mute">Consent controls, progress summary &amp; discussion notes.</p>
          </Link>
          <Link href="/programs/school-career/counsellor" className="rounded-2xl border border-violet-900/10 bg-white p-5 hover:border-violet-400">
            <HeartHandshake className="h-6 w-6 text-violet-600" />
            <h4 className="mt-3 font-bold text-ink">Counsellor Workspace</h4>
            <p className="mt-1 text-xs text-mute">Human review of student reports, notes &amp; follow-ups.</p>
          </Link>
          <Link href="/programs/school-career/school-admin" className="rounded-2xl border border-violet-900/10 bg-white p-5 hover:border-violet-400">
            <Building2 className="h-6 w-6 text-violet-600" />
            <h4 className="mt-3 font-bold text-ink">School Admin Portal</h4>
            <p className="mt-1 text-xs text-mute">Organization-isolated classes, enrollment &amp; consent overview.</p>
          </Link>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 text-xs text-violet-950">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-violet-700" />
          <p>
            <strong>Child Safety &amp; Responsible AI:</strong> Student profiles are private by default. Grades 3–7 require
            guardian consent. AI never diagnoses psychological traits, never pressures stream choices, and never fabricates
            exam dates or student marks.
          </p>
        </div>
      </section>
    </div>
  );
}
