'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Crown } from 'lucide-react';
import { growthClient } from '@/modules/founder_growth/client';
import { toUserMessage } from '@/services/clarity';

export default function LeadershipLabPage() {
  const [scenarios, setScenarios] = useState<any[]>([]);
  const [reasonings, setReasonings] = useState<Record<string, string>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});

  useEffect(() => {
    growthClient.getCatalog().then((c) => setScenarios(c.leadershipScenarios || [])).catch(() => undefined);
  }, []);

  const submit = async (scenarioKey: string, selectedOptionId: string) => {
    try {
      const res = await growthClient.runLeadership({ scenarioKey, selectedOptionId, reasoning: reasonings[scenarioKey] || '' });
      setFeedbacks((prev) => ({ ...prev, [scenarioKey]: res.feedback }));
      toast.success('Leadership decision evaluated!');
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-violet-800 to-purple-700 p-6 text-white">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
          <Crown className="h-3.5 w-3.5" /> Executive &amp; Leadership Simulation Lab
        </span>
        <h2 className="mt-2 font-display text-2xl font-extrabold">Decision-Making Under Real Scenarios</h2>
        <p className="mt-1 text-xs text-violet-100">Reflective leadership scenarios—never presented as a definitive psychological label.</p>
      </section>

      <div className="space-y-5">
        {scenarios.map((sc) => (
          <article key={sc.key} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-3">
            <span className="rounded-full bg-violet-50 px-3 py-0.5 text-xs font-bold text-violet-700">{sc.competency}</span>
            <h3 className="font-display text-lg font-extrabold text-ink">{sc.title}</h3>
            <p className="text-sm text-mute">{sc.context}</p>
            <input
              value={reasonings[sc.key] || ''}
              onChange={(e) => setReasonings({ ...reasonings, [sc.key]: e.target.value })}
              placeholder="Optional: Capture your reasoning before choosing..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <div className="space-y-2">
              {sc.options.map((opt: any) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => submit(sc.key, opt.id)}
                  className="w-full rounded-2xl border border-violet-200 bg-violet-50/40 px-4 py-3 text-left text-xs font-semibold text-ink hover:bg-violet-50"
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {feedbacks[sc.key] && <p className="rounded-2xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-900">{feedbacks[sc.key]}</p>}
          </article>
        ))}
      </div>
    </div>
  );
}
