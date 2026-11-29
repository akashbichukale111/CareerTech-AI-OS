'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Building2 } from 'lucide-react';
import { schoolClient } from '@/modules/school_career/client';
import { toUserMessage } from '@/services/clarity';

export default function SchoolAdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [orgName, setOrgName] = useState('');
  const [board, setBoard] = useState('CBSE');
  const [city, setCity] = useState('');
  const [gradeLabel, setGradeLabel] = useState('Grade 8 - A');
  const [stage, setStage] = useState('grades_8_10');
  const [studentEmail, setStudentEmail] = useState('');
  const [classId, setClassId] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await schoolClient.getSchoolAdminDashboard();
      setData(res);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <div className="h-48 animate-pulse rounded-3xl bg-white" />;

  const org = data?.organization;

  return (
    <div className="space-y-6">
      {!org ? (
        <form
          onSubmit={async (e: FormEvent) => {
            e.preventDefault();
            await schoolClient.createOrganization({ name: orgName, board, city });
            toast.success('School organization created!');
            await load();
          }}
          className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-violet-700" />
            <h2 className="font-display text-lg font-extrabold text-ink">Create School Organization Profile</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input required value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="School Name" className="rounded-xl border px-3 py-2 text-sm" />
            <input value={board} onChange={(e) => setBoard(e.target.value)} placeholder="Board (CBSE/ICSE)" className="rounded-xl border px-3 py-2 text-sm" />
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="rounded-xl border px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="rounded-xl bg-violet-700 px-5 py-2 text-xs font-bold text-white">Create School Portal</button>
        </form>
      ) : (
        <>
          <div className="rounded-3xl bg-gradient-to-r from-violet-700 to-indigo-700 p-6 text-white">
            <h2 className="font-display text-2xl font-extrabold">{org.name}</h2>
            <p className="text-xs text-violet-100">{org.board} · {org.city} · Organization-Isolated Multi-Tenant View</p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs font-bold">
              <span className="rounded-full bg-white/20 px-3 py-1">Enrolled Students: {data.analytics?.totalStudents ?? 0}</span>
              <span className="rounded-full bg-white/20 px-3 py-1">Guardian Consents: {data.analytics?.consentGrantedCount ?? 0}</span>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-violet-900/10 bg-white p-6 space-y-3">
              <h3 className="font-bold text-ink">Create Class / Grade</h3>
              <div className="flex gap-2">
                <input value={gradeLabel} onChange={(e) => setGradeLabel(e.target.value)} className="flex-1 rounded-xl border px-3 py-2 text-xs" />
                <select value={stage} onChange={(e) => setStage(e.target.value)} className="rounded-xl border px-3 py-2 text-xs">
                  <option value="grades_3_7">Grades 3–7</option>
                  <option value="grades_8_10">Grades 8–10</option>
                  <option value="grades_11_12">Grades 11–12</option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    await schoolClient.createClass({ gradeLabel, stage });
                    toast.success('Class added');
                    await load();
                  }}
                  className="rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white"
                >
                  Add
                </button>
              </div>
              <ul className="space-y-1 text-xs text-mute">
                {(data.classes || []).map((c: any) => <li key={c.id}>• {c.gradeLabel} ({c.stage})</li>)}
              </ul>
            </div>

            <div className="rounded-3xl border border-violet-900/10 bg-white p-6 space-y-3">
              <h3 className="font-bold text-ink">Enroll Student</h3>
              <div className="flex flex-wrap gap-2">
                <input type="email" value={studentEmail} onChange={(e) => setStudentEmail(e.target.value)} placeholder="Student email" className="flex-1 rounded-xl border px-3 py-2 text-xs" />
                <select value={classId} onChange={(e) => setClassId(e.target.value)} className="rounded-xl border px-3 py-2 text-xs">
                  <option value="">No class</option>
                  {(data.classes || []).map((c: any) => <option key={c.id} value={c.id}>{c.gradeLabel}</option>)}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await schoolClient.enrollStudent({ studentEmail, schoolClassId: classId || undefined });
                      setStudentEmail('');
                      toast.success('Student enrolled');
                      await load();
                    } catch (err) {
                      toast.error(toUserMessage(err));
                    }
                  }}
                  className="rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white"
                >
                  Enroll
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
