'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { institutionsApi, type InstitutionDashboard } from '@/modules/institutions/client';

export default function InstitutionAssessmentsPage() {
  const [dash, setDash] = useState<InstitutionDashboard | null>(null);
  const [types, setTypes] = useState<Array<{ key: string; name: string; disclaimer: string }>>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [campTitle, setCampTitle] = useState('');
  const [campType, setCampType] = useState('job_readiness');
  const [campDeptId, setCampDeptId] = useState('');
  const [progTitle, setProgTitle] = useState('');
  const [progCat, setProgCat] = useState('Employability Development');
  const [progObj, setProgObj] = useState('');

  async function refresh() {
    const cat = await institutionsApi.catalog();
    setTypes(cat.assessmentTypes);
    setCategories(cat.programCategories);
    const id = window.localStorage.getItem('inst.active_id');
    if (id) setDash(await institutionsApi.dashboard(id));
  }

  useEffect(() => {
    void refresh().catch(() => {});
  }, []);

  if (!dash) {
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Select or register an institution in Admin &amp; Setup first.</div>;
  }

  const instId = dash.institution.id;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await institutionsApi.createCampaign(instId, {
                title: campTitle,
                assessmentType: campType,
                targetDepartmentId: campDeptId || undefined,
              });
              setCampTitle('');
              toast.success(`Campaign launched for ${res.assignedCount} students`);
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Launch Assessment Campaign</h2>
          <input required placeholder="Campaign Title (e.g., Final Year Job Readiness)" value={campTitle} onChange={(e) => setCampTitle(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <select value={campType} onChange={(e) => setCampType(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            {types.map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
          </select>
          <select value={campDeptId} onChange={(e) => setCampDeptId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="">All Departments</option>
            {dash.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <button type="submit" className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white">Assign Assessment Campaign</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await institutionsApi.createCampusProgram(instId, {
                title: progTitle,
                category: progCat,
                objectives: progObj,
                departmentId: campDeptId || undefined,
                durationWeeks: 6,
              });
              setProgTitle('');
              setProgObj('');
              toast.success(`Program created (${res.enrolledCount} students enrolled)`);
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Create Campus Career Development Program</h2>
          <input required placeholder="Program Title (e.g., Campus Placement Accelerator)" value={progTitle} onChange={(e) => setProgTitle(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <select value={progCat} onChange={(e) => setProgCat(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <textarea rows={2} placeholder="Program objectives..." value={progObj} onChange={(e) => setProgObj(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
          <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white">Create Campus Program</button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs">
          <h3 className="font-display text-base font-extrabold text-ink">Active Assessment Campaigns ({dash.assessmentCampaigns.length})</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {dash.assessmentCampaigns.map((c) => (
              <li key={c.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                <p className="font-bold text-ink">{c.title}</p>
                <p className="text-xs text-mute">Type: {c.assessmentType} · Status: {c.status}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs">
          <h3 className="font-display text-base font-extrabold text-ink">Campus Career Programs ({dash.campusPrograms.length})</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {dash.campusPrograms.map((p) => (
              <li key={p.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                <p className="font-bold text-ink">{p.title}</p>
                <p className="text-xs text-mute">{p.category} · {p.durationWeeks} weeks</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
