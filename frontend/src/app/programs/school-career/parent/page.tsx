'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ShieldCheck, Users } from 'lucide-react';
import { schoolClient } from '@/modules/school_career/client';
import { toUserMessage } from '@/services/clarity';

export default function ParentDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [studentEmail, setStudentEmail] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await schoolClient.getParentDashboard();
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

  const handleLink = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await schoolClient.linkParent({ studentEmail: studentEmail.trim() });
      setStudentEmail('');
      toast.success('Linked to student profile!');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  };

  if (loading) return <div className="h-48 animate-pulse rounded-3xl bg-white" />;

  return (
    <div className="space-y-6">
      <form onSubmit={handleLink} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-violet-700" />
          <h2 className="font-display text-lg font-extrabold text-ink">Link Authorized Student Profile</h2>
        </div>
        <p className="text-xs text-mute">
          For child safety, you can only link students who listed your email as their authorized guardian in Student Onboarding.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="email"
            required
            value={studentEmail}
            onChange={(e) => setStudentEmail(e.target.value)}
            placeholder="Student's registered email"
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-xl bg-violet-700 px-5 py-2 text-xs font-bold text-white">
            Link Student
          </button>
        </div>
      </form>

      {(data?.linkedStudents || []).length === 0 ? (
        <div className="rounded-3xl border border-dashed border-violet-200 bg-white p-8 text-center text-sm text-mute">
          No linked student profiles yet.
        </div>
      ) : (
        <div className="space-y-4">
          {data.linkedStudents.map((item: any) => (
            <article key={item.linkId} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-extrabold text-ink">{item.student.studentName}</h3>
                  <p className="text-xs text-mute">Grade {item.student.gradeNumber} · {item.student.board} · {item.completedActivities} activities completed</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800">
                  <ShieldCheck className="h-3.5 w-3.5" /> {item.student.isPrivate ? 'Private' : 'Controlled'}
                </span>
              </div>

              <div className="flex flex-wrap gap-4 text-xs font-semibold">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.student.guardianConsentGranted}
                    onChange={async (e) => {
                      await schoolClient.updateParentControls({ studentId: item.student.id, guardianConsentGranted: e.target.checked });
                      toast.success('Consent preference updated');
                      await load();
                    }}
                  />
                  Guardian Consent Active
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.student.isPrivate}
                    onChange={async (e) => {
                      await schoolClient.updateParentControls({ studentId: item.student.id, isPrivate: e.target.checked });
                      toast.success('Privacy preference updated');
                      await load();
                    }}
                  />
                  Keep Student Profile Private
                </label>
              </div>

              {(item.counsellorFeedback || []).length > 0 && (
                <div className="rounded-2xl bg-violet-50/70 p-4 space-y-1">
                  <p className="text-xs font-bold text-violet-900">Counsellor Feedback</p>
                  {item.counsellorFeedback.map((cf: any) => (
                    <p key={cf.id} className="text-xs text-ink">{cf.summary} {cf.recommendations && `— ${cf.recommendations}`}</p>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  value={notes[item.student.id] ?? item.discussionNotes ?? ''}
                  onChange={(e) => setNotes({ ...notes, [item.student.id]: e.target.value })}
                  placeholder="Parent-student discussion notes..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await schoolClient.updateParentControls({ studentId: item.student.id, discussionNotes: notes[item.student.id] ?? '' });
                    toast.success('Discussion note saved');
                    await load();
                  }}
                  className="rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white"
                >
                  Save Note
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
