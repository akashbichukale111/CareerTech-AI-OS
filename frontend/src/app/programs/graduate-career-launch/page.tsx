'use client';

import Link from 'next/link';
import { ArrowRight, Briefcase, Compass, FileText, Globe, Rocket, Sparkles, Target } from 'lucide-react';

const STAGES = [
  '1. Discover',
  '2. Assess',
  '3. Build',
  '4. Position',
  '5. Prepare',
  '6. Apply',
  '7. Grow',
];

export default function GraduateLaunchLandingPage() {
  return (
    <div className="space-y-10">
      <section className="overflow-hidden rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-700 via-purple-700 to-orange-500 p-6 text-white shadow-xl sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
              <Rocket className="h-3.5 w-3.5" /> Program 02 · CareerTech AI OS
            </span>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              Graduate Career Launch
            </h2>
            <p className="text-lg font-semibold text-orange-100">
              Bridge the Campus-to-Corporate Gap.
            </p>
            <p className="max-w-xl text-sm leading-relaxed text-violet-100 sm:text-base">
              Build Skills. Become Job-Ready. Prepare for Opportunities. Launch Your Career. An intelligent graduate
              employability platform connecting Career Clarity, Professional Positioning, and Digital Visibility.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/programs/graduate-career-launch/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-extrabold text-violet-900 shadow-md hover:bg-orange-50"
              >
                Start My Career Launch <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/programs/graduate-career-launch/readiness"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white hover:bg-white/20"
              >
                Explore Program
              </Link>
            </div>
          </div>

          <div className="rounded-3xl bg-white/95 p-4 shadow-2xl">
            <img
              src="/assets/program-02-graduate.png"
              alt="Graduate Career Launch — Employability & Job Readiness"
              className="h-auto w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-orange-600">7-Stage Career Launch Journey</p>
        <div className="flex flex-wrap gap-2">
          {STAGES.map((st) => (
            <span key={st} className="rounded-full border border-violet-200 bg-white px-4 py-2 text-xs font-bold text-ink shadow-xs">
              {st}
            </span>
          ))}
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/programs/graduate-career-launch/readiness" className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs hover:border-orange-400">
          <Target className="h-6 w-6 text-violet-700" />
          <h3 className="mt-3 font-bold text-ink">Readiness &amp; Skill Gaps</h3>
          <p className="mt-1 text-xs text-mute">Transparent employability score + role skill gap analysis.</p>
        </Link>

        <Link href="/positioning/resumes" className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs hover:border-orange-400">
          <FileText className="h-6 w-6 text-orange-600" />
          <h3 className="mt-3 font-bold text-ink">Resume &amp; ATS (M02)</h3>
          <p className="mt-1 text-xs text-mute">Reuse Professional Positioning Engine for resumes, ATS &amp; cover letters.</p>
        </Link>

        <Link href="/programs/graduate-career-launch/practice" className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs hover:border-orange-400">
          <Briefcase className="h-6 w-6 text-violet-700" />
          <h3 className="mt-3 font-bold text-ink">Aptitude &amp; Interview Lab</h3>
          <p className="mt-1 text-xs text-mute">Timed aptitude, communication practice &amp; M02 Mock Interview Coach.</p>
        </Link>

        <Link href="/visibility/builder" className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs hover:border-orange-400">
          <Globe className="h-6 w-6 text-teal-600" />
          <h3 className="mt-3 font-bold text-ink">Portfolio Showcase (M03)</h3>
          <p className="mt-1 text-xs text-mute">Publish verified projects &amp; GitHub insights via Digital Visibility.</p>
        </Link>
      </section>
    </div>
  );
}
