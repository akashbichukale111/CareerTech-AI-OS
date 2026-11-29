'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { incubatorsApi, type IncubatorDashboard } from '@/modules/incubators/client';

export default function IncubatorStartupsPage() {
  const [dash, setDash] = useState<IncubatorDashboard | null>(null);
  const [startupId, setStartupId] = useState('');
  const [domain, setDomain] = useState('Technical');
  const [capName, setCapName] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [msTitle, setMsTitle] = useState('');

  async function refresh() {
    const id = window.localStorage.getItem('inc.active_id');
    if (id) {
      const d = await incubatorsApi.dashboard(id);
      setDash(d);
      if (!startupId && d.startups[0]) setStartupId(d.startups[0].id);
    }
  }

  useEffect(() => {
    void refresh().catch(() => {});
  }, []);

  if (!dash) {
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Select or register an incubator in Admin &amp; Setup first.</div>;
  }

  const incId = dash.incubator.id;
  const activeStartupId = startupId || dash.startups[0]?.id || '';

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-teal-900/10 bg-white p-5 shadow-xs flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold uppercase text-mute">Active Startup:</span>
        <select value={activeStartupId} onChange={(e) => setStartupId(e.target.value)} className="rounded-xl border border-teal-200 px-3 py-2 text-sm font-semibold">
          {dash.startups.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.stage})</option>)}
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await incubatorsApi.addCapability(incId, { startupId: activeStartupId, domain, capabilityName: capName, proficiency: 3 });
              setCapName('');
              toast.success('Capability mapped');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Capability Mapping</h2>
          <select value={domain} onChange={(e) => setDomain(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            {['Founder', 'Technical', 'Business', 'Financial', 'Product'].map((d) => <option key={d}>{d}</option>)}
          </select>
          <input required placeholder="Capability (e.g., AI / ML, GTM)" value={capName} onChange={(e) => setCapName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white">Add Capability</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await incubatorsApi.addExperiment(incId, { startupId: activeStartupId, hypothesis, validationMethod: 'Customer Interviews' });
              setHypothesis('');
              toast.success('Validation experiment logged');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Validation Experiment</h2>
          <textarea required rows={3} placeholder="Hypothesis to validate..." value={hypothesis} onChange={(e) => setHypothesis(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
          <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">Log Experiment</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await incubatorsApi.addMilestone(incId, { startupId: activeStartupId, title: msTitle, phase: 'MVP' });
              setMsTitle('');
              toast.success('MVP milestone added');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">MVP Milestone</h2>
          <input required placeholder="Milestone Title (e.g., Prototype Testing)" value={msTitle} onChange={(e) => setMsTitle(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white">Add Milestone</button>
        </form>
      </div>
    </div>
  );
}
