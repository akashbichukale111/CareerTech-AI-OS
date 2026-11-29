'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Sparkles, Star } from 'lucide-react';
import { schoolClient } from '@/modules/school_career/client';
import { toUserMessage } from '@/services/clarity';

export default function PotentialDiscoveryPage() {
  const [catalog, setCatalog] = useState<any>(null);
  const [dash, setDash] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = async () => {
    try {
      const [c, d] = await Promise.all([schoolClient.getCatalog(), schoolClient.getDashboard()]);
      setCatalog(c);
      setDash(d);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (activityKey: string, selectedOptionId: string) => {
    setBusyKey(activityKey);
    try {
      const res = await schoolClient.submitActivity({
        activityKey,
        selectedOptionId,
        reflectionNote: notes[activityKey] || '',
      });
      toast.success(res.encouragement);
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) return <div className="h-56 animate-pulse rounded-3xl bg-white" />;

  const completed = new Set((dash?.activities || []).map((a: any) => a.activityKey));
  const pot = dash?.potentialProfile;

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-500 p-6 text-white shadow-lg">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
          <Star className="h-3.5 w-3.5" /> Grades 3–7 · Potential Discovery
        </span>
        <h2 className="mt-2 font-display text-2xl font-extrabold">Playful Curiosity &amp; Strength Explorer</h2>
        <p className="mt-1 text-sm text-violet-50">
          No tests, no pressure, and no permanent career labels! Pick what feels most fun and discover your natural strengths.
        </p>
        {pot && (
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-bold">
            <span className="rounded-full bg-white/20 px-3 py-1">Progress: {pot.discoveryProgress}%</span>
            <span className="rounded-full bg-white/20 px-3 py-1">
              Activities Done: {pot.completedActivitiesCount}/{pot.totalActivities}
            </span>
          </div>
        )}
      </section>

      {!dash?.student && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Please complete <Link href="/programs/school-career/student" className="font-bold underline">Student Onboarding</Link> with guardian consent first to save your discovery activities.
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {(catalog?.activities || []).map((act: any) => {
          const isDone = completed.has(act.key);
          return (
            <article key={act.key} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700">
                    {act.category} · {act.duration}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-extrabold text-ink">{act.title}</h3>
                </div>
                {isDone && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Done
                  </span>
                )}
              </div>

              <p className="text-sm font-medium text-ink/90">{act.prompt}</p>

              <div className="space-y-2">
                {act.options.map((opt: any) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={busyKey === act.key || !dash?.student}
                    onClick={() => submit(act.key, opt.id)}
                    className="flex w-full items-center justify-between rounded-2xl border border-violet-200/80 bg-violet-50/40 px-4 py-3 text-left text-xs font-semibold text-ink transition hover:border-violet-500 hover:bg-violet-50 disabled:opacity-50"
                  >
                    <span>{opt.label}</span>
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                  </button>
                ))}
              </div>

              <input
                value={notes[act.key] || ''}
                onChange={(e) => setNotes({ ...notes, [act.key]: e.target.value })}
                placeholder="Optional: Write your own idea or note..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </article>
          );
        })}
      </div>
    </div>
  );
}
