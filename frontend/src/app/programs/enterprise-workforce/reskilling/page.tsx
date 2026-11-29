'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { enterpriseApi, type EnterpriseDashboard } from '@/modules/enterprise_workforce/client';

export default function EnterpriseReskillingPage() {
  const [dash, setDash] = useState<EnterpriseDashboard | null>(null);
  const [reskillTitle, setReskillTitle] = useState('');
  const [caps, setCaps] = useState('GenAI Engineering, Cloud Architecture');
  const [outTitle, setOutTitle] = useState('');
  const [outEmails, setOutEmails] = useState('');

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
              const res = await enterpriseApi.createReskilling(orgId, {
                title: reskillTitle,
                targetCapabilities: caps.split(',').map((s) => s.trim()).filter(Boolean),
                durationWeeks: 8,
              });
              setReskillTitle('');
              toast.success(`Reskilling program created (${res.enrolledCount} employees enrolled)`);
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Launch Reskilling Program</h2>
          <input required placeholder="Program Title (e.g., AI Cloud Transformation)" value={reskillTitle} onChange={(e) => setReskillTitle(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Target Capabilities (comma-separated)" value={caps} onChange={(e) => setCaps(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white">Create Reskilling Track</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await enterpriseApi.createOutplacement(orgId, {
                title: outTitle,
                employeeEmails: outEmails.split(',').map((s) => s.trim()).filter(Boolean),
              });
              setOutTitle('');
              setOutEmails('');
              toast.success(`Private outplacement support created (${res.enrolledCount} enrolled)`);
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Access restricted to HR/Advisors');
            }
          }}
          className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Private Outplacement &amp; Transition Support</h2>
          <p className="text-xs text-mute">Strictly private: hidden from unauthorized managers and colleagues.</p>
          <input required placeholder="Support Program Title" value={outTitle} onChange={(e) => setOutTitle(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Eligible Employee Emails (comma-separated)" value={outEmails} onChange={(e) => setOutEmails(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white">Create Private Transition Program</button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs">
          <h3 className="font-display text-base font-extrabold text-ink">Active Reskilling Programs ({dash.reskillingPrograms.length})</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {dash.reskillingPrograms.map((p) => (
              <li key={p.id} className="rounded-xl bg-orange-50/50 p-3">
                <p className="font-bold text-ink">{p.title}</p>
                <p className="text-xs text-mute">Capabilities: {p.targetCapabilities.join(', ')} · {p.durationWeeks} weeks</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs">
          <h3 className="font-display text-base font-extrabold text-ink">Authorized Outplacement Programs ({dash.outplacementPrograms.length})</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {dash.outplacementPrograms.map((op) => (
              <li key={op.id} className="rounded-xl bg-amber-50/60 p-3">
                <p className="font-bold text-ink">{op.title}</p>
                <p className="text-xs text-mute">Resources: {op.supportResources.join(', ')}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
