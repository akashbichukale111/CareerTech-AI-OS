'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { HeartHandshake } from 'lucide-react';
import { schoolClient } from '@/modules/school_career/client';
import { toUserMessage } from '@/services/clarity';

export default function CounsellorDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [studentEmail, setStudentEmail] = useState('');
  const [noteText, setNoteText] = useState<Record<string, string>>({});
  const [recText, setRecText] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await schoolClient.getCounsellorDashboard();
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

  const handleAssign = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await schoolClient.assignCounsellor(studentEmail.trim());
      setStudentEmail('');
      toast.success('Student assigned to your counsellor workspace.');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  };

  if (loading) return <div className="h-48 animate-pulse rounded-3xl bg-white" />;

  return (
    <div className="space-y-6">
      <form onSubmit={handleAssign} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <HeartHandshake className="h-5 w-5 text-violet-700" />
          <h2 className="font-display text-lg font-extrabold text-ink">Counsellor Review Workspace</h2>
        </div>
        <p className="text-xs text-mute">Review assigned student reports and record human guidance notes with audit logging.</p>
        <div className="flex flex-wrap gap-2">
          <input
            type="email"
            required
            value={studentEmail}
            onChange={(e) => setStudentEmail(e.target.value)}
            placeholder="Assigned student's email"
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-xl bg-violet-700 px-5 py-2 text-xs font-bold text-white">
            Assign Student
          </button>
        </div>
      </form>

      {(data?.assignedStudents || []).map((item: any) => (
        <article key={item.student.id} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-ink">{item.student.studentName} (Grade {item.student.gradeNumber})</h3>
              <p className="text-xs text-mute">Interests: {(item.student.interests || []).join(', ') || 'None'}</p>
            </div>
            <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800">{item.followUpStatus}</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={noteText[item.student.id] || ''}
              onChange={(e) => setNoteText({ ...noteText, [item.student.id]: e.target.value })}
              placeholder="Counselling summary..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={recText[item.student.id] || ''}
              onChange={(e) => setRecText({ ...recText, [item.student.id]: e.target.value })}
              placeholder="Actionable recommendations..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!noteText[item.student.id]) return;
              await schoolClient.addCounsellorNote({
                studentId: item.student.id,
                summary: noteText[item.student.id],
                recommendations: recText[item.student.id] || '',
                shareWithParent: true,
              });
              setNoteText({ ...noteText, [item.student.id]: '' });
              setRecText({ ...recText, [item.student.id]: '' });
              toast.success('Counselling review saved & shared with authorized parent.');
              await load();
            }}
            className="rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white"
          >
            Save Counselling Review
          </button>
        </article>
      ))}
    </div>
  );
}
