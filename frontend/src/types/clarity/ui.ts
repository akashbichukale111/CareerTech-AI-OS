import type { AssessmentType, Horizon, MilestoneStatus, Priority } from './index';

export const ASSESSMENT_META: Record<AssessmentType, { label: string; blurb: string }> = {
  interest: { label: 'Interest assessment', blurb: 'What kinds of work you enjoy.' },
  aptitude: { label: 'Aptitude assessment', blurb: 'How you approach reasoning and problem solving.' },
  personality: { label: 'Work-style questionnaire', blurb: 'How you prefer to work with others and with tasks.' },
  technical: { label: 'Technical skill assessment', blurb: 'Where your hands-on skills stand today.' },
};
export const ASSESSMENT_ORDER: AssessmentType[] = ['interest', 'aptitude', 'personality', 'technical'];

export const PRIORITY_LABEL: Record<Priority, string> = { high: 'High priority', medium: 'Medium priority', low: 'Low priority' };
export const HORIZON_LABEL: Record<Horizon, { title: string; span: string }> = {
  short: { title: 'Short term', span: 'Next few weeks' },
  medium: { title: 'Medium term', span: 'A few months out' },
  long: { title: 'Long term', span: 'The bigger goal' },
};
export const MILESTONE_STATUS_LABEL: Record<MilestoneStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

export const PSYCHOMETRIC_NOTICE =
  'These questions give exploratory career guidance. They are not a clinical or scientifically validated diagnosis of your personality, ability or interests.';
