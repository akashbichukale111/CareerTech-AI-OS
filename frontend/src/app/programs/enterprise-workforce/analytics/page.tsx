'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { enterpriseApi, type EnterpriseDashboard } from '@/modules/enterprise_workforce/client';

export default function EnterpriseAnalyticsPage() {
  const [dash, setDash] = useState<EnterpriseDashboard | null>(null);
  const [defs, setDefs] = useState<Record<string, string>>({});

  useEffect(() => {
    void (async () => {
      const cat = await enterpriseApi.catalog();
      setDefs(cat.metricDefinitions);
      const id = window.localStorage.getItem('ew.active_id');
      if (id) setDash(await enterpriseApi.dashboard(id));
    })().catch(() => {});
  }, []);

  async function downloadFile(urlEndpoint: string, filename: string) {
    if (!dash) return;
    try {
      const token = window.localStorage.getItem('clarity.access_token');
      const res = await fetch(urlEndpoint, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Permission denied or export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed');
    }
  }

  if (!dash) {
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Select or register an organization in Admin &amp; Setup first.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-orange-900/10 bg-white p-5 shadow-xs">
        <div>
          <h2 className="font-display text-lg font-extrabold text-ink">{dash.organization.name} — Workforce Analytics &amp; Reports</h2>
          <p className="text-xs text-mute">Verified vs. self-declared skill evidence with transparent metric definitions.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void downloadFile(enterpriseApi.exportPdfUrl(dash.organization.id), `${dash.organization.slug}-workforce-report.pdf`)}
            className="inline-flex items-center gap-2 rounded-2xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
          >
            <Download className="h-4 w-4" aria-hidden /> Export PDF Report
          </button>
          <button
            type="button"
            onClick={() => void downloadFile(enterpriseApi.exportCsvUrl(dash.organization.id), `${dash.organization.slug}-workforce-report.csv`)}
            className="inline-flex items-center gap-2 rounded-2xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-700"
          >
            <Download className="h-4 w-4" aria-hidden /> Export CSV Report
          </button>
        </div>
      </div>

      <section className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs">
        <h3 className="font-display text-base font-extrabold text-ink">Transparent Workforce Metric Definitions</h3>
        <dl className="mt-3 grid gap-3 md:grid-cols-2">
          {Object.entries(defs).map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-orange-50/50 p-3.5">
              <dt className="text-xs font-bold text-orange-900">{k}</dt>
              <dd className="mt-1 text-xs text-mute">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
