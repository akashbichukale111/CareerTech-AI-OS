'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Loader2, SearchCheck } from 'lucide-react';
import { visClient } from '@/modules/visibility/client';
import { toUserMessage } from '@/services/clarity';

export default function SeoOptimizerPage() {
  const [seo, setSeo] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const handleAnalyze = async () => {
    setBusy(true);
    try {
      const res = await visClient.analyzeSeo();
      setSeo(res);
      toast.success(`SEO audit complete: ${res.score}/100`);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <SearchCheck className="h-5 w-5 text-teal-600" />
            <h2 className="font-display text-lg font-extrabold text-ink">SEO & Social Preview Optimizer</h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleAnalyze}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Run SEO Audit
          </button>
        </div>
        <p className="text-sm text-mute">
          Evaluates your live portfolio title, meta description, skill keywords, and social OpenGraph card readiness.
        </p>
      </div>

      {seo && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-teal-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-mute">SEO Readiness Score</p>
              <p className="mt-2 font-display text-4xl font-extrabold text-teal-600">{seo.score}/100</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
              <p className="text-xs font-bold uppercase text-mute">Social Share / Search Preview</p>
              <p className="mt-2 font-bold text-blue-700">{seo.metaTitle}</p>
              <p className="text-xs text-emerald-700">careertech.ai/portfolio/...</p>
              <p className="mt-1 text-sm text-slate-600">{seo.metaDescription}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
            <h3 className="text-sm font-bold text-ink">Target Keywords</h3>
            <div className="flex flex-wrap gap-2">
              {(seo.keywords || []).map((k: string) => (
                <span key={k} className="rounded-xl bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">{k}</span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
            <h3 className="text-sm font-bold text-ink">Actionable Recommendations</h3>
            <ul className="space-y-2">
              {(seo.recommendations || []).map((r: string, i: number) => (
                <li key={i} className="flex items-start gap-2 text-sm text-ink">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" /> {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
