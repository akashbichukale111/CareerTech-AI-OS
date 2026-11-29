'use client';

import Link from 'next/link';
import { ArrowRight, Crown, Lightbulb, Presentation, Rocket, TrendingUp } from 'lucide-react';

export default function FounderGrowthLandingPage() {
  return (
    <div className="space-y-10">
      <section className="overflow-hidden rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-800 via-purple-700 to-orange-500 p-6 text-white shadow-xl sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
              <Rocket className="h-3.5 w-3.5" /> Program 03 · CareerTech AI OS
            </span>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              Professional &amp; Founder Growth
            </h2>
            <p className="text-lg font-semibold text-orange-100">
              Transform Your Career. Strengthen Your Leadership. Build Your Venture.
            </p>
            <p className="max-w-xl text-sm leading-relaxed text-violet-100 sm:text-base">
              Intelligent career transition, leadership development, professional growth, and founder clarity — in one
              connected platform for working professionals, CXOs, and startup founders.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/programs/professional-founder-growth/dashboard" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-extrabold text-violet-900 shadow-md hover:bg-orange-50">
                Start Your Growth Journey <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/programs/professional-founder-growth/venture-lab" className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white hover:bg-white/20">
                Explore Programs
              </Link>
            </div>
          </div>

          <div className="rounded-3xl bg-white/95 p-4 shadow-2xl">
            <img
              src="/assets/program-03-professional-founder.png"
              alt="Professional & Founder Growth"
              className="h-auto w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/programs/professional-founder-growth/transition" className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs hover:border-orange-400">
          <TrendingUp className="h-6 w-6 text-violet-700" />
          <h3 className="mt-3 font-bold text-ink">Career Transition</h3>
          <p className="mt-1 text-xs text-mute">Transferable skills, role comparison &amp; explainable transition reports.</p>
        </Link>
        <Link href="/programs/professional-founder-growth/leadership" className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs hover:border-orange-400">
          <Crown className="h-6 w-6 text-orange-600" />
          <h3 className="mt-3 font-bold text-ink">Leadership Simulation Lab</h3>
          <p className="mt-1 text-xs text-mute">Executive conflict, uncertainty &amp; delegation decision scenarios.</p>
        </Link>
        <Link href="/programs/professional-founder-growth/venture-lab" className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs hover:border-orange-400">
          <Lightbulb className="h-6 w-6 text-violet-700" />
          <h3 className="mt-3 font-bold text-ink">Venture Development Lab</h3>
          <p className="mt-1 text-xs text-mute">Startup ideas, customer personas, Business Model Canvas &amp; MVP plan.</p>
        </Link>
        <Link href="/programs/professional-founder-growth/pitch-incubators" className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs hover:border-orange-400">
          <Presentation className="h-6 w-6 text-orange-600" />
          <h3 className="mt-3 font-bold text-ink">Pitch &amp; Incubators</h3>
          <p className="mt-1 text-xs text-mute">12-section pitch builder, investor checklist &amp; verified incubators.</p>
        </Link>
      </section>
    </div>
  );
}
