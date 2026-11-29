'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BarChart3, CheckCircle2, MessageSquare } from 'lucide-react';
import { gradClient } from '@/modules/graduate_launch/client';
import { toUserMessage } from '@/services/clarity';

export default function GraduatePracticePage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [category, setCategory] = useState<'aptitude' | 'communication'>('aptitude');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    gradClient.getCatalog().then((c) => setQuestions(c.practiceQuestions || [])).catch(() => undefined);
  }, []);

  const filtered = questions.filter((q) => q.category === category);

  const handleSubmit = async () => {
    try {
      const res = await gradClient.submitPractice({ category, answers });
      setResult(res);
      toast.success(`Score: ${res.correctCount}/${res.totalQuestions}`);
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <BarChart3 className="h-5 w-5 text-violet-700" /> Aptitude &amp; Communication Practice Lab
          </h2>
          <p className="text-xs text-mute">Practice quantitative, logical reasoning &amp; workplace communication, or open M02 Interview Coach.</p>
        </div>
        <Link href="/positioning/interviews" className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white">
          <MessageSquare className="h-3.5 w-3.5" /> Open M02 Mock Interview Coach
        </Link>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={() => { setCategory('aptitude'); setResult(null); }} className={`rounded-full px-4 py-2 text-xs font-bold ${category === 'aptitude' ? 'bg-violet-700 text-white' : 'bg-white border'}`}>
          Aptitude &amp; Reasoning
        </button>
        <button type="button" onClick={() => { setCategory('communication'); setResult(null); }} className={`rounded-full px-4 py-2 text-xs font-bold ${category === 'communication' ? 'bg-violet-700 text-white' : 'bg-white border'}`}>
          Communication &amp; HR
        </button>
      </div>

      <div className="space-y-4">
        {filtered.map((q) => (
          <div key={q.id} className="rounded-3xl border border-violet-900/10 bg-white p-5 shadow-xs space-y-3">
            <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700">{q.topic} · {q.difficulty}</span>
            <p className="font-semibold text-sm text-ink">{q.question}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt: any) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAnswers({ ...answers, [q.id]: opt.id })}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                    answers[q.id] === opt.id ? 'border-violet-700 bg-violet-50 text-violet-900' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button type="button" onClick={handleSubmit} className="rounded-xl bg-gradient-to-r from-violet-700 to-orange-500 px-6 py-2.5 text-xs font-bold text-white">
        Submit Practice Answers
      </button>

      {result && (
        <div className="rounded-3xl border border-violet-200 bg-white p-6 space-y-3">
          <h3 className="font-bold text-ink">Practice Review: {result.correctCount}/{result.totalQuestions} Correct</h3>
          {(result.details || []).map((d: any) => (
            <div key={d.id} className={`rounded-2xl p-3 text-xs ${d.isCorrect ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900'}`}>
              <p className="font-bold flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> {d.topic}: {d.isCorrect ? 'Correct' : 'Review'}</p>
              <p className="mt-1">{d.explanation}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
