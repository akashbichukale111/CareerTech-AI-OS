'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, TrendingUp } from 'lucide-react';
import { growthClient } from '@/modules/founder_growth/client';
import { toUserMessage } from '@/services/clarity';

export default function CareerTransitionPage() {
  const [targetRole, setTargetRole] = useState('Product Management');
  const [report, setReport] = useState<any>(null);

  const analyze = async () => {
    try {
      const res = await growthClient.analyzeTransition(targetRole);
      setReport(res);
      toast.success('Career Transition Report generated!');
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-violet-700" />
          <h2 className="font-display text-lg font-extrabold text-ink">Career Transition Intelligence</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <select value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="rounded-xl border px-3 py-2 text-sm">
            <option>Product Management</option>
            <option>Engineering Manager</option>
            <option>AI / ML Architect</option>
            <option>Startup Founder</option>
          </select>
          <button type="button" onClick={analyze} className="rounded-xl bg-gradient-to-r from-violet-700 to-orange-500 px-5 py-2 text-xs font-bold text-white">
            Analyze Transition
          </button>
        </div>
      </section>

      {report && (
        <section className="rounded-3xl border border-violet-200 bg-white p-6 shadow-xs space-y-4">
          <h3 className="font-bold text-ink">{report.currentRole} → {report.targetRole}</h3>
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">{report.assumptionsNote}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-emerald-50/60 p-4">
              <p className="text-xs font-bold uppercase text-emerald-800">Transferable Skills</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(report.transferableSkills || []).length === 0 ? <span className="text-xs text-mute">Add skills in Growth Dashboard</span> : report.transferableSkills.map((s: string) => <span key={s} className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-emerald-800">{s}</span>)}
              </div>
            </div>
            <div className="rounded-2xl bg-rose-50/60 p-4">
              <p className="text-xs font-bold uppercase text-rose-800">Missing Capabilities</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(report.missingCapabilities || []).map((s: string) => <span key={s} className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-rose-800">{s}</span>)}
              </div>
            </div>
          </div>
          <ul className="space-y-1.5 text-xs text-ink">
            {(report.roadmap || []).map((r: string, i: number) => <li key={i} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-violet-600" /> {r}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
