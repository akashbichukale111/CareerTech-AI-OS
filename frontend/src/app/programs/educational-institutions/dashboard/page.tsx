'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Building2, CheckCircle2, Plus } from 'lucide-react';
import { institutionsApi, type InstitutionDashboard, type InstitutionSummary } from '@/modules/institutions/client';

export default function InstitutionDashboardPage() {
  const [institutions, setInstitutions] = useState<InstitutionSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [dash, setDash] = useState<InstitutionDashboard | null>(null);
  const [instTypes, setInstTypes] = useState<string[]>([]);
  const [wizardSteps, setWizardSteps] = useState<Array<{ step: number; title: string; description: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);

  const [name, setName] = useState('');
  const [institutionType, setInstitutionType] = useState('Engineering College');
  const [officialEmail, setOfficialEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [address, setAddress] = useState('');
  const [estimatedStudents, setEstimatedStudents] = useState(1200);

  async function loadAll(preferredId?: string) {
    setLoading(true);
    try {
      const [cat, mine] = await Promise.all([institutionsApi.catalog(), institutionsApi.myInstitutions()]);
      setInstTypes(cat.institutionTypes);
      setWizardSteps(cat.setupSteps);
      setInstitutions(mine.institutions);
      const targetId = preferredId || selectedId || mine.institutions[0]?.id || '';
      setSelectedId(targetId);
      if (targetId) {
        window.localStorage.setItem('inst.active_id', targetId);
        const d = await institutionsApi.dashboard(targetId);
        setDash(d);
      } else {
        setDash(null);
      }
    } catch {
      toast.error('Please sign in to access your institutional workspace.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('inst.active_id') || '' : '';
    void loadAll(saved);
  }, []);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await institutionsApi.register({
        name,
        institutionType,
        officialEmail,
        website,
        contactPerson,
        address,
        estimatedStudents,
      });
      toast.success(`Registered ${created.institution.name}`);
      setShowRegister(false);
      setName('');
      setOfficialEmail('');
      await loadAll(created.institution.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration failed');
    }
  }

  async function advanceSetup(step: number, completed = false) {
    if (!dash) return;
    try {
      const updated = await institutionsApi.updateSetup(dash.institution.id, {
        setupStep: step,
        setupCompleted: completed,
      });
      setDash(updated);
      toast.success(completed ? 'Institutional dashboard launched!' : `Saved setup progress (Step ${step})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update setup');
    }
  }

  if (loading) {
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Loading institutional workspace...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-blue-900/10 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <Building2 className="h-5 w-5 text-blue-700" aria-hidden />
          {institutions.length > 0 ? (
            <select
              aria-label="Select institution"
              value={selectedId}
              onChange={(e) => void loadAll(e.target.value)}
              className="rounded-xl border border-blue-200 bg-blue-50/40 px-3 py-2 text-sm font-semibold text-ink"
            >
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.myRole.replace('_', ' ')})
                </option>
              ))}
            </select>
          ) : (
            <span className="text-sm font-semibold text-ink">No institution registered yet</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowRegister((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" aria-hidden /> Register New Institution
        </button>
      </div>

      {(showRegister || !dash) && (
        <form onSubmit={handleRegister} className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-extrabold text-ink">Step 1: Register Educational Institution</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <input
              required
              placeholder="Institution Name (e.g., ABC Engineering College)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <select
              value={institutionType}
              onChange={(e) => setInstitutionType(e.target.value)}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            >
              {(instTypes.length ? instTypes : ['College', 'University', 'Engineering College']).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              required
              type="email"
              placeholder="Official Institutional Email"
              value={officialEmail}
              onChange={(e) => setOfficialEmail(e.target.value)}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="Official Website (optional)"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="Contact Person"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="City / Campus Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              type="number"
              min={1}
              placeholder="Estimated Student Population"
              value={estimatedStudents}
              onChange={(e) => setEstimatedStudents(Number(e.target.value) || 500)}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button type="submit" className="rounded-2xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800">
            Create Isolated Institutional Workspace
          </button>
        </form>
      )}

      {dash && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Enrolled Students', value: dash.metrics.enrolledStudents },
              { label: 'Active Students', value: dash.metrics.activeStudents },
              { label: 'Departments / Courses', value: `${dash.metrics.departmentCount} / ${dash.metrics.courseCount}` },
              { label: 'Assessment Campaigns', value: dash.metrics.assessmentCampaigns },
              { label: 'Assessment Completers', value: dash.metrics.assessmentCompleters },
              { label: 'Campus Programs', value: dash.metrics.campusPrograms },
              { label: 'Job-Ready (Score >= 70 + Resume)', value: dash.metrics.jobReadyStudents },
              { label: 'Verified Placed Students', value: dash.metrics.verifiedPlacedStudents },
            ].map((k) => (
              <div key={k.label} className="rounded-3xl border border-blue-900/10 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-mute">{k.label}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-blue-900">{k.value}</p>
              </div>
            ))}
          </section>

          <section className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold text-ink">
                  9-Step Institution Setup Wizard (Step {dash.institution.setupStep} of 9)
                </h3>
                <p className="text-xs text-mute">
                  Status: {dash.institution.setupCompleted ? 'Launched & Active' : 'Setup In Progress — Save and resume anytime'}
                </p>
              </div>
              {!dash.institution.setupCompleted && (
                <button
                  type="button"
                  onClick={() => void advanceSetup(9, true)}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  Mark Setup Complete &amp; Launch
                </button>
              )}
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {wizardSteps.map((s) => {
                const done = dash.institution.setupCompleted || dash.institution.setupStep > s.step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => void advanceSetup(s.step, s.step === 9)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      done ? 'border-blue-200 bg-blue-50/70' : 'border-slate-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-700">Step {s.step}</span>
                      {done && <CheckCircle2 className="h-4 w-4 text-blue-700" aria-hidden />}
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
