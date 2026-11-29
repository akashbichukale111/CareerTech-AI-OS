import type { ReactNode } from 'react';
import { AlertTriangle, Compass, FlaskConical, ShieldAlert } from 'lucide-react';
import { Button } from './ui/Button';
import { Skeleton } from './ui/Skeleton';
import { cn } from './ui/cn';
import { PSYCHOMETRIC_NOTICE } from '@/types/clarity/ui';

export function EmptyState({ title, description, action, icon, className }: { title: string; description: string; action?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center rounded-3xl border border-dashed border-violet-400/50 bg-white/60 px-6 py-12 text-center', className)}>
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-violet-500/12 text-violet-700" aria-hidden>{icon ?? <Compass className="h-6 w-6" />}</div>
      <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-mute">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'This did not load', message, onRetry, className }: { title?: string; message: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn('flex flex-col items-center rounded-3xl border border-rose-300/70 bg-rose-50/80 px-6 py-10 text-center', className)}>
      <AlertTriangle className="mb-3 h-7 w-7 text-rose-600" aria-hidden />
      <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-rose-900/80">{message}</p>
      {onRetry && <Button className="mt-5" variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

type SkeletonVariant = 'cards' | 'list' | 'page' | 'chart';

export function LoadingSkeleton({ variant = 'cards', label = 'Loading' }: { variant?: SkeletonVariant; label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {variant === 'cards' && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 rounded-3xl" />)}</div>}
      {variant === 'list' && <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>}
      {variant === 'chart' && <Skeleton className="h-72 rounded-3xl" />}
      {variant === 'page' && (
        <div className="space-y-5">
          <Skeleton className="h-40 rounded-3xl" />
          <div className="grid gap-4 md:grid-cols-3"><Skeleton className="h-36 rounded-3xl" /><Skeleton className="h-36 rounded-3xl" /><Skeleton className="h-36 rounded-3xl" /></div>
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      )}
    </div>
  );
}

/** Shown on every screen that renders assessment output or questions. */
export function PsychometricNotice({ className }: { className?: string }) {
  return (
    <p className={cn('flex items-start gap-2 rounded-2xl bg-violet-500/10 px-4 py-3 text-sm text-violet-950', className)}>
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" aria-hidden />
      <span>{PSYCHOMETRIC_NOTICE}</span>
    </p>
  );
}

export function MockDataBanner() {
  return (
    <div role="note" className="flex items-center gap-2 border-b border-amber-300/60 bg-amber-100/80 px-4 py-2 text-xs font-semibold text-amber-950">
      <FlaskConical className="h-4 w-4 shrink-0" aria-hidden />
      Development data. Nothing on this screen comes from the real backend.
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-mute">{description}</p>}
      </div>
      {actions}
    </div>
  );
}
