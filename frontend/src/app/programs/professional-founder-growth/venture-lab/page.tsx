'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Lightbulb, Plus } from 'lucide-react';
import { growthClient } from '@/modules/founder_growth/client';
import { toUserMessage } from '@/services/clarity';

export default function VentureLabPage() {
  const [ideas, setIdeas] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [problem, setProblem] = useState('');
  const [customer, setCustomer] = useState('');
  const [valueProp, setValueProp] = useState('');
  const [bmcInputs, setBmcInputs] = useState<Record<string, { revenue: string; channels: string; mvp: string }>>({});

  const load = async () => {
    try {
      const d = await growthClient.getDashboard();
      setIdeas(d.ideas || []);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    void load();
  }, []);

  const createIdea = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await growthClient.createIdea({ title, problemStatement: problem, targetCustomer: customer, valueProposition: valueProp });
      setTitle(''); setProblem(''); setCustomer(''); setValueProp('');
      toast.success('Startup idea saved to your private Venture Lab!');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createIdea} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-orange-600" />
          <h2 className="font-display text-lg font-extrabold text-ink">Founder Clarity &amp; Venture Development Lab</h2>
        </div>
        <p className="text-xs text-mute">Private startup workspace. Keep verified evidence separate from unvalidated assumptions.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Startup Idea Name" className="rounded-xl border px-3 py-2 text-sm" />
          <input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Target Customer Segment" className="rounded-xl border px-3 py-2 text-sm" />
        </div>
        <input value={problem} onChange={(e) => setProblem(e.target.value)} placeholder="Problem Statement" className="w-full rounded-xl border px-3 py-2 text-sm" />
        <input value={valueProp} onChange={(e) => setValueProp(e.target.value)} placeholder="Value Proposition" className="w-full rounded-xl border px-3 py-2 text-sm" />
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-700 to-orange-500 px-5 py-2 text-xs font-bold text-white">
          <Plus className="h-4 w-4" /> Save Startup Idea
        </button>
      </form>

      <div className="space-y-4">
        {ideas.map((idea) => {
          const cur = bmcInputs[idea.id] || {
            revenue: idea.businessModel?.revenueModel || '',
            channels: idea.businessModel?.channels || '',
            mvp: (idea.mvpPlan?.coreFeatures || []).join(', '),
          };
          return (
            <article key={idea.id} className="rounded-3xl border border-violet-200 bg-white p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-extrabold text-ink">{idea.title}</h3>
                <span className="rounded-full bg-orange-100 px-3 py-0.5 text-xs font-bold uppercase text-orange-800">{idea.stage}</span>
              </div>
              <p className="text-xs text-mute"><strong>Problem:</strong> {idea.problemStatement} · <strong>Customer:</strong> {idea.targetCustomer}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  value={cur.revenue}
                  onChange={(e) => setBmcInputs({ ...bmcInputs, [idea.id]: { ...cur, revenue: e.target.value } })}
                  placeholder="BMC: Revenue Model (Assumption)"
                  className="rounded-xl border px-3 py-2 text-xs"
                />
                <input
                  value={cur.channels}
                  onChange={(e) => setBmcInputs({ ...bmcInputs, [idea.id]: { ...cur, channels: e.target.value } })}
                  placeholder="GTM: Distribution Channels"
                  className="rounded-xl border px-3 py-2 text-xs"
                />
                <input
                  value={cur.mvp}
                  onChange={(e) => setBmcInputs({ ...bmcInputs, [idea.id]: { ...cur, mvp: e.target.value } })}
                  placeholder="MVP Core Features (comma separated)"
                  className="rounded-xl border px-3 py-2 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  await growthClient.updateIdea(idea.id, {
                    stage: 'validating',
                    businessModel: { revenueModel: cur.revenue, channels: cur.channels },
                    mvpPlan: { coreFeatures: cur.mvp.split(',').map((s) => s.trim()).filter(Boolean) },
                  });
                  toast.success('Business Model & MVP Plan saved!');
                  await load();
                }}
                className="rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white"
              >
                Save BMC &amp; MVP Plan
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
