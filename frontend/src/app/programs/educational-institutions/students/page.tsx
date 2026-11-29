'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { institutionsApi, type InstitutionDashboard } from '@/modules/institutions/client';

export default function InstitutionStudentsPage() {
  const [dash, setDash] = useState<InstitutionDashboard | null>(null);
  const [search, setSearch] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [deptId, setDeptId] = useState('');
  const [csvText, setCsvText] = useState('full_name,email,roll_number,skills\nAnanya Rao,ananya@college.edu,CS101,Python;SQL');
  const [noteStudentId, setNoteStudentId] = useState('');
  const [noteText, setNoteText] = useState('');

  async function refresh() {
    const id = window.localStorage.getItem('inst.active_id');
    if (!id) return;
    setDash(await institutionsApi.dashboard(id));
  }

  useEffect(() => {
    void refresh().catch(() => {});
  }, []);

  if (!dash) {
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Select or register an institution in Admin &amp; Setup first.</div>;
  }

  const instId = dash.institution.id;
  const filtered = dash.students.filter((s) => {
    const q = search.trim().toLowerCase();
    return !q || s.fullName.toLowerCase().includes(q) || s.email.toLowerCase().includes(q) || s.rollNumber.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await institutionsApi.enrollStudent(instId, { fullName, email, rollNumber, departmentId: deptId || undefined });
              setFullName('');
              setEmail('');
              setRollNumber('');
              toast.success('Student enrolled');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Enrollment failed');
            }
          }}
          className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Enroll Individual Student</h2>
          <input required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input required type="email" placeholder="Verified Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Roll Number" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
            <select value={deptId} onChange={(e) => setDeptId(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <option value="">Department (Optional)</option>
              {dash.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <button type="submit" className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white">Enroll Student</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await institutionsApi.importCsv(instId, { csvText, departmentId: deptId || undefined });
              toast.success(`Imported ${res.imported} students (${res.skipped} skipped)`);
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'CSV import failed');
            }
          }}
          className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Bulk CSV Student Import</h2>
          <textarea rows={4} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 font-mono text-xs" />
          <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white">Validate &amp; Import CSV</button>
        </form>
      </div>

      <section className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-extrabold text-ink">Student Directory ({filtered.length})</h3>
          <input
            placeholder="Search by name, email, or roll number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-72 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-mute">
              <tr>
                <th className="py-2 pr-4">Student</th>
                <th className="py-2 pr-4">Roll No</th>
                <th className="py-2 pr-4">Readiness</th>
                <th className="py-2 pr-4">Placement Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 pr-4">
                    <p className="font-semibold text-ink">{s.fullName}</p>
                    <p className="text-xs text-mute">{s.email}</p>
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-mute">{s.rollNumber || '—'}</td>
                  <td className="py-2.5 pr-4 font-semibold text-blue-800">{s.readinessScore}%</td>
                  <td className="py-2.5 pr-4 text-xs font-semibold">
                    {s.placementStatus === 'verified_placed' ? `Verified (${s.placedCompany || 'Placed'})` : s.placementStatus}
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => setNoteStudentId(s.id)}
                      className="rounded-lg border border-blue-200 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      Add Guidance Note
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {noteStudentId && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await institutionsApi.addNote(instId, { enrollmentId: noteStudentId, noteType: 'guidance', content: noteText });
              setNoteText('');
              setNoteStudentId('');
              toast.success('Faculty guidance note saved');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Unable to save note');
            }
          }}
          className="rounded-3xl border border-blue-200 bg-blue-50/40 p-5 space-y-3"
        >
          <h4 className="text-sm font-bold text-ink">Add Faculty / Counsellor Guidance Note</h4>
          <textarea required rows={3} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Enter career or employability guidance note..." className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm" />
          <div className="flex gap-2">
            <button type="submit" className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white">Save Note</button>
            <button type="button" onClick={() => setNoteStudentId('')} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
