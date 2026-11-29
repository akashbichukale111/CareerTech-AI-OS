'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { institutionsApi, type InstitutionDashboard } from '@/modules/institutions/client';

export default function InstitutionStructurePage() {
  const [dash, setDash] = useState<InstitutionDashboard | null>(null);
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [progName, setProgName] = useState('');
  const [progDeptId, setProgDeptId] = useState('');
  const [batchName, setBatchName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState('faculty');

  async function refresh() {
    const id = window.localStorage.getItem('inst.active_id');
    if (!id) {
      const mine = await institutionsApi.myInstitutions();
      if (!mine.institutions[0]) return;
      window.localStorage.setItem('inst.active_id', mine.institutions[0].id);
      setDash(await institutionsApi.dashboard(mine.institutions[0].id));
      return;
    }
    setDash(await institutionsApi.dashboard(id));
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
              await institutionsApi.createDepartment(instId, { name: deptName, code: deptCode });
              setDeptName('');
              setDeptCode('');
              toast.success('Department added');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Add Department</h2>
          <input required placeholder="Department Name (e.g., Computer Science)" value={deptName} onChange={(e) => setDeptName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Code (e.g., CS)" value={deptCode} onChange={(e) => setDeptCode(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white">Create Department</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await institutionsApi.createProgram(instId, { name: progName, departmentId: progDeptId || undefined, degreeLevel: 'UG', durationYears: 4 });
              setProgName('');
              toast.success('Course / Program added');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Add Course / Program</h2>
          <input required placeholder="Course Name (e.g., B.Tech, BCA, MBA)" value={progName} onChange={(e) => setProgName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <select value={progDeptId} onChange={(e) => setProgDeptId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="">All / Unassigned Department</option>
            {dash.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <button type="submit" className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white">Add Course</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await institutionsApi.createBatch(instId, { batchName, academicYear: '2026-27', graduationYear: 2027 });
              setBatchName('');
              toast.success('Batch created');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Add Academic Batch</h2>
          <input required placeholder="Batch Name (e.g., CS-2027)" value={batchName} onChange={(e) => setBatchName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white">Create Batch</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await institutionsApi.inviteStaff(instId, { email: staffEmail, role: staffRole, departmentId: progDeptId || undefined });
              setStaffEmail('');
              toast.success('Staff role assigned');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Assign Faculty / Placement Officer Role</h2>
          <input required type="email" placeholder="Registered CareerTech User Email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <select value={staffRole} onChange={(e) => setStaffRole(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="faculty">Faculty / Counsellor</option>
            <option value="placement_officer">Placement Officer</option>
            <option value="department_admin">Department Admin</option>
            <option value="institution_admin">Institution Admin</option>
          </select>
          <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white">Assign Role</button>
        </form>
      </div>

      <div className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs">
        <h3 className="font-display text-base font-extrabold text-ink">Configured Academic Structure</h3>
        <p className="mt-1 text-xs text-mute">
          {dash.campuses.length} Campuses · {dash.departments.length} Departments · {dash.programs.length} Courses · {dash.batches.length} Batches
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {dash.departments.map((d) => (
            <span key={d.id} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
              {d.name} {d.code ? `(${d.code})` : ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
