import type { Assessment, AssessmentQuestion, ResponseMap, ResponseValue } from '@/types/clarity';

export function isAnswered(q: AssessmentQuestion, v: ResponseValue | undefined): boolean {
  if (v === undefined || v === null) return false;
  if (typeof v === 'string') return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return Number.isFinite(v);
}

/** Returns a message for a single question, or undefined when it is fine. */
export function validateQuestion(q: AssessmentQuestion, v: ResponseValue | undefined): string | undefined {
  if (!isAnswered(q, v)) return q.required ? 'Answer this question to continue.' : undefined;
  if (q.kind === 'text' && typeof v === 'string') {
    const len = v.trim().length;
    if (q.minLength && len < q.minLength) return `Write at least ${q.minLength} characters.`;
    if (q.maxLength && len > q.maxLength) return `Keep this under ${q.maxLength} characters.`;
  }
  if (q.kind === 'scale' && typeof v === 'number' && q.scale && (v < q.scale.min || v > q.scale.max)) return 'Choose a value on the scale.';
  return undefined;
}

export const flattenQuestions = (a: Pick<Assessment, 'sections'>): AssessmentQuestion[] => a.sections.flatMap((s) => s.questions);

export function validateAll(questions: AssessmentQuestion[], responses: ResponseMap): Record<string, string> {
  const out: Record<string, string> = {};
  for (const q of questions) { const m = validateQuestion(q, responses[q.id]); if (m) out[q.id] = m; }
  return out;
}

export function describeAnswer(q: AssessmentQuestion, v: ResponseValue | undefined): string {
  if (!isAnswered(q, v)) return 'Not answered';
  if (q.kind === 'scale' && typeof v === 'number') return `${v} of ${q.scale?.max ?? ''}`.trim();
  if (q.kind === 'single_choice') return q.options?.find((o) => o.id === v)?.label ?? String(v);
  if (q.kind === 'multi_choice' && Array.isArray(v)) return v.map((id) => q.options?.find((o) => o.id === id)?.label ?? id).join(', ');
  return String(v);
}
