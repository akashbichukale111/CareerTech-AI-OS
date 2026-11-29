'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { enterpriseApi, type EnterpriseDashboard } from '@/modules/enterprise_workforce/client';

export default function EnterpriseSkillsPage() {
  const [dash, setDash] = useState<EnterpriseDashboard | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [empCode, setEmpCode] = useState('');
  const [csvText, setCsvText] = useState('full_name,email,employee_code,location\nAarav Mehta,aarav@company.com,EMP101,Bengaluru');
  const [skillEmpId, setSkillEmpId] = useState('');
  const [skillName, setSkillName] = useState('');
  const [proficiency, setProficiency] = useState(3);
  const [evidenceType, setEvidenceType] = useState('employee_declared');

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
              await enterpriseApi.createEmployee(orgId, { fullName, email, employeeCode: empCode });
              setFullName('');
              setEmail('');
              setEmpCode('');
              toast.success('Employee onboarded');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Onboard Employee</h2>
          <input required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input required type="email" placeholder="Corporate Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Employee Code" value={empCode} onChange={(e) => setEmpCode(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white">Add Employee</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await enterpriseApi.importCsv(orgId, { csvText });
              toast.success(`Imported ${res.imported} employees (${res.skipped} skipped)`);
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'CSV import failed');
            }
          }}
          className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Bulk CSV Employee Import</h2>
          <textarea rows={4} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 font-mono text-xs" />
          <button type="submit" className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white">Validate &amp; Import CSV</button>
        </form>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await enterpriseApi.upsertSkill(orgId, {
              employeeId: skillEmpId || dash.employees[0]?.id || '',
              skillName,
              category: 'Technical Skills',
              proficiency,
              evidenceType,
            });
            setSkillName('');
            toast.success('Skill recorded');
            await refresh();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Skill update failed');
          }
        }}
        className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-3"
      >
        <h3 className="font-display text-base font-extrabold text-ink">Workforce Skill &amp; Evidence Inventory</h3>
        <div className="grid gap-3 md:grid-cols-4">
          <select value={skillEmpId || dash.employees[0]?.id || ''} onChange={(e) => setSkillEmpId(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            {dash.employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
          </select>
          <input required placeholder="Skill (e.g., Kubernetes)" value={skillName} onChange={(e) => setSkillName(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <select value={proficiency} onChange={(e) => setProficiency(Number(e.target.value))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value={1}>1 - Beginner</option>
            <option value={2}>2 - Developing</option>
            <option value={3}>3 - Intermediate</option>
            <option value={4}>4 - Advanced</option>
            <option value={5}>5 - Expert</option>
          </select>
          <select value={evidenceType} onChange={(e) => setEvidenceType(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="employee_declared">Employee-Declared</option>
            <option value="assessment_supported">Assessment-Supported</option>
            <option value="manager_validated">Manager-Validated</option>
            <option value="project_evidenced">Project-Evidenced</option>
          </select>
        </div>
        <button type="submit" className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white">Save Skill Evidence</button>
      </form>
    </div>
  );
}
