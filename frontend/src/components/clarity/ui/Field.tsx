import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> { label: string; error?: string; hint?: string; hideLabel?: boolean }

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea({ label, error, hint, hideLabel, className, id, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  const descId = `${fid}-desc`;
  return (
    <div>
      <label htmlFor={fid} className={cn('mb-1.5 block text-sm font-semibold text-ink', hideLabel && 'sr-only')}>{label}</label>
      <textarea
        ref={ref} id={fid} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? descId : undefined}
        className={cn('w-full rounded-2xl border bg-white/90 px-4 py-3 text-sm text-ink placeholder:text-mute/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600', error ? 'border-rose-500' : 'border-violet-900/15', className)}
        {...rest}
      />
      {(error || hint) && <p id={descId} role={error ? 'alert' : undefined} className={cn('mt-1.5 text-xs', error ? 'font-semibold text-rose-700' : 'text-mute')}>{error ?? hint}</p>}
    </div>
  );
});
