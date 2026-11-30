'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { incubatorsApi, type IncubatorDashboard } from '@/modules/incubators/client';

export default function IncubatorFundingPage() {
  const [dash, setDash] = useState<IncubatorDashboard | null>(null);
  const [sections, setSections] = useState<string[]>([]);
  const [defs, setDefs] = useState<Record<string, string>>({});

  useEffect(() => {
    void (async () => {
      const cat = await incubatorsApi.catalog();
      setSections(cat.pitchDeckSections);
      setDefs(cat.metricDefinitions);
      const id = window.localStorage.getItem('inc.active_id');
      if (id) setDash(await incubatorsApi.dashboard(id));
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
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Select or register an incubator in Admin &amp; Setup first.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-teal-900/10 bg-white p-5 shadow-xs">
        <div>
          <h2 className="font-display text-lg font-extrabold text-ink">{dash.incubator.name} — Funding Readiness &amp; Reports</h2>
          <p className="text-xs text-mute">13-Section Investor Pitch Framework &amp; verified cohort reporting.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void downloadFile(incubatorsApi.exportPdfUrl(dash.incubator.id), `${dash.incubator.slug}-report.pdf`)}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" aria-hidden /> Export Cohort PDF
          </button>
          <button
            type="button"
            onClick={() => void downloadFile(incubatorsApi.exportCsvUrl(dash.incubator.id), `${dash.incubator.slug}-report.csv`)}
            className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
          >
            <Download className="h-4 w-4" aria-hidden /> Export Cohort CSV
          </button>
        </div>
      </div>

      <section className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs">
        <h3 className="font-display text-base font-extrabold text-ink">13-Section Investor Pitch Deck Framework</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {sections.map((s, idx) => (
            <span key={s} className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              {idx + 1}. {s}
            </span>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs">
        <h3 className="font-display text-base font-extrabold text-ink">Transparent Metric Definitions</h3>
        <dl className="mt-3 grid gap-3 md:grid-cols-2">
          {Object.entries(defs).map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-teal-50/50 p-3.5">
              <dt className="text-xs font-bold text-teal-900">{k}</dt>
              <dd className="mt-1 text-xs text-mute">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
