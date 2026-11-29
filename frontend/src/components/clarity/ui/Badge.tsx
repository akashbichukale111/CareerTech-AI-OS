import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export type Tone = 'violet' | 'green' | 'amber' | 'rose' | 'slate';
const tones: Record<Tone, string> = {
  violet: 'bg-violet-500/12 text-violet-800',
  green: 'bg-emerald-500/14 text-emerald-800',
  amber: 'bg-amber-400/20 text-amber-900',
  rose: 'bg-rose-500/12 text-rose-800',
  slate: 'bg-slate-500/12 text-slate-700',
};

export function Badge({ tone = 'violet', className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)} {...rest} />;
}
