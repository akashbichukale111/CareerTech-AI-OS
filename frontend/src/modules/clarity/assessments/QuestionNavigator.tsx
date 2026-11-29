'use client';
import type { AssessmentQuestion, ResponseMap } from '@/types/clarity';
import { cn } from '@/components/clarity/ui/cn';
import { isAnswered } from './validation';

interface Props { questions: AssessmentQuestion[]; responses: ResponseMap; current: number; onJump: (i: number) => void; reviewing?: boolean }

export function QuestionNavigator({ questions, responses, current, onJump, reviewing }: Props) {
  return (
    <nav aria-label="Question navigation">
      <ul className="grid grid-cols-6 gap-2 sm:grid-cols-7 lg:grid-cols-5">
        {questions.map((q, i) => {
          const answered = isAnswered(q, responses[q.id]);
          const isCurrent = !reviewing && i === current;
          return (
            <li key={q.id}>
              <button
                type="button" onClick={() => onJump(i)} aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Question ${i + 1}, ${answered ? 'answered' : 'not answered'}${isCurrent ? ', current' : ''}`}
                className={cn('h-10 w-full rounded-xl border text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600',
                  isCurrent ? 'border-violet-800 bg-violet-800 text-white' : answered ? 'border-violet-400 bg-violet-500/15 text-violet-900' : 'border-violet-900/15 bg-white/80 text-mute hover:border-violet-400')}
              >{i + 1}</button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
