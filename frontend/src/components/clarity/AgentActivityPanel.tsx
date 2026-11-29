import { CheckCircle2, CircleDashed, Loader2, ShieldCheck, ShieldQuestion, XCircle } from 'lucide-react';
import type { AgentRun, AgentStepStatus, ReviewState } from '@/types/clarity';
import { Badge, type Tone } from './ui/Badge';

const STEP_ICON: Record<AgentStepStatus, React.ReactNode> = {
  pending: <CircleDashed className="h-4 w-4 text-violet-300" aria-hidden />,
  running: <Loader2 className="h-4 w-4 animate-spin text-violet-700 motion-reduce:animate-none" aria-hidden />,
  done: <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />,
  failed: <XCircle className="h-4 w-4 text-rose-600" aria-hidden />,
};
const STEP_TEXT: Record<AgentStepStatus, string> = { pending: 'waiting', running: 'in progress', done: 'done', failed: 'failed' };

const REVIEW: Record<ReviewState, { label: string; tone: Tone; Icon: typeof ShieldCheck }> = {
  not_required: { label: 'No review needed', tone: 'slate', Icon: ShieldCheck },
  pending: { label: 'Awaiting human review', tone: 'amber', Icon: ShieldQuestion },
  approved: { label: 'Reviewed and approved', tone: 'green', Icon: ShieldCheck },
  rejected: { label: 'Review rejected this', tone: 'rose', Icon: XCircle },
};

export function ReviewBadge({ state }: { state: ReviewState }) {
  const { label, tone, Icon } = REVIEW[state];
  return <Badge tone={tone}><Icon className="h-3.5 w-3.5" aria-hidden />{label}</Badge>;
}

const RUN_LABEL: Record<AgentRun['status'], string> = { queued: 'Queued', running: 'Working', awaiting_review: 'Waiting for review', completed: 'Finished', failed: 'Failed' };

export function AgentActivityPanel({ run }: { run: AgentRun }) {
  return (
    <section aria-label="Agent activity" className="rounded-2xl border border-violet-900/10 bg-lavender-50/80 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-ink">Agent activity</p>
        <Badge tone={run.status === 'failed' ? 'rose' : run.status === 'completed' ? 'green' : run.status === 'awaiting_review' ? 'amber' : 'violet'}>{RUN_LABEL[run.status]}</Badge>
      </div>
      <ol className="space-y-2" aria-live="polite">
        {run.steps.map((s) => (
          <li key={s.id} className="flex items-center gap-2.5 text-sm text-ink">
            {STEP_ICON[s.status]}<span>{s.label}</span><span className="sr-only">, {STEP_TEXT[s.status]}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
