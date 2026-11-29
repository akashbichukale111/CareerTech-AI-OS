'use client';
import Link from 'next/link';
import { CheckCircle2, ClipboardList, Hourglass } from 'lucide-react';
import type { AssessmentSummary, AssessmentType } from '@/types/clarity';
import { ASSESSMENT_META } from '@/types/clarity/ui';
import { Badge } from './ui/Badge';
import { Button, buttonClass } from './ui/Button';
import { Card } from './ui/Card';
import { ProgressBar } from './ui/ProgressBar';
import { CLARITY_BASE } from '@/modules/clarity/routes';

interface Props { type: AssessmentType; summary?: AssessmentSummary; onStart: (type: AssessmentType) => void; starting?: boolean }

export function AssessmentCard({ type, summary, onStart, starting }: Props) {
  const meta = ASSESSMENT_META[type];
  const status = summary?.status ?? 'not_started';
  const done = status === 'completed' || status === 'submitted';
  const href = summary ? `${CLARITY_BASE}/assessments/${summary.id}` : '';
  const titleId = `asm-${type}`;
  return (
    <Card className="flex flex-col" role="group" aria-labelledby={titleId}>
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-500/12 text-violet-700" aria-hidden>{done ? <CheckCircle2 className="h-5 w-5" /> : status === 'in_progress' ? <Hourglass className="h-5 w-5" /> : <ClipboardList className="h-5 w-5" />}</span>
        {done ? <Badge tone="green">Completed</Badge> : status === 'in_progress' ? <Badge tone="amber">In progress</Badge> : <Badge tone="slate">Not started</Badge>}
      </div>
      <h3 id={titleId} className="mt-4 font-display text-lg font-bold text-ink">{meta.label}</h3>
      <p className="mt-1 text-sm text-mute">{meta.blurb}</p>
      {summary && status === 'in_progress' && (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-semibold text-mute">{summary.answered} of {summary.total} answered</p>
          <ProgressBar value={summary.answered} max={summary.total} label={`${meta.label} progress`} />
        </div>
      )}
      <div className="mt-auto pt-5">
        {summary ? (
          <Link href={href} className={buttonClass(done ? 'secondary' : 'primary', 'md', 'w-full sm:w-auto')}>
            {done ? 'View results' : 'Resume'}<span className="sr-only"> {meta.label}</span>
          </Link>
        ) : (
          <Button className="w-full sm:w-auto" loading={starting} onClick={() => onStart(type)}>Start<span className="sr-only"> {meta.label}</span></Button>
        )}
      </div>
    </Card>
  );
}
