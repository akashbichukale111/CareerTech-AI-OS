'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Plus, Rocket } from 'lucide-react';
import { incubatorsApi, type IncubatorDashboard, type IncubatorSummary } from '@/modules/incubators/client';

export default function IncubatorDashboardPage() {
  const [list, setList] = useState<IncubatorSummary[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [dash, setDash] = useState<IncubatorDashboard | null>(null);
  const [types, setTypes] = useState<string[]>([]);
  const [steps, setSteps] = useState<Array<{ step: number; title: string; description: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);

  const [name, setName] = useState('');
  const [orgType, setOrgType] = useState('University Incubation Center');
  const [officialEmail, setOfficialEmail] = useState('');
  const [operatingLocation, setOperatingLocation] = useState('India');
  const [capacity, setCapacity] = useState(50);

  async function loadAll(preferredId?: string) {
    setLoading(true);
    try {
      const [cat, mine] = await Promise.all([incubatorsApi.catalog(), incubatorsApi.myIncubators()]);
      setTypes(cat.incubatorTypes);
      setSteps(cat.setupSteps);
      setList(mine.incubators);
      const targetId = preferredId || selectedId || mine.incubators[0]?.id || '';
      setSelectedId(targetId);
      if (targetId) {
        window.localStorage.setItem('inc.active_id', targetId);
        setDash(await incubatorsApi.dashboard(targetId));
      } else {
        setDash(null);
      }
    } catch {
      toast.error('Please sign in to access your incubator workspace.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('inc.active_id') || '' : '';
    void loadAll(saved);
  }, []);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await incubatorsApi.register({ name, orgType, officialEmail, operatingLocation, capacity });
      toast.success(`Registered ${created.incubator.name}`);
      setShowRegister(false);
      setName('');
      setOfficialEmail('');
      await loadAll(created.incubator.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration failed');
    }
  }

  async function advanceSetup(step: number, completed = false) {
    if (!dash) return;
    try {
      const updated = await incubatorsApi.updateSetup(dash.incubator.id, { setupStep: step, setupCompleted: completed });
      setDash(updated);
      toast.success(completed ? 'Incubator workspace launched!' : `Saved setup progress (Step ${step})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  }

  if (loading) {
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Loading incubator workspace...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-teal-900/10 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <Rocket className="h-5 w-5 text-teal-700" aria-hidden />
          {list.length > 0 ? (
            <select
              aria-label="Select incubator"
              value={selectedId}
              onChange={(e) => void loadAll(e.target.value)}
              className="rounded-xl border border-teal-200 bg-teal-50/40 px-3 py-2 text-sm font-semibold text-ink"
            >
              {list.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.myRole.replace('_', ' ')})
                </option>
              ))}
            </select>
          ) : (
            <span className="text-sm font-semibold text-ink">No incubator registered yet</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowRegister((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" aria-hidden /> Register Incubator
        </button>
      </div>

      {(showRegister || !dash) && (
        <form onSubmit={handleRegister} className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-extrabold text-ink">Step 1: Register Incubator / Accelerator</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <input required placeholder="Incubator Name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            <select value={orgType} onChange={(e) => setOrgType(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm">
              {(types.length ? types : ['University Incubation Center', 'Startup Accelerator']).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input required type="email" placeholder="Official Incubator Email" value={officialEmail} onChange={(e) => setOfficialEmail(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            <input placeholder="Operating Location" value={operatingLocation} onChange={(e) => setOperatingLocation(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            <input type="number" min={1} placeholder="Startup Capacity" value={capacity} onChange={(e) => setCapacity(Number(e.target.value) || 50)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          </div>
          <button type="submit" className="rounded-2xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800">
            Create Isolated Incubator Workspace
          </button>
        </form>
      )}

      {dash && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Applications', value: dash.metrics.totalApplications },
              { label: 'Accepted Startups', value: dash.metrics.acceptedStartups },
              { label: 'Active Startups', value: dash.metrics.activeStartups },
              { label: 'Programs / Cohorts', value: `${dash.metrics.activePrograms} / ${dash.metrics.activeCohorts}` },
              { label: 'Mentor Network', value: dash.metrics.mentorNetwork },
              { label: 'Mentorship Sessions', value: dash.metrics.mentorshipSessions },
              { label: 'Avg MVP Progress', value: `${dash.metrics.mvpCompletionAvg}%` },
              { label: 'Avg Funding Readiness', value: `${dash.metrics.fundingReadinessAvg}%` },
            ].map((k) => (
              <div key={k.label} className="rounded-3xl border border-teal-900/10 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-mute">{k.label}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-teal-800">{k.value}</p>
              </div>
            ))}
          </section>

          <section className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold text-ink">
                  9-Step Incubator Setup Wizard (Step {dash.incubator.setupStep} of 9)
                </h3>
                <p className="text-xs text-mute">
                  Status: {dash.incubator.setupCompleted ? 'Launched & Active' : 'Setup In Progress'}
                </p>
              </div>
              {!dash.incubator.setupCompleted && (
                <button
                  type="button"
                  onClick={() => void advanceSetup(9, true)}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Mark Setup Complete &amp; Launch
                </button>
              )}
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {steps.map((s) => {
                const done = dash.incubator.setupCompleted || dash.incubator.setupStep > s.step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => void advanceSetup(s.step, s.step === 9)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      done ? 'border-teal-200 bg-teal-50/70' : 'border-slate-200 bg-white hover:border-teal-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-teal-700">Step {s.step}</span>
                      {done && <CheckCircle2 className="h-4 w-4 text-teal-700" aria-hidden />}
                    </div>
                    <p className="mt-1 text-sm font-bold text-ink">{s.title}</p>
                    <p className="mt-0.5 text-xs text-mute">{s.description}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
