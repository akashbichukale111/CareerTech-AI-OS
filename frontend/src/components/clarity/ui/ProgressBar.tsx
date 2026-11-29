import { cn } from './cn';

interface Props { value: number; max?: number; label: string; className?: string; showValue?: boolean }

export function ProgressBar({ value, max = 100, label, className, showValue }: Props) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={cn('w-full', className)}>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)} className="h-2.5 overflow-hidden rounded-full bg-violet-500/15">
        <div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-violet-400 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
      </div>
      {showValue && <span className="sr-only">{Math.round(pct)} percent</span>}
    </div>
  );
}
