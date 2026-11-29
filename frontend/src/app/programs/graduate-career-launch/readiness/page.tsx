'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Loader2, Target } from 'lucide-react';
import { gradClient } from '@/modules/graduate_launch/client';
import { toUserMessage } from '@/services/clarity';

export default function GraduateReadinessPage() {
  const [role, setRole] = useState('Software Developer');
  const [techRating, setTechRating] = useState(3);
  const [commRating, setCommRating] = useState(3);
  const [assessment, setAssessment] = useState<any>(null);
  const [gap, setGap] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const loadGap = async (r: string) => {
    try {
      const g = await gradClient.getSkillGap(r);
      setGap(g);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    gradClient.getDashboard().then((d) => {
      const r = d?.graduate?.targetRole || 'Software Developer';
      setRole(r);
      if (d?.latestAssessment) setAssessment(d.latestAssessment);
      void loadGap(r);
    }).catch(() => undefined);
  }, []);

  const handleAssess = async () => {
    setBusy(true);
    try {
      const res = await gradClient.assess({ targetRole: role, selfRatings: { technical: techRating, communication: commRating } });
      setAssessment(res);
      await loadGap(role);
      toast.success('Employability readiness evaluated!');
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-orange-600" />
          <h2 className="font-display text-lg font-extrabold text-ink">Employability Readiness &amp; Skill Gap Intelligence</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-xs font-bold text-mute">
            Target Role
            <select value={role} onChange={(e) => { setRole(e.target.value); void loadGap(e.target.value); }} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink">
              <option>Software Developer</option>
              <option>Python Developer</option>
              <option>AI / ML Engineer</option>
              <option>Data Analyst</option>
              <option>Business Analyst</option>
              <option>Product Management</option>
              <option>UX / UI Design</option>
            </select>
          </label>
          <label className="text-xs font-bold text-mute">
            Technical Confidence (1–5)
            <input type="number" min={1} max={5} value={techRating} onChange={(e) => setTechRating(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs font-bold text-mute">
            Communication Confidence (1–5)
            <input type="number" min={1} max={5} value={commRating} onChange={(e) => setCommRating(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
        </div>

        <button type="button" disabled={busy} onClick={handleAssess} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-orange-500 px-5 py-2.5 text-xs font-bold text-white">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Evaluate Readiness
        </button>
      </section>

      {assessment && (
        <section className="rounded-3xl border border-violet-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-extrabold text-ink">Readiness Overview — {assessment.targetRole}</h3>
            <span className="rounded-full bg-violet-100 px-4 py-1 text-base font-extrabold text-violet-900">{assessment.overallScore}%</span>
          </div>
          <p className="text-xs text-amber-800 bg-amber-50 rounded-xl p-2.5">{assessment.disclaimer || 'Guidance indicator only, not a hiring probability.'}</p>

          <div className="grid gap-3 sm:grid-cols-3">
            {Object.entries(assessment.dimensions || {}).map(([k, v]: any) => (
              <div key={k} className="rounded-2xl bg-violet-50/60 p-3.5">
                <p className="text-xs font-bold capitalize text-mute">{k.replace(/([A-Z])/g, ' $1')}</p>
                <p className="mt-1 font-display text-xl font-extrabold text-ink">{v}%</p>
              </div>
            ))}
          </div>

          <ul className="space-y-1.5 text-xs text-ink">
            {(assessment.nextActions || []).map((a: string, i: number) => (
              <li key={i} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-orange-600" /> {a}</li>
            ))}
          </ul>
        </section>
      )}

      {gap && (
        <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
          <h3 className="font-display text-lg font-extrabold text-ink">Skill Gap Breakdown ({gap.targetRole})</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(gap.skills || []).map((s: any) => (
              <div key={s.skill} className="rounded-2xl border border-slate-200 p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm text-ink">{s.skill}</p>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    s.evidenceType === 'project_evidenced'
                      ? 'bg-emerald-100 text-emerald-800'
                      : s.evidenceType === 'self_declared'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                  }`}>
                    {s.evidenceType.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-mute">Priority: {s.priority}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
