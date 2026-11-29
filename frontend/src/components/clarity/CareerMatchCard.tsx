'use client';
import Link from 'next/link';
import { Bookmark, BookmarkCheck, CheckCircle2, CircleDashed } from 'lucide-react';
import type { CareerMatch } from '@/types/clarity';
import { PRIORITY_LABEL } from '@/types/clarity/ui';
import { Badge } from './ui/Badge';
import { Button, buttonClass } from './ui/Button';
import { Card } from './ui/Card';
import { cn } from './ui/cn';
import { CLARITY_BASE } from '@/modules/clarity/routes';

interface Props {
  match: CareerMatch;
  shortlisted: boolean;
  onToggleShortlist: (id: string) => void;
  comparing: boolean;
  onToggleCompare: (id: string) => void;
  compareDisabled?: boolean;
}

export function CareerMatchCard({ match, shortlisted, onToggleShortlist, comparing, onToggleCompare, compareDisabled }: Props) {
  const hid = `match-${match.careerId}`;
  return (
    <Card className="flex flex-col gap-4" role="article" aria-labelledby={hid}>
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-violet-900 font-display text-lg font-extrabold text-white" aria-label={`Rank ${match.rank}`}>{match.rank}</span>
        <div className="min-w-0 flex-1">
          <h3 id={hid} className="font-display text-xl font-bold text-ink">{match.title}</h3>
          <p className="text-sm text-mute">{match.category}</p>
        </div>
        {typeof match.score === 'number' && (
          <div className="text-right"><p className="font-display text-2xl font-extrabold text-violet-800">{Math.round(match.score)}</p><p className="text-xs text-mute">Server score</p></div>
        )}
      </div>

      <p className="text-sm text-mute">{match.explanation}</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-bold text-ink">Where you line up</p>
          {match.strengths.length === 0 ? <p className="text-sm text-mute">No listed strengths yet.</p> : (
            <ul className="space-y-1.5">{match.strengths.slice(0, 4).map((s) => (
              <li key={s.name} className="flex items-start gap-2 text-sm text-ink"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden /><span>{s.name}</span></li>
            ))}</ul>
          )}
        </div>
        <div>
          <p className="mb-2 text-sm font-bold text-ink">Still to build</p>
          {match.missing.length === 0 ? <p className="text-sm text-mute">No missing competencies.</p> : (
            <ul className="space-y-1.5">{match.missing.slice(0, 4).map((m) => (
              <li key={m.name} className="flex items-start gap-2 text-sm text-ink"><CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" aria-hidden /><span>{m.name} <Badge tone={m.priority === 'high' ? 'rose' : m.priority === 'medium' ? 'amber' : 'slate'} className="ml-1">{PRIORITY_LABEL[m.priority]}</Badge></span></li>
            ))}</ul>
          )}
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-violet-900/10 pt-4">
        <Link href={`${CLARITY_BASE}/discovery/${match.careerId}`} className={buttonClass('primary', 'sm')}>View role<span className="sr-only"> {match.title}</span></Link>
        <Button size="sm" variant="secondary" aria-pressed={shortlisted} onClick={() => onToggleShortlist(match.careerId)}>
          {shortlisted ? <BookmarkCheck className="h-4 w-4" aria-hidden /> : <Bookmark className="h-4 w-4" aria-hidden />}
          {shortlisted ? 'Shortlisted' : 'Shortlist'}<span className="sr-only"> {match.title}</span>
        </Button>
        <label className={cn('ml-auto flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-mute has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-violet-600', compareDisabled && !comparing && 'cursor-not-allowed opacity-50')}>
          <input type="checkbox" className="h-4 w-4 accent-violet-700" checked={comparing} disabled={compareDisabled && !comparing} onChange={() => onToggleCompare(match.careerId)} />
          Compare<span className="sr-only"> {match.title}</span>
        </label>
      </div>
    </Card>
  );
}
