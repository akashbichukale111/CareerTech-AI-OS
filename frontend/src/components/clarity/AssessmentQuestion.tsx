'use client';
import type { AssessmentQuestion as Q, ResponseValue } from '@/types/clarity';
import { cn } from './ui/cn';
import { TextArea } from './ui/Field';

interface Props { question: Q; value: ResponseValue | undefined; onChange: (v: ResponseValue) => void; error?: string; position?: string }

const choiceClass = (checked: boolean) =>
  cn('flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-violet-600', checked ? 'border-violet-600 bg-violet-500/12 text-violet-950' : 'border-violet-900/12 bg-white/80 text-ink hover:border-violet-400');

export function AssessmentQuestion({ question: q, value, onChange, error, position }: Props) {
  const errId = `${q.id}-err`;
  return (
    <fieldset aria-describedby={error ? errId : undefined} aria-invalid={error ? true : undefined} className="min-w-0">
      <legend className="mb-1 text-xs font-semibold text-mute">{position}{q.required ? '' : ' (optional)'}</legend>
      <p className="mb-1 font-display text-xl font-bold leading-snug text-ink sm:text-2xl" id={`${q.id}-prompt`}>{q.prompt}</p>
      {q.help && <p className="mb-3 text-sm text-mute">{q.help}</p>}

      {q.kind === 'scale' && q.scale && (
        <div className="mt-4">
          <div role="radiogroup" aria-labelledby={`${q.id}-prompt`} className="grid grid-cols-5 gap-2 sm:gap-3">
            {Array.from({ length: q.scale.max - q.scale.min + 1 }, (_, i) => q.scale!.min + i).map((n) => (
              <label key={n} className={cn(choiceClass(value === n), 'justify-center px-0 py-4 text-base')}>
                <input type="radio" name={q.id} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
                <span aria-hidden>{n}</span>
                <span className="sr-only">{n} of {q.scale!.max}{n === q.scale!.min ? `, ${q.scale!.minLabel}` : n === q.scale!.max ? `, ${q.scale!.maxLabel}` : ''}</span>
              </label>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-mute" aria-hidden><span>{q.scale.minLabel}</span><span>{q.scale.maxLabel}</span></div>
        </div>
      )}

      {q.kind === 'single_choice' && (
        <div role="radiogroup" aria-labelledby={`${q.id}-prompt`} className="mt-4 grid gap-2.5">
          {q.options?.map((o) => (
            <label key={o.id} className={choiceClass(value === o.id)}>
              <input type="radio" name={q.id} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="h-4 w-4 accent-violet-700" />
              {o.label}
            </label>
          ))}
        </div>
      )}

      {q.kind === 'multi_choice' && (
        <div role="group" aria-labelledby={`${q.id}-prompt`} className="mt-4 grid gap-2.5">
          {q.options?.map((o) => {
            const list = Array.isArray(value) ? value : [];
            const checked = list.includes(o.id);
            return (
              <label key={o.id} className={choiceClass(checked)}>
                <input type="checkbox" checked={checked} onChange={() => onChange(checked ? list.filter((x) => x !== o.id) : [...list, o.id])} className="h-4 w-4 accent-violet-700" />
                {o.label}
              </label>
            );
          })}
        </div>
      )}

      {q.kind === 'text' && (
        <div className="mt-4">
          <TextArea
            label={q.prompt} hideLabel rows={5} maxLength={q.maxLength} value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)} hint={q.maxLength ? `${typeof value === 'string' ? value.length : 0} of ${q.maxLength} characters` : undefined}
          />
        </div>
      )}

      {error && <p id={errId} role="alert" className="mt-3 text-sm font-semibold text-rose-700">{error}</p>}
    </fieldset>
  );
}
