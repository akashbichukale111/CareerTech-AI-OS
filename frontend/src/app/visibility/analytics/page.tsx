'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BarChart3 } from 'lucide-react';
import { visClient } from '@/modules/visibility/client';
import { toUserMessage } from '@/services/clarity';

export default function PortfolioAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    visClient
      .getAnalytics()
      .then(setData)
      .catch((err) => toast.error(toUserMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-48 animate-pulse rounded-3xl bg-white" />;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-teal-600" />
          <h2 className="font-display text-lg font-extrabold text-ink">Real Portfolio Analytics</h2>
        </div>
        <p className="mt-1 text-sm text-mute">
          Only real measured views and click events from your public portfolio URL are recorded here. Zero synthetic numbers.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-mute">Total Views</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-teal-600">{data?.totalViews ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-mute">Project Clicks</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-ink">{data?.projectClicks ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-mute">Social Clicks</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-ink">{data?.socialClicks ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-mute">Contact Clicks</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-ink">{data?.contactClicks ?? 0}</p>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <h3 className="font-display text-base font-extrabold text-ink">Recent Measured Events</h3>
        {(data?.recentEvents || []).length === 0 ? (
          <p className="mt-3 text-sm text-mute">
            No public events recorded yet. Publish your portfolio and share your `/portfolio/[username]` link to start tracking real visits.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {data.recentEvents.map((ev: any) => (
              <li key={ev.id} className="flex items-center justify-between py-2.5">
                <span className="font-semibold text-ink">
                  {ev.eventType} {ev.targetLabel ? `· ${ev.targetLabel}` : ''}
                </span>
                <span className="text-xs text-mute">{new Date(ev.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
