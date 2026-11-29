'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Award, CheckCircle2, Compass, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { schoolClient } from '@/modules/school_career/client';
import { toUserMessage } from '@/services/clarity';

export default function StudentDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [studentName, setStudentName] = useState('');
  const [gradeNumber, setGradeNumber] = useState(8);
  const [board, setBoard] = useState('CBSE');
  const [learningStyle, setLearningStyle] = useState('Visual & Hands-on');
  const [interests, setInterests] = useState('Science, Technology, Design');
  const [subjects, setSubjects] = useState('Mathematics, Science, English');
  const [goals, setGoals] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [consent, setConsent] = useState(true);

  const load = async () => {
    try {
      const res = await schoolClient.getDashboard();
      setData(res);
      if (res.student) {
        setStudentName(res.student.studentName || res.user?.displayName || '');
        setGradeNumber(res.student.gradeNumber || 8);
        setBoard(res.student.board || 'CBSE');
        setLearningStyle(res.student.learningStyle || 'Visual & Hands-on');
        setInterests((res.student.interests || []).join(', '));
        setSubjects((res.student.favoriteSubjects || []).join(', '));
        setGoals(res.student.goals || '');
        setGuardianEmail(res.student.guardianEmail || '');
        setConsent(Boolean(res.student.guardianConsentGranted));
      } else if (res.user?.displayName) {
        setStudentName(res.user.displayName);
      }
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await schoolClient.saveStudent({
        studentName,
        gradeNumber: Number(gradeNumber),
        board,
        learningStyle,
        interests: interests.split(',').map((s) => s.trim()).filter(Boolean),
        favoriteSubjects: subjects.split(',').map((s) => s.trim()).filter(Boolean),
        goals,
        guardianEmail: guardianEmail.trim() || undefined,
        guardianConsentGranted: consent,
      });
      toast.success('Student Discovery Profile saved!');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-56 animate-pulse rounded-3xl bg-white" />;

  const st = data?.student;
  const pot = data?.potentialProfile;

  return (
    <div className="space-y-8">
      {/* Greeting Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-violet-700 to-purple-600 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-violet-200">
              {st ? `Grade ${st.gradeNumber} · ${st.board} · Private Profile` : 'Step 1 · Student Onboarding'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
              Hi, {st?.studentName || data?.user?.displayName || 'Explorer'}!
            </h2>
            <p className="mt-1 text-sm text-violet-100">
              Track your discovery activities, strengths, stream clarity, and higher-education roadmap in one safe space.
            </p>
          </div>
          {st && (
            <Link
              href={
                st.stage === 'grades_3_7'
                  ? '/programs/school-career/potential-discovery'
                  : st.stage === 'grades_8_10'
                    ? '/programs/school-career/stream-clarity'
                    : '/programs/school-career/degree-guidance'
              }
              className="rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-violet-800 shadow-sm hover:bg-violet-50"
            >
              Open My Grade Pathway →
            </Link>
          )}
        </div>
      </section>

      {/* Onboarding / Profile Form */}
      <form onSubmit={handleSave} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-extrabold text-ink">Student Profile &amp; Parental Consent</h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Private by Default
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-xs font-bold text-mute">
            Student Name
            <input required value={studentName} onChange={(e) => setStudentName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs font-bold text-mute">
            Grade (3–12)
            <select value={gradeNumber} onChange={(e) => setGradeNumber(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink">
              {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                <option key={g} value={g}>Grade {g}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold text-mute">
            School Board
            <select value={board} onChange={(e) => setBoard(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink">
              <option>CBSE</option>
              <option>ICSE</option>
              <option>State Board</option>
              <option>IB / Cambridge</option>
            </select>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-bold text-mute">
            Interests (comma separated)
            <input value={interests} onChange={(e) => setInterests(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs font-bold text-mute">
            Favorite Subjects (comma separated)
            <input value={subjects} onChange={(e) => setSubjects(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink" />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-bold text-mute">
            Learning Style
            <select value={learningStyle} onChange={(e) => setLearningStyle(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink">
              <option>Visual &amp; Hands-on</option>
              <option>Reading &amp; Writing</option>
              <option>Experiments &amp; Building</option>
              <option>Group Discussion</option>
            </select>
          </label>
          <label className="text-xs font-bold text-mute">
            Authorized Parent / Guardian Email
            <input type="email" value={guardianEmail} onChange={(e) => setGuardianEmail(e.target.value)} placeholder="parent@example.com" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink" />
          </label>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-ink">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          Guardian / adult consent confirmed for age-appropriate career discovery (required for Grades 3–7).
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="submit" disabled={saving} className="rounded-xl bg-violet-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-60">
            {saving ? 'Saving...' : 'Save Student Profile'}
          </button>
          {st && (
            <button
              type="button"
              onClick={async () => {
                await schoolClient.deleteStudentData();
                toast.success('School Career student data deleted.');
                await load();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> Withdraw Consent &amp; Delete Student Data
            </button>
          )}
        </div>
      </form>

      {/* Progress & Discovery Portfolio */}
      {st && pot && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-ink">
                <Award className="h-5 w-5 text-violet-600" /> My Discovery Portfolio
              </h3>
              <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800">
                {pot.discoveryProgress}% Explored
              </span>
            </div>
            <p className="text-xs text-mute">{pot.safetyNote}</p>
            <div>
              <p className="text-xs font-bold uppercase text-mute">Demonstrated Strengths</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(pot.demonstratedStrengths || []).length === 0 ? (
                  <span className="text-xs text-mute">Complete discovery activities to surface strengths.</span>
                ) : (
                  pot.demonstratedStrengths.map((s: string) => (
                    <span key={s} className="rounded-xl bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800">{s}</span>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-3">
            <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-ink">
              <Compass className="h-5 w-5 text-violet-600" /> Student Progress Timeline
            </h3>
            {(data?.progressEvents || []).length === 0 ? (
              <p className="text-sm text-mute">No activity events recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {data.progressEvents.map((ev: any) => (
                  <li key={ev.id} className="flex items-start gap-2 text-xs text-ink">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-600" />
                    <span>{ev.label}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
