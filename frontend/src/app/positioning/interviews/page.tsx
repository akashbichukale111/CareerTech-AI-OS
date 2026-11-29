'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { MessageSquareCode, Send } from 'lucide-react';
import { toast } from 'sonner';
import { PositioningShell } from '@/modules/positioning/PositioningShell';
import { posClient } from '@/modules/positioning/client';
import { Card } from '@/components/clarity/ui/Card';
import { toUserMessage } from '@/services/clarity';

function InterviewsInner() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [active, setActive] = useState<any>(null);
  const [interviewType, setInterviewType] = useState('technical');
  const [targetRole, setTargetRole] = useState('AI / LLM Engineer');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [answers, setAnswers] = useState<Record<string, string>>({});

  async function load(selectId?: string) {
    const list = await posClient.listInterviews();
    setSessions(list);
    const picked = selectId ? list.find((s) => s.id === selectId) : list[0];
    if (picked) setActive(picked);
  }
  useEffect(() => { void load(); }, []);

  async function handleStart(e: FormEvent) {
    e.preventDefault();
    try {
      const s = await posClient.createInterview({ interviewType, targetRole, difficulty });
      toast.success('Mock interview started.');
      await load(s.id);
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  async function handleAnswer(qid: string) {
    if (!active) return;
    const text = (answers[qid] ?? '').trim();
    if (text.length < 5) return toast.error('Please write a fuller answer (at least 5 characters).');
    try {
      const updated = await posClient.submitAnswer(active.id, { questionId: qid, answerText: text });
      setActive(updated);
      toast.success('Answer evaluated.');
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  async function handleFinalize() {
    if (!active) return;
    try {
      const updated = await posClient.evaluateInterview(active.id);
      setActive(updated);
      toast.success(`Session completed — Overall Score: ${updated.overallScore}/100`);
      await load(updated.id);
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">Start Mock Interview</h2>
        <form onSubmit={handleStart} className="grid gap-3 sm:grid-cols-4">
          <select value={interviewType} onChange={(e) => setInterviewType(e.target.value)} className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm">
            <option value="technical">Technical Interview</option>
            <option value="hr">HR Interview</option>
            <option value="behavioral">Behavioral (STAR)</option>
            <option value="role_specific">Role-Specific</option>
            <option value="project_based">Project-Based</option>
            <option value="resume_based">Resume-Based</option>
          </select>
          <input type="text" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Target role" className="rounded-xl border border-orange-200 px-3 py-2 text-sm" />
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm">
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-sm font-semibold text-white">
            <MessageSquareCode className="h-4 w-4" /> Start Session
          </button>
        </form>
      </Card>

      {active && (
        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">{active.interviewType.replace('_', ' ').toUpperCase()} · {active.targetRole}</h3>
              <p className="text-xs text-mute">Status: {active.status} {active.overallScore !== null ? `· Overall Score: ${active.overallScore}/100` : ''}</p>
            </div>
            {active.status !== 'completed' && (
              <button type="button" onClick={() => void handleFinalize()} className="rounded-full bg-orange-600 px-4 py-2 text-xs font-semibold text-white">
                Finalize Session Score
              </button>
            )}
          </div>

          <div className="space-y-4">
            {active.questions.map((q: any, idx: number) => (
              <div key={q.id} className="rounded-2xl border border-orange-100 bg-orange-50/40 p-4 space-y-2.5">
                <p className="text-xs font-bold uppercase text-orange-700">Q{idx + 1} · {q.category}</p>
                <p className="text-sm font-semibold text-ink">{q.prompt}</p>
                <textarea
                  rows={3}
                  value={answers[q.id] ?? q.answerText ?? ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Write your structured answer…"
                  className="w-full rounded-xl border border-orange-200 bg-white p-3 text-sm"
                />
                <button type="button" onClick={() => void handleAnswer(q.id)} className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-4 py-1.5 text-xs font-semibold text-white">
                  <Send className="h-3.5 w-3.5" /> Submit &amp; Evaluate
                </button>
                {q.evaluation && (
                  <div className="rounded-xl border border-emerald-200 bg-white p-3 text-xs space-y-1">
                    <p className="font-bold text-emerald-800">Score: {q.evaluation.score}/100</p>
                    <p className="text-ink">{q.evaluation.clarityFeedback}</p>
                    {q.evaluation.missingConcepts?.length > 0 && (
                      <p className="text-amber-800">Missing concepts: {q.evaluation.missingConcepts.join(', ')}</p>
                    )}
                    <p className="text-mute">{q.evaluation.suggestedImprovement}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {sessions.length > 1 && (
        <Card className="p-6">
          <h3 className="font-display text-base font-bold text-ink">Interview History &amp; Performance</h3>
          <div className="mt-3 space-y-2">
            {sessions.map((s) => (
              <button key={s.id} type="button" onClick={() => setActive(s)} className="flex w-full items-center justify-between rounded-xl border border-orange-100 px-4 py-2.5 text-left text-xs hover:bg-orange-50">
                <span className="font-semibold text-ink">{s.interviewType} · {s.targetRole}</span>
                <span className="font-bold text-orange-700">{s.overallScore !== null ? `${s.overallScore}/100` : s.status}</span>
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export default function InterviewsPage() {
  return <PositioningShell><InterviewsInner /></PositioningShell>;
}
