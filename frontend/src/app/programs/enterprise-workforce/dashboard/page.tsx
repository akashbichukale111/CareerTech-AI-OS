'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BriefcaseBusiness, CheckCircle2, Plus } from 'lucide-react';
import { enterpriseApi, type EnterpriseDashboard, type EnterpriseOrgSummary } from '@/modules/enterprise_workforce/client';

export default function EnterpriseDashboardPage() {
  const [orgs, setOrgs] = useState<EnterpriseOrgSummary[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [dash, setDash] = useState<EnterpriseDashboard | null>(null);
  const [steps, setSteps] = useState<Array<{ step: number; title: string; description: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Technology');
  const [sizeRange, setSizeRange] = useState('500-2000');
  const [officialEmail, setOfficialEmail] = useState('');
  const [country, setCountry] = useState('India');

  async function loadAll(preferredId?: string) {
    setLoading(true);
    try {
      const [cat, mine] = await Promise.all([enterpriseApi.catalog(), enterpriseApi.myOrgs()]);
      setSteps(cat.setupSteps);
      setOrgs(mine.organizations);
      const targetId = preferredId || selectedId || mine.organizations[0]?.id || '';
      setSelectedId(targetId);
      if (targetId) {
        window.localStorage.setItem('ew.active_id', targetId);
        setDash(await enterpriseApi.dashboard(targetId));
      } else {
        setDash(null);
      }
    } catch {
      toast.error('Please sign in to access your enterprise workspace.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('ew.active_id') || '' : '';
    void loadAll(saved);
  }, []);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await enterpriseApi.register({ name, industry, sizeRange, officialEmail, country });
      toast.success(`Registered ${created.organization.name}`);
      setShowRegister(false);
      setName('');
      setOfficialEmail('');
      await loadAll(created.organization.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration failed');
    }
  }

  async function advanceSetup(step: number, completed = false) {
    if (!dash) return;
    try {
      const updated = await enterpriseApi.updateSetup(dash.organization.id, { setupStep: step, setupCompleted: completed });
      setDash(updated);
      toast.success(completed ? 'Enterprise workspace launched!' : `Saved setup progress (Step ${step})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  }

  if (loading) {
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Loading enterprise workspace...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-orange-900/10 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <BriefcaseBusiness className="h-5 w-5 text-orange-600" aria-hidden />
          {orgs.length > 0 ? (
            <select
              aria-label="Select organization"
              value={selectedId}
              onChange={(e) => void loadAll(e.target.value)}
              className="rounded-xl border border-orange-200 bg-orange-50/40 px-3 py-2 text-sm font-semibold text-ink"
            >
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.myRole.replace('_', ' ')})
                </option>
              ))}
            </select>
          ) : (
            <span className="text-sm font-semibold text-ink">No enterprise organization registered yet</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowRegister((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700"
        >
          <Plus className="h-4 w-4" aria-hidden /> Register Organization
        </button>
      </div>

      {(showRegister || !dash) && (
        <form onSubmit={handleRegister} className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-extrabold text-ink">Step 1: Register Enterprise Organization</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <input required placeholder="Organization Name (e.g., NovaTech Systems)" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            <input required placeholder="Industry (e.g., Technology, Manufacturing)" value={industry} onChange={(e) => setIndustry(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            <input required type="email" placeholder="Official HR / Admin Email" value={officialEmail} onChange={(e) => setOfficialEmail(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            <select value={sizeRange} onChange={(e) => setSizeRange(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm">
              <option value="100-500">100–500 Employees</option>
              <option value="500-2000">500–2,000 Employees</option>
              <option value="2000-10000">2,000–10,000 Employees</option>
              <option value="10000+">10,000+ Employees</option>
            </select>
            <input placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          </div>
          <button type="submit" className="rounded-2xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700">
            Create Isolated Enterprise Workspace
          </button>
        </form>
      )}

      {dash && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Employees in Scope', value: dash.metrics.totalEmployees },
              { label: 'Departments / Job Roles', value: `${dash.metrics.departmentsCount} / ${dash.metrics.jobRolesCount}` },
              { label: 'Verified Skills', value: dash.metrics.verifiedSkillsCount },
              { label: 'Self-Declared Skills', value: dash.metrics.declaredSkillsCount },
              { label: 'Active IDPs', value: dash.metrics.activeDevelopmentPlans },
              { label: 'Internal Opportunities', value: dash.metrics.openInternalOpportunities },
              { label: 'Reskilling Programs', value: dash.metrics.reskillingPrograms },
              { label: 'Outplacement (Private)', value: dash.metrics.outplacementPrograms },
            ].map((k) => (
              <div key={k.label} className="rounded-3xl border border-orange-900/10 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-mute">{k.label}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-orange-700">{k.value}</p>
              </div>
            ))}
          </section>

          <section className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold text-ink">
                  9-Step Enterprise Setup Wizard (Step {dash.organization.setupStep} of 9)
                </h3>
                <p className="text-xs text-mute">
                  Status: {dash.organization.setupCompleted ? 'Launched & Active' : 'Setup In Progress'}
                </p>
              </div>
              {!dash.organization.setupCompleted && (
                <button
                  type="button"
                  onClick={() => void advanceSetup(9, true)}
                  className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
                >
                  Mark Setup Complete &amp; Launch
                </button>
              )}
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {steps.map((s) => {
                const done = dash.organization.setupCompleted || dash.organization.setupStep > s.step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => void advanceSetup(s.step, s.step === 9)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      done ? 'border-orange-200 bg-orange-50/70' : 'border-slate-200 bg-white hover:border-orange-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-orange-700">Step {s.step}</span>
                      {done && <CheckCircle2 className="h-4 w-4 text-orange-600" aria-hidden />}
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
