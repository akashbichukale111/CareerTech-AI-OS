import { describe, expect, it } from 'vitest';
import type { AssessmentQuestion } from '@/types/clarity';
import { describeAnswer, isAnswered, validateAll, validateQuestion } from './validation';

const scale: AssessmentQuestion = { id: 's', prompt: 'p', kind: 'scale', required: true, scale: { min: 1, max: 5, minLabel: 'a', maxLabel: 'b' } };
const text: AssessmentQuestion = { id: 't', prompt: 'p', kind: 'text', required: true, minLength: 10, maxLength: 20 };
const multi: AssessmentQuestion = { id: 'm', prompt: 'p', kind: 'multi_choice', required: false, options: [{ id: 'x', label: 'Ex' }, { id: 'y', label: 'Why' }] };

describe('assessment form validation', () => {
  it('treats blank, whitespace and empty arrays as unanswered', () => {
    expect(isAnswered(text, undefined)).toBe(false);
    expect(isAnswered(text, '   ')).toBe(false);
    expect(isAnswered(multi, [])).toBe(false);
    expect(isAnswered(scale, 0)).toBe(true);
  });
  it('requires required questions only', () => {
    expect(validateQuestion(scale, undefined)).toMatch(/Answer this question/);
    expect(validateQuestion(multi, undefined)).toBeUndefined();
  });
  it('enforces text length limits on trimmed input', () => {
    expect(validateQuestion(text, '  short  ')).toBe('Write at least 10 characters.');
    expect(validateQuestion(text, 'x'.repeat(21))).toBe('Keep this under 20 characters.');
    expect(validateQuestion(text, 'long enough text')).toBeUndefined();
  });
  it('rejects scale values outside the range', () => {
    expect(validateQuestion(scale, 9)).toBe('Choose a value on the scale.');
    expect(validateQuestion(scale, 3)).toBeUndefined();
  });
  it('validates everything at once', () => {
    expect(Object.keys(validateAll([scale, text, multi], { s: 4 }))).toEqual(['t']);
  });
  it('describes answers for the review step', () => {
    expect(describeAnswer(scale, undefined)).toBe('Not answered');
    expect(describeAnswer(scale, 4)).toBe('4 of 5');
    expect(describeAnswer(multi, ['x', 'y'])).toBe('Ex, Why');
  });
});
