import type { ProfileCompletion } from '@/types/clarity';
import { Card } from './ui/Card';
import { CheckCircle2, Circle } from 'lucide-react';

function Ring({ percent }: { percent: number }) {
  const r = 38, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 96 96" className="h-24 w-24 shrink-0 -rotate-90" role="img" aria-label={`Profile ${percent} percent complete`}>
      <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(139,92,246,.18)" strokeWidth="9" />
      <circle cx="48" cy="48" r={r} fill="none" stroke="#6d28d9" strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} className="transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none" />
      <text x="48" y="48" textAnchor="middle" dominantBaseline="central" className="rotate-90 fill-ink font-display text-[22px] font-extrabold" style={{ transformOrigin: '48px 48px' }}>{percent}%</text>
    </svg>
  );
}

export function ProfileCompletionCard({ completion }: { completion?: ProfileCompletion }) {
  return (
    <Card role="region" aria-labelledby="pc-title">
      <h2 id="pc-title" className="font-display text-lg font-bold text-ink">Profile completion</h2>
      {!completion ? (
        <p className="mt-2 text-sm text-mute">Your completion score is not available yet. It is calculated by the server once your profile loads.</p>
      ) : (
        <div className="mt-3 flex items-center gap-4">
          <Ring percent={Math.round(completion.percent)} />
          <div className="min-w-0 flex-1">
            {completion.missing.length === 0 ? (
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800"><CheckCircle2 className="h-4 w-4" aria-hidden /> Your profile is complete.</p>
            ) : (
              <>
                <p className="text-sm text-mute">Still to add:</p>
                <ul className="mt-1.5 space-y-1">
                  {completion.missing.slice(0, 3).map((m) => (
                    <li key={m.key} className="flex items-center gap-2 text-sm font-semibold text-ink"><Circle className="h-3.5 w-3.5 text-violet-500" aria-hidden />{m.label}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
