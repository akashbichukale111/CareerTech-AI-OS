'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Award, Briefcase, CheckSquare, FileSearch, FileText, Linkedin, MessageSquareCode, Sparkles } from 'lucide-react';
import { PositioningShell } from '@/modules/positioning/PositioningShell';
import { posClient } from '@/modules/positioning/client';
import { Card } from '@/components/clarity/ui/Card';
import { ProgressBar } from '@/components/clarity/ui/ProgressBar';
import { LoadingSkeleton } from '@/components/clarity/States';

function DashboardInner() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    posClient
      .getDashboard()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton label="Loading Positioning Dashboard" />;
  if (!data) return <p className="text-sm text-mute">Sign in to view your Professional Positioning Dashboard.</p>;

  const { user, stats, readiness, recentApplications } = data;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-orange-500 via-orange-400 to-amber-400 p-6 text-white shadow-lg shadow-orange-500/20 sm:p-8">
        <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
          Module 02 · Professional Positioning Engine
        </span>
        <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">
          Welcome back, {user.displayName}!
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-white/90">
          Target role: <strong>{user.targetRole || 'Not set yet'}</strong> · Synchronized with {user.skillsCount} skill(s) from your Career Clarity profile.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/positioning/resumes" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-orange-700 shadow-sm hover:bg-orange-50">
            <FileText className="h-4 w-4" aria-hidden /> Open Resume Builder
          </Link>
          <Link href="/positioning/copilot" className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/15 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/25">
            <Sparkles className="h-4 w-4" aria-hidden /> Ask Positioning Copilot
          </Link>
        </div>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Professional Readiness Overview</h2>
            <p className="text-xs text-mute">{readiness.summary}</p>
          </div>
          <span className="font-display text-2xl font-extrabold text-orange-600">{readiness.overall}%</span>
        </div>
        <div className="mt-3">
          <ProgressBar value={readiness.overall} max={100} label="Positioning readiness" />
        </div>
        {readiness.nextActions?.length > 0 && (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {readiness.nextActions.map((act: string, i: number) => (
              <li key={i} className="rounded-xl border border-orange-100 bg-orange-50/60 px-3.5 py-2 text-xs font-medium text-ink">
                • {act}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { href: '/positioning/resumes', icon: FileText, title: 'Resumes', val: `${stats.resumesCount} saved`, desc: 'Build, reorder sections, AI review & export PDF/DOCX' },
          { href: '/positioning/ats', icon: FileSearch, title: 'ATS Analysis', val: stats.latestAtsScore !== null ? `${stats.latestAtsScore}/100` : 'Not run', desc: 'Transparent structure & keyword rubric' },
          { href: '/positioning/jobs', icon: Briefcase, title: 'Job Matching', val: `${stats.jobMatchesCount} match(es)`, desc: 'Compare JDs against your shared skills' },
          { href: '/positioning/linkedin', icon: Linkedin, title: 'LinkedIn Optimizer', val: stats.linkedinApproved ? 'Approved' : `${stats.linkedinDraftsCount} draft(s)`, desc: 'Headline, About & branding narrative' },
          { href: '/positioning/interviews', icon: MessageSquareCode, title: 'Interview Coach', val: `${stats.completedInterviewsCount}/${stats.interviewsCount} done`, desc: 'HR, Technical, Behavioral & Resume mocks' },
          { href: '/positioning/applications', icon: CheckSquare, title: 'Applications', val: `${stats.applicationsCount} tracked`, desc: '8-stage pipeline & follow-up reminders' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="group block">
              <Card className="h-full p-5 transition hover:-translate-y-0.5 hover:border-orange-300">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-100 text-orange-600">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="text-xs font-bold text-orange-700">{item.val}</span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-ink group-hover:text-orange-700">{item.title}</h3>
                <p className="mt-1 text-xs text-mute">{item.desc}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-600">
                  Open <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </span>
              </Card>
            </Link>
          );
        })}
      </div>

      {recentApplications.length > 0 && (
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-ink">Recent Applications</h2>
          <div className="mt-3 space-y-2">
            {recentApplications.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50/40 px-4 py-2.5 text-sm">
                <span className="font-semibold text-ink">{a.jobRole} · <span className="text-mute">{a.companyName}</span></span>
                <span className="rounded-full bg-orange-100 px-3 py-0.5 text-xs font-bold uppercase text-orange-800">{a.stage}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export default function PositioningDashboardPage() {
  return (
    <PositioningShell>
      <DashboardInner />
    </PositioningShell>
  );
}
