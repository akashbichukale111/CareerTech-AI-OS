import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { describe, expect, it, vi } from 'vitest';
import type { AssessmentQuestion as Q, CareerMatch, SkillGapItem } from '@/types/clarity';
import { AssessmentQuestion } from './AssessmentQuestion';
import { CareerMatchCard } from './CareerMatchCard';
import { SkillGapMatrix } from './SkillGapMatrix';
import { EmptyState, ErrorState, LoadingSkeleton, PsychometricNotice } from './States';
import { ReviewBadge } from './AgentActivityPanel';

const scaleQ: Q = { id: 'q1', prompt: 'How much do you enjoy building?', kind: 'scale', required: true, scale: { min: 1, max: 5, minLabel: 'Not for me', maxLabel: 'Love it' } };
const singleQ: Q = { id: 'q2', prompt: 'Pick one', kind: 'single_choice', required: true, options: [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }] };
const multiQ: Q = { id: 'q3', prompt: 'Pick several', kind: 'multi_choice', required: false, options: [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }] };
const textQ: Q = { id: 'q4', prompt: 'Tell us more', kind: 'text', required: true, maxLength: 50 };

const match: CareerMatch = { careerId: 'ml', rank: 1, title: 'ML engineer', category: 'Technology', summary: 's', score: null, explanation: 'Because.', strengths: [{ name: 'Python' }], missing: [{ name: 'Statistics', priority: 'high' }] };

describe('AssessmentQuestion', () => {
  it('selects a scale value and exposes labels to screen readers', async () => {
    const onChange = vi.fn();
    render(<AssessmentQuestion question={scaleQ} value={undefined} onChange={onChange} position="Question 1 of 7" />);
    expect(screen.getByRole('radiogroup', { name: scaleQ.prompt })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: /^4 of 5/ }));
    expect(onChange).toHaveBeenCalledWith(4);
    expect(screen.getByRole('radio', { name: /1 of 5, Not for me/ })).toBeInTheDocument();
  });
  it('supports single choice, multi choice and text input', async () => {
    const one = vi.fn(), many = vi.fn(), txt = vi.fn();
    const { rerender } = render(<AssessmentQuestion question={singleQ} value="a" onChange={one} />);
    expect(screen.getByRole('radio', { name: 'Alpha' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Beta' }));
    expect(one).toHaveBeenCalledWith('b');
    rerender(<AssessmentQuestion question={multiQ} value={['a']} onChange={many} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Beta' }));
    expect(many).toHaveBeenCalledWith(['a', 'b']);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Alpha' }));
    expect(many).toHaveBeenLastCalledWith([]);
    rerender(<AssessmentQuestion question={textQ} value="" onChange={txt} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Tell us more' }), 'hi');
    expect(txt).toHaveBeenCalled();
  });
  it('announces validation errors and marks the group invalid', () => {
    render(<AssessmentQuestion question={singleQ} value={undefined} onChange={() => {}} error="Answer this question to continue." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Answer this question to continue.');
    expect(screen.getByRole('group')).toHaveAttribute('aria-invalid', 'true');
  });
  it('is keyboard operable', async () => {
    const onChange = vi.fn();
    render(<AssessmentQuestion question={singleQ} value={undefined} onChange={onChange} />);
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(onChange).toHaveBeenCalledWith('a');
  });
});

describe('CareerMatchCard', () => {
  const props = { shortlisted: false, onToggleShortlist: vi.fn(), comparing: false, onToggleCompare: vi.fn() };
  it('shows no score when the server did not calculate one', () => {
    render(<CareerMatchCard match={match} {...props} />);
    expect(screen.queryByText(/Server score/)).not.toBeInTheDocument();
    expect(screen.queryByText('%')).not.toBeInTheDocument();
  });
  it('shows a score only when the server provided one', () => {
    render(<CareerMatchCard match={{ ...match, score: 82.4 }} {...props} />);
    expect(screen.getByText('82')).toBeInTheDocument();
    expect(screen.getByText('Server score')).toBeInTheDocument();
  });
  it('toggles shortlist and compare', async () => {
    const onToggleShortlist = vi.fn(), onToggleCompare = vi.fn();
    render(<CareerMatchCard match={match} {...props} onToggleShortlist={onToggleShortlist} onToggleCompare={onToggleCompare} />);
    await userEvent.click(screen.getByRole('button', { name: /Shortlist ML engineer/ }));
    expect(onToggleShortlist).toHaveBeenCalledWith('ml');
    await userEvent.click(screen.getByRole('checkbox', { name: /Compare ML engineer/ }));
    expect(onToggleCompare).toHaveBeenCalledWith('ml');
  });
  it('links to the role page', () => {
    render(<CareerMatchCard match={match} {...props} />);
    expect(screen.getByRole('link', { name: /View role ML engineer/ })).toHaveAttribute('href', '/clarity/discovery/ml');
  });
});

describe('SkillGapMatrix', () => {
  const items: SkillGapItem[] = [
    { skillId: 'py', name: 'Python', currentLevel: 4, requiredLevel: 4, priority: 'low' },
    { skillId: 'ml', name: 'Machine learning', currentLevel: 1, requiredLevel: 4, priority: 'high' },
  ];
  it('orders the biggest gap first and labels met skills', () => {
    render(<SkillGapMatrix items={items} />);
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('Machine learning');
    expect(rows[0]).toHaveTextContent('3 to go');
    expect(rows[1]).toHaveTextContent('Met');
    expect(rows[1]).toHaveTextContent('On track');
  });
});

describe('state components', () => {
  it('ErrorState offers a retry', async () => {
    const retry = vi.fn();
    render(<ErrorState message="Server down" onRetry={retry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Server down');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
  });
  it('LoadingSkeleton announces itself politely', () => {
    render(<LoadingSkeleton label="Loading things" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading things');
  });
  it('PsychometricNotice says the results are not a diagnosis', () => {
    render(<PsychometricNotice />);
    expect(screen.getByText(/not a clinical or scientifically validated diagnosis/i)).toBeInTheDocument();
  });
  it('ReviewBadge names every human-review state', () => {
    const { rerender } = render(<ReviewBadge state="pending" />);
    expect(screen.getByText('Awaiting human review')).toBeInTheDocument();
    rerender(<ReviewBadge state="approved" />);
    expect(screen.getByText('Reviewed and approved')).toBeInTheDocument();
    rerender(<ReviewBadge state="rejected" />);
    expect(screen.getByText('Review rejected this')).toBeInTheDocument();
  });
});

describe('accessibility (axe)', () => {
  it.each([
    ['scale question', <AssessmentQuestion key="a" question={scaleQ} value={3} onChange={() => {}} />],
    ['question with error', <AssessmentQuestion key="b" question={singleQ} value={undefined} onChange={() => {}} error="Required" />],
    ['text question', <AssessmentQuestion key="c" question={textQ} value="" onChange={() => {}} />],
    ['match card', <CareerMatchCard key="d" match={match} shortlisted={false} onToggleShortlist={() => {}} comparing={false} onToggleCompare={() => {}} />],
    ['gap matrix', <SkillGapMatrix key="e" items={[{ skillId: 'p', name: 'Python', currentLevel: 2, requiredLevel: 4, priority: 'high' }]} />],
    ['empty state', <EmptyState key="f" title="Nothing" description="Nothing here yet." />],
    ['error state', <ErrorState key="g" message="Oops" onRetry={() => {}} />],
  ])('%s has no violations', async (_n, ui) => {
    const { container } = render(<main>{ui}</main>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
