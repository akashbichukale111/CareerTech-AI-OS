'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { enterpriseApi, type EnterpriseDashboard } from '@/modules/enterprise_workforce/client';

export default function EnterpriseMobilityPage() {
  const [dash, setDash] = useState<EnterpriseDashboard | null>(null);
  const [oppTitle, setOppTitle] = useState('');
  const [oppType, setOppType] = useState('Internal Job Opening');
  const [oppSkills, setOppSkills] = useState('Python, Kubernetes, System Design');
  const [idpTitle, setIdpTitle] = useState('');
  const [idpEmpId, setIdpEmpId] = useState('');
  const [matchResult, setMatchResult] = useState<{ matchScore: number; transferableSkills: string[]; missingSkills: string[]; status: string } | null>(null);

  async function refresh() {
    const id = window.localStorage.getItem('ew.active_id');
    if (id) setDash(await enterpriseApi.dashboard(id));
  }

  useEffect(() => {
    void refresh().catch(() => {});
  }, []);

  if (!dash) {
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Select or register an organization in Admin &amp; Setup first.</div>;
  }

  const orgId = dash.organization.id;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await enterpriseApi.createOpportunity(orgId, {
                title: oppTitle,
                opportunityType: oppType,
                requiredSkills: oppSkills.split(',').map((s) => s.trim()).filter(Boolean),
                description: 'Internal mobility opportunity',
              });
              setOppTitle('');
              toast.success('Internal opportunity published');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Publish Internal Opportunity</h2>
          <input required placeholder="Role / Project Title" value={oppTitle} onChange={(e) => setOppTitle(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <select value={oppType} onChange={(e) => setOppType(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option>Internal Job Opening</option>
            <option>Role Transition Opportunity</option>
            <option>Cross-Functional Project</option>
            <option>Temporary Assignment</option>
            <option>Mentorship Opportunity</option>
          </select>
          <input placeholder="Required Skills (comma-separated)" value={oppSkills} onChange={(e) => setOppSkills(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white">Publish Opportunity</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await enterpriseApi.createIdp(orgId, {
                employeeId: idpEmpId || dash.employees[0]?.id || '',
                title: idpTitle,
                objectives: 'Skill progression & internal mobility readiness',
                skillsToImprove: ['System Design'],
              });
              setIdpTitle('');
              toast.success('Individual Development Plan (IDP) created');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Create Individual Development Plan (IDP)</h2>
          <select value={idpEmpId || dash.employees[0]?.id || ''} onChange={(e) => setIdpEmpId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            {dash.employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
          </select>
          <input required placeholder="IDP Title (e.g., Platform Architect Roadmap)" value={idpTitle} onChange={(e) => setIdpTitle(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white">Create IDP</button>
        </form>
      </div>

      <section className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-4">
        <h3 className="font-display text-base font-extrabold text-ink">Internal Career Marketplace ({dash.internalOpportunities.length})</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {dash.internalOpportunities.map((o) => (
            <div key={o.id} className="rounded-2xl border border-orange-100 bg-orange-50/40 p-4 space-y-2">
              <p className="font-bold text-ink">{o.title}</p>
              <p className="text-xs text-mute">{o.opportunityType} · Required: {o.requiredSkills.join(', ') || 'General'}</p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await enterpriseApi.applyOpportunity(orgId, o.id, { status: 'interested' });
                    setMatchResult(res);
                    toast.success(`Role match calculated: ${res.matchScore}%`);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Match failed');
                  }
                }}
                className="rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                Check Role Match &amp; Express Interest
              </button>
            </div>
          ))}
        </div>
        {matchResult && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs">
            <p className="font-bold text-ink">Match Score: {matchResult.matchScore}% (Human HR review required for final approval)</p>
            <p className="mt-1">Transferable: {matchResult.transferableSkills.join(', ') || 'None'} | Gaps: {matchResult.missingSkills.join(', ') || 'None'}</p>
          </div>
        )}
      </section>
    </div>
  );
}
