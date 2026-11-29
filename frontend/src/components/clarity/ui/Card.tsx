import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('min-w-0 rounded-3xl border border-violet-900/10 bg-white/80 p-5 shadow-glass backdrop-blur-md sm:p-6', className)} {...rest} />;
}

export function SectionCard({ title, description, action, children, className, headingId }: { title: string; description?: string; action?: ReactNode; children: ReactNode; className?: string; headingId?: string }) {
  return (
    <Card className={className} role="region" aria-labelledby={headingId}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="font-display text-lg font-bold text-ink">{title}</h2>
          {description && <p className="mt-0.5 max-w-prose text-sm text-mute">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}
