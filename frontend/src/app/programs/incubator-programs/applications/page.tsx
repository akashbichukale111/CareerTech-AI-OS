'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { incubatorsApi, type IncubatorDashboard } from '@/modules/incubators/client';

export default function IncubatorApplicationsPage() {
  const [dash, setDash] = useState<IncubatorDashboard | null>(null);
  const [progName, setProgName] = useState('');
  const [cohortName, setCohortName] = useState('');
  const [startupName, setStartupName] = useState('');
  const [founderName, setFounderName] = useState('');
  const [founderEmail, setFounderEmail] = useState('');
  const [problem, setProblem] = useState('');

  async function refresh() {
    const id = window.localStorage.getItem('inc.active_id');
    if (id) setDash(await incubatorsApi.dashboard(id));
  }

  useEffect(() => {
    void refresh().catch(() => {});
  }, []);

  if (!dash) {
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Select or register an incubator in Admin &amp; Setup first.</div>;
  }

  const incId = dash.incubator.id;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await incubatorsApi.createProgram(incId, { name: progName, description: 'Structured incubation cohort', durationWeeks: 16 });
              setProgName('');
              toast.success('Incubation program created');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Create Incubation Program</h2>
          <input required placeholder="Program Name (e.g., DeepTech Cohort 2027)" value={progName} onChange={(e) => setProgName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white">Create Program</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await incubatorsApi.createCohort(incId, { programId: dash.programs[0]?.id, name: cohortName });
              setCohortName('');
              toast.success('Cohort created');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Create Cohort</h2>
          <input required placeholder="Cohort Name (e.g., Spring 2027)" value={cohortName} onChange={(e) => setCohortName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">Create Cohort</button>
        </form>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await incubatorsApi.submitApplication(incId, {
              startupName,
              founderName,
              founderEmail,
              problemStatement: problem,
              industry: 'Technology',
            });
            setStartupName('');
            setFounderName('');
            setFounderEmail('');
            setProblem('');
            toast.success('Startup application submitted');
            await refresh();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Submission failed');
          }
        }}
        className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3"
      >
        <h3 className="font-display text-base font-extrabold text-ink">Startup Application Portal</h3>
        <div className="grid gap-3 md:grid-cols-3">
          <input required placeholder="Startup Name" value={startupName} onChange={(e) => setStartupName(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input required placeholder="Founder Name" value={founderName} onChange={(e) => setFounderName(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input required type="email" placeholder="Founder Email" value={founderEmail} onChange={(e) => setFounderEmail(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        </div>
        <textarea rows={2} placeholder="Problem statement & target customers..." value={problem} onChange={(e) => setProblem(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
        <button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white">Submit Application</button>
      </form>

      <section className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3">
        <h3 className="font-display text-base font-extrabold text-ink">Selection Committee Queue ({dash.applications.length})</h3>
        <div className="space-y-2">
          {dash.applications.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm">
              <div>
                <p className="font-bold text-ink">{a.startupName}</p>
                <p className="text-xs text-mute">Founder: {a.founderName} · Status: {a.status}</p>
              </div>
              {a.status !== 'accepted' && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await incubatorsApi.reviewApplication(incId, a.id, { status: 'accepted', cohortId: dash.cohorts[0]?.id });
                      toast.success(`Accepted ${a.startupName} into cohort`);
                      await refresh();
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Review permission denied');
                    }
                  }}
                  className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                >
                  Accept into Cohort
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
