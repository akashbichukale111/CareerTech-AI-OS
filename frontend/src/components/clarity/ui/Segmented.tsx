'use client';
import { cn } from './cn';

interface Option<T extends string> { value: T; label: string }
interface Props<T extends string> { label: string; value: T; options: Option<T>[]; onChange: (v: T) => void; className?: string }

/** A radio group styled as pills. Uses native radios so arrow-key navigation works without extra code. */
export function Segmented<T extends string>({ label, value, options, onChange, className }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex flex-wrap gap-1 rounded-full bg-violet-500/10 p-1', className)}>
      {options.map((o) => (
        <label key={o.value} className={cn('cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-violet-600', value === o.value ? 'bg-white text-violet-800 shadow-sm' : 'text-mute hover:text-ink')}>
          <input type="radio" name={label} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
          {o.label}
        </label>
      ))}
    </div>
  );
}
