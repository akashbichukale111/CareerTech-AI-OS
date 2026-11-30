'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { institutionsApi, type InstitutionDashboard } from '@/modules/institutions/client';

export default function InstitutionAnalyticsPage() {
  const [dash, setDash] = useState<InstitutionDashboard | null>(null);
  const [defs, setDefs] = useState<Record<string, string>>({});

  useEffect(() => {
    void (async () => {
      const cat = await institutionsApi.catalog();
      setDefs(cat.metricDefinitions);
      const id = window.localStorage.getItem('inst.active_id');
      if (id) setDash(await institutionsApi.dashboard(id));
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
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Select or register an institution in Admin &amp; Setup first.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-blue-900/10 bg-white p-5 shadow-xs">
        <div>
          <h2 className="font-display text-lg font-extrabold text-ink">{dash.institution.name} — Analytics &amp; Reports</h2>
          <p className="text-xs text-mute">Verified database metrics with transparent definitions and group-size privacy safeguards.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void downloadFile(institutionsApi.exportPdfUrl(dash.institution.id), `${dash.institution.slug}-report.pdf`)}
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-800"
          >
            <Download className="h-4 w-4" aria-hidden /> Export PDF Report
          </button>
          <button
            type="button"
            onClick={() => void downloadFile(institutionsApi.exportCsvUrl(dash.institution.id), `${dash.institution.slug}-report.csv`)}
            className="inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Download className="h-4 w-4" aria-hidden /> Export CSV Report
          </button>
        </div>
      </div>

      <section className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs">
        <h3 className="font-display text-base font-extrabold text-ink">Department Comparison</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-mute">
              <tr>
                <th className="py-2 pr-4">Department</th>
                <th className="py-2 pr-4">Students</th>
                <th className="py-2 pr-4">Avg Readiness</th>
                <th className="py-2">Job-Ready Students</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dash.departmentAnalytics.map((d) => (
                <tr key={d.departmentId}>
                  <td className="py-2.5 pr-4 font-semibold text-ink">{d.name}</td>
                  <td className="py-2.5 pr-4">{d.studentCount}</td>
                  <td className="py-2.5 pr-4">{d.privacySuppressed ? 'Suppressed (<3)' : `${d.avgReadiness ?? 0}%`}</td>
                  <td className="py-2.5">{d.privacySuppressed ? 'Suppressed (<3)' : (d.jobReadyCount ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs">
        <h3 className="font-display text-base font-extrabold text-ink">Transparent Metric Definitions</h3>
        <dl className="mt-3 grid gap-3 md:grid-cols-2">
          {Object.entries(defs).map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-blue-50/50 p-3.5">
              <dt className="text-xs font-bold text-blue-900">{k}</dt>
              <dd className="mt-1 text-xs text-mute">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
