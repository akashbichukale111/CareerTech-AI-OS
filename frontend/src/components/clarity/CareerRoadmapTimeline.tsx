'use client';
import { CheckCircle2, Circle, Lightbulb, PlayCircle } from 'lucide-react';
import type { Horizon, Milestone, Roadmap } from '@/types/clarity';
import { HORIZON_LABEL, MILESTONE_STATUS_LABEL } from '@/types/clarity/ui';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { ProgressBar } from './ui/ProgressBar';
import { cn } from './ui/cn';

interface Props {
  roadmap: Roadmap;
  busyMilestoneId?: string | null;
  onToggleTask: (milestone: Milestone, taskId: string, done: boolean) => void;
  onCompleteMilestone: (milestone: Milestone) => void;
}

const ORDER: Horizon[] = ['short', 'medium', 'long'];
const tone = { not_started: 'slate', in_progress: 'amber', completed: 'green' } as const;

export function CareerRoadmapTimeline({ roadmap, busyMilestoneId, onToggleTask, onCompleteMilestone }: Props) {
  return (
    <ol className="relative space-y-8 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-0.5 before:bg-violet-400/40" aria-label={`${roadmap.title} milestones`}>
      {ORDER.flatMap((h) => roadmap.milestones.filter((m) => m.horizon === h).map((m, idx) => ({ m, h, first: idx === 0 }))).map(({ m, h, first }) => {
        const done = m.tasks.filter((t) => t.done).length;
        const busy = busyMilestoneId === m.id;
        const hid = `ms-${m.id}`;
        return (
          <li key={m.id} className="relative pl-12">
            <span className={cn('absolute left-0 top-1 grid h-8 w-8 place-items-center rounded-full border-2 bg-white', m.status === 'completed' ? 'border-emerald-500 text-emerald-600' : m.status === 'in_progress' ? 'border-violet-600 text-violet-700' : 'border-violet-300 text-violet-400')} aria-hidden>
              {m.status === 'completed' ? <CheckCircle2 className="h-5 w-5" /> : m.status === 'in_progress' ? <PlayCircle className="h-5 w-5" /> : <Circle className="h-4 w-4" />}
            </span>
            {first && <p className="mb-2 text-sm font-bold text-violet-800">{HORIZON_LABEL[h].title}<span className="ml-2 font-medium text-mute">{m.targetLabel ?? HORIZON_LABEL[h].span}</span></p>}
            <article aria-labelledby={hid} className="rounded-3xl border border-violet-900/10 bg-white/85 p-5 shadow-glass">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 id={hid} className="font-display text-lg font-bold text-ink">{m.title}</h3>
                <Badge tone={tone[m.status]}>{MILESTONE_STATUS_LABEL[m.status]}</Badge>
              </div>
              <p className="mt-1 text-sm text-mute">{m.description}</p>

              <div className="mt-4">
                <p className="mb-1.5 text-xs font-semibold text-mute">{done} of {m.tasks.length} tasks done</p>
                <ProgressBar value={done} max={m.tasks.length || 1} label={`${m.title} task progress`} />
              </div>

              <fieldset className="mt-4" disabled={busy}>
                <legend className="sr-only">Tasks for {m.title}</legend>
                <ul className="space-y-1">
                  {m.tasks.map((t) => (
                    <li key={t.id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 text-sm hover:bg-violet-500/8 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-violet-600">
                        <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-violet-700" checked={t.done} onChange={(e) => onToggleTask(m, t.id, e.target.checked)} />
                        <span className={cn('text-ink', t.done && 'text-mute line-through')}>{t.title}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>

              {m.projects?.map((p) => (
                <div key={p.id} className="mt-4 flex gap-3 rounded-2xl bg-violet-500/10 p-4">
                  <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-violet-700" aria-hidden />
                  <div><p className="text-sm font-bold text-ink">Project idea: {p.title}</p><p className="text-sm text-mute">{p.description}</p></div>
                </div>
              ))}

              {m.status !== 'completed' && (
                <div className="mt-4"><Button size="sm" variant="secondary" loading={busy} onClick={() => onCompleteMilestone(m)}>Mark milestone complete<span className="sr-only">: {m.title}</span></Button></div>
              )}
            </article>
          </li>
        );
      })}
    </ol>
  );
}
