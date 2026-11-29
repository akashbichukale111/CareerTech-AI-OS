'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Eye,
  FolderGit2,
  GitBranch,
  Globe,
  Palette,
  Plus,
  SearchCheck,
  Sparkles,
} from 'lucide-react';
import { visClient } from '@/modules/visibility/client';
import { toUserMessage } from '@/services/clarity';

export default function VisibilityDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await visClient.getDashboard();
      setData(res);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handlePublishToggle = async () => {
    if (!data?.portfolio) return;
    setBusy(true);
    try {
      if (data.portfolio.status === 'published') {
        await visClient.unpublishPortfolio();
        toast.success('Portfolio moved to Draft');
      } else {
        await visClient.publishPortfolio();
        toast.success('Portfolio published live!');
      }
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-3xl bg-teal-100/50" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white shadow-xs" />
          ))}
        </div>
      </div>
    );
  }

  const portfolio = data?.portfolio;
  const analytics = data?.analytics || { totalViews: 0, projectClicks: 0, socialClicks: 0, contactClicks: 0 };
  const seo = data?.seo;
  const recs: string[] = data?.recommendations || [];
  const engagement = (analytics.projectClicks || 0) + (analytics.socialClicks || 0) + (analytics.contactClicks || 0);

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-teal-500/20 bg-gradient-to-br from-teal-600 via-teal-500 to-emerald-500 p-6 text-white shadow-lg shadow-teal-500/15 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Globe className="h-3.5 w-3.5" /> Module 03 · Digital Visibility Engine
            </span>
            <h2 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">
              Welcome back, {data?.user?.displayName || 'Builder'}
            </h2>
            <p className="mt-1 text-sm text-teal-50">
              Target Role: <strong>{data?.user?.targetRole || 'Not set in Career Clarity yet'}</strong> · Profile
              Completeness: <strong>{data?.user?.profileCompletion ?? 0}%</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {portfolio ? (
              <>
                <span
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase ${
                    portfolio.status === 'published'
                      ? 'bg-white text-teal-700'
                      : 'bg-teal-900/40 text-white border border-white/30'
                  }`}
                >
                  {portfolio.status === 'published' ? 'Published Live' : 'Draft'}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handlePublishToggle}
                  className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-teal-700 shadow-sm hover:bg-teal-50 disabled:opacity-60"
                >
                  {portfolio.status === 'published' ? 'Unpublish' : 'Publish Portfolio'}
                </button>
                {portfolio.status === 'published' && (
                  <Link
                    href={`/portfolio/${portfolio.username}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/40 bg-teal-700/40 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700/60"
                  >
                    View Live <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
              </>
            ) : (
              <Link
                href="/visibility/builder"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-teal-700 shadow-sm hover:bg-teal-50"
              >
                <Plus className="h-4 w-4" /> Create Portfolio
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Metrics Grid (Real measured metrics only, 0/empty when none) */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-teal-900/10 bg-white p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-mute">Portfolio Completion</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-teal-600">{data?.portfolioCompletion ?? 0}%</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-teal-100">
            <div className="h-full rounded-full bg-teal-500 transition-all" style={{ width: `${data?.portfolioCompletion ?? 0}%` }} />
          </div>
        </div>

        <div className="rounded-2xl border border-teal-900/10 bg-white p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-mute">Projects & Skills</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-ink">
            {portfolio?.projects?.length ?? 0} <span className="text-base font-semibold text-mute">projects</span>
          </p>
          <p className="mt-1 text-xs text-mute">{portfolio?.skills?.length ?? 0} verified skills displayed</p>
        </div>

        <div className="rounded-2xl border border-teal-900/10 bg-white p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-mute">Real Profile Views</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-ink">{analytics.totalViews}</p>
          <p className="mt-1 text-xs text-mute">{engagement} measured click events</p>
        </div>

        <div className="rounded-2xl border border-teal-900/10 bg-white p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-mute">SEO Readiness</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-teal-600">
            {seo ? `${seo.score}/100` : 'Not Run'}
          </p>
          <p className="mt-1 text-xs text-mute">
            {seo ? 'Latest audit stored' : 'Run SEO Optimizer to audit'}
          </p>
        </div>
      </section>

      {/* 8 Quick Actions */}
      <section className="space-y-3">
        <h3 className="font-display text-lg font-extrabold text-ink">Quick Actions</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/visibility/builder" className="flex items-center gap-3 rounded-2xl border border-teal-900/10 bg-white p-4 hover:border-teal-500/40 hover:shadow-sm">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-600"><Globe className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-ink">{portfolio ? 'Edit Portfolio' : 'Create Portfolio'}</p>
              <p className="text-xs text-mute">Guided 7-step builder</p>
            </div>
          </Link>

          <Link href="/visibility/projects" className="flex items-center gap-3 rounded-2xl border border-teal-900/10 bg-white p-4 hover:border-teal-500/40 hover:shadow-sm">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-600"><FolderGit2 className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-ink">Add Project</p>
              <p className="text-xs text-mute">Showcase + AI case study</p>
            </div>
          </Link>

          <Link href="/visibility/github" className="flex items-center gap-3 rounded-2xl border border-teal-900/10 bg-white p-4 hover:border-teal-500/40 hover:shadow-sm">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-600"><GitBranch className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-ink">Import GitHub Project</p>
              <p className="text-xs text-mute">Pull public repo metadata</p>
            </div>
          </Link>

          <Link href="/visibility/branding" className="flex items-center gap-3 rounded-2xl border border-teal-900/10 bg-white p-4 hover:border-teal-500/40 hover:shadow-sm">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-600"><Sparkles className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-ink">Generate Bio & Brand</p>
              <p className="text-xs text-mute">Review before applying</p>
            </div>
          </Link>

          <Link href="/visibility/builder?step=7" className="flex items-center gap-3 rounded-2xl border border-teal-900/10 bg-white p-4 hover:border-teal-500/40 hover:shadow-sm">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-600"><Palette className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-ink">Customize Website</p>
              <p className="text-xs text-mute">6 themes & section layout</p>
            </div>
          </Link>

          <Link href="/visibility/builder?preview=1" className="flex items-center gap-3 rounded-2xl border border-teal-900/10 bg-white p-4 hover:border-teal-500/40 hover:shadow-sm">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-600"><Eye className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-ink">Preview Portfolio</p>
              <p className="text-xs text-mute">Desktop & mobile preview</p>
            </div>
          </Link>

          <Link href="/visibility/seo" className="flex items-center gap-3 rounded-2xl border border-teal-900/10 bg-white p-4 hover:border-teal-500/40 hover:shadow-sm">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-600"><SearchCheck className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-ink">SEO Optimizer</p>
              <p className="text-xs text-mute">Keywords & social preview</p>
            </div>
          </Link>

          <Link href="/visibility/analytics" className="flex items-center gap-3 rounded-2xl border border-teal-900/10 bg-white p-4 hover:border-teal-500/40 hover:shadow-sm">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-600"><BarChart3 className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-ink">Real Analytics</p>
              <p className="text-xs text-mute">Views & link clicks</p>
            </div>
          </Link>
        </div>
      </section>

      {/* AI Recommendations */}
      <section className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-extrabold text-ink">AI Visibility Recommendations</h3>
          <Link href="/visibility/advisor" className="text-xs font-bold text-teal-600 hover:underline">
            Open Full Advisor →
          </Link>
        </div>
        {recs.length === 0 ? (
          <p className="mt-3 text-sm text-mute">Your portfolio covers the core visibility signals. Keep shipping projects!</p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {recs.map((rec: any, idx: number) => (
              <li key={idx} className="flex items-start justify-between gap-3 rounded-2xl bg-teal-50/60 p-3.5 text-sm text-ink">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div>
                    {typeof rec === 'string' ? (
                      <span>{rec}</span>
                    ) : (
                      <>
                        <p className="font-bold text-ink">{rec.issue}</p>
                        {rec.why && <p className="text-xs text-mute mt-0.5">{rec.why}</p>}
                        {rec.suggestion && <p className="text-xs font-medium text-teal-800 mt-1">{rec.suggestion}</p>}
                      </>
                    )}
                  </div>
                </div>
                {typeof rec === 'object' && rec?.actionHref && (
                  <Link href={rec.actionHref} className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-teal-700 border border-teal-200 hover:bg-teal-50">
                    Fix →
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
