/**
 * DEVELOPMENT DATA ONLY.
 * Used when NEXT_PUBLIC_CLARITY_API_MODE=mock. Nothing here is real user data or real labour-market data,
 * and it contains no statistics (salaries, growth rates, percentages). Remove with the mock/ folder when integrating.
 */
import type { AssessmentQuestion, AssessmentType, Career, LearningRecommendation, ProfileSkill } from '@/types/clarity';

export const SKILLS: Record<string, string> = {
  py: 'Python', sql: 'SQL', ds: 'Data structures', ml: 'Machine learning', stat: 'Statistics',
  js: 'JavaScript', react: 'React', cloud: 'Cloud fundamentals', sd: 'System design',
  comm: 'Communication', ux: 'UX research', sec: 'Security fundamentals',
};

export const SEED_SKILLS: (ProfileSkill & { history: { at: string; level: number }[] })[] = [
  { id: 'py', name: 'Python', level: 3, source: 'self_reported', history: [{ at: '2026-06-01', level: 2 }, { at: '2026-08-01', level: 3 }] },
  { id: 'sql', name: 'SQL', level: 3, source: 'self_reported', history: [{ at: '2026-06-01', level: 2 }, { at: '2026-09-01', level: 3 }] },
  { id: 'ds', name: 'Data structures', level: 3, source: 'self_reported', history: [] },
  { id: 'js', name: 'JavaScript', level: 3, source: 'self_reported', history: [{ at: '2026-06-01', level: 2 }, { at: '2026-10-01', level: 3 }] },
  { id: 'react', name: 'React', level: 2, source: 'self_reported', history: [] },
  { id: 'ml', name: 'Machine learning', level: 2, source: 'assessment', history: [{ at: '2026-07-01', level: 1 }, { at: '2026-10-15', level: 2 }] },
  { id: 'stat', name: 'Statistics', level: 2, source: 'self_reported', history: [] },
  { id: 'cloud', name: 'Cloud fundamentals', level: 1, source: 'self_reported', history: [] },
  { id: 'sd', name: 'System design', level: 2, source: 'self_reported', history: [] },
  { id: 'comm', name: 'Communication', level: 3, source: 'self_reported', history: [] },
  { id: 'ux', name: 'UX research', level: 1, source: 'self_reported', history: [] },
  { id: 'sec', name: 'Security fundamentals', level: 1, source: 'self_reported', history: [] },
];

const c = (id: string, requiredLevel: number, importance: 'core' | 'important' | 'helpful' = 'important') => ({ id, name: SKILLS[id] ?? id, requiredLevel, importance });

export interface MockCareer extends Career {
  /** Interest-dimension weights used by the mock ranking only. */
  weights: Record<string, number>;
}

export const CAREERS: MockCareer[] = [
  {
    id: 'ml-engineer', title: 'AI / ML engineer', category: 'Technology',
    description: 'Designs, trains and ships machine-learning models, and builds the services and data pipelines that keep them working in production.',
    responsibilities: ['Turn a business question into a measurable modelling task', 'Train and evaluate models on real data', 'Package models behind reliable APIs', 'Monitor models after release'],
    competencies: [c('py', 4, 'core'), c('ml', 4, 'core'), c('stat', 3), c('ds', 3), c('sql', 3), c('cloud', 3), c('sd', 3, 'helpful')],
    educationRequirements: ['Bachelor’s degree in computer science, engineering, mathematics or a related field', 'Portfolio of applied ML projects is commonly expected'],
    industries: ['Software and internet', 'Finance', 'Healthcare', 'Retail', 'Education technology'],
    industryNotes: 'Teams range from product squads embedding models in apps to research groups. Entry paths often start in software or data roles.',
    weights: { technical: 3, analytical: 3, structured: 1 },
  },
  {
    id: 'software-engineer', title: 'Software engineer', category: 'Technology',
    description: 'Builds and maintains the software people use, from interfaces to back-end services, working inside a team and a release process.',
    responsibilities: ['Break features into tasks and estimate them', 'Write, test and review code', 'Debug problems in production', 'Document decisions for teammates'],
    competencies: [c('ds', 4, 'core'), c('js', 4, 'core'), c('react', 3), c('sql', 3), c('sd', 3), c('comm', 3, 'helpful')],
    educationRequirements: ['Bachelor’s degree in computer science or equivalent practical experience', 'Evidence of shipped projects'],
    industries: ['Software and internet', 'Banking and fintech', 'Telecom', 'E-commerce', 'Public services'],
    weights: { technical: 3, structured: 2, analytical: 1 },
  },
  {
    id: 'data-analyst', title: 'Data analyst', category: 'Data',
    description: 'Turns raw data into answers for the people making decisions, using queries, statistics and clear reporting.',
    responsibilities: ['Query and clean data', 'Build dashboards and reports', 'Explain findings to non-technical audiences', 'Check data quality with data owners'],
    competencies: [c('sql', 4, 'core'), c('stat', 3, 'core'), c('py', 3), c('comm', 3)],
    educationRequirements: ['Bachelor’s degree in a quantitative or business field', 'Hands-on work with real datasets'],
    industries: ['Retail', 'Healthcare', 'Logistics', 'Marketing', 'Government'],
    weights: { analytical: 3, people: 1, structured: 1 },
  },
  {
    id: 'ux-designer', title: 'UX designer', category: 'Design',
    description: 'Researches how people use a product and designs flows and interfaces that make tasks easier to finish.',
    responsibilities: ['Run interviews and usability tests', 'Map user journeys', 'Prototype and iterate on interfaces', 'Work with engineers on delivery'],
    competencies: [c('ux', 4, 'core'), c('comm', 4, 'core'), c('js', 2, 'helpful')],
    educationRequirements: ['Degree in design, HCI, psychology or a related field, or a strong portfolio', 'Case studies that show process, not just visuals'],
    industries: ['Software and internet', 'Media', 'Banking and fintech', 'Healthcare'],
    weights: { creative: 3, people: 2 },
  },
  {
    id: 'cybersecurity-analyst', title: 'Cybersecurity analyst', category: 'Security',
    description: 'Watches systems for threats, investigates alerts and helps teams close weaknesses before they are exploited.',
    responsibilities: ['Monitor and triage security alerts', 'Investigate incidents', 'Review configurations against policy', 'Report risks clearly'],
    competencies: [c('sec', 4, 'core'), c('cloud', 3), c('py', 3), c('sd', 2, 'helpful')],
    educationRequirements: ['Bachelor’s degree in computer science, information security or similar', 'Industry certifications are common but vary by employer'],
    industries: ['Banking and fintech', 'Government', 'Telecom', 'Consulting'],
    weights: { structured: 3, technical: 2, analytical: 1 },
  },
  {
    id: 'product-manager', title: 'Product manager', category: 'Product',
    description: 'Decides what a team should build next by combining user needs, business goals and technical limits.',
    responsibilities: ['Gather and prioritise user problems', 'Write clear requirements', 'Align engineering, design and business teams', 'Measure whether releases worked'],
    competencies: [c('comm', 4, 'core'), c('stat', 3), c('ux', 3), c('sql', 2, 'helpful')],
    educationRequirements: ['Bachelor’s degree in any field', 'Experience working closely with a product team'],
    industries: ['Software and internet', 'E-commerce', 'Education technology', 'Fintech'],
    weights: { people: 3, analytical: 1, creative: 1 },
  },
];

/* ---------------- assessment templates ---------------- */

export interface TemplateQuestion extends AssessmentQuestion {
  /** dimension this question feeds (scale / correct-answer questions) */
  dim?: string;
  /** single_choice: option id -> dimension */
  optionDims?: Record<string, string>;
  /** aptitude: id of the correct option, never sent to the client */
  correct?: string;
}
export interface Template {
  title: string;
  description: string;
  dimLabels: Record<string, string>;
  max: number;
  questions: TemplateQuestion[];
}

const likert = (id: string, prompt: string, dim: string, minLabel: string, maxLabel: string): TemplateQuestion => ({
  id, prompt, kind: 'scale', required: true, dim, scale: { min: 1, max: 5, minLabel, maxLabel },
});
const choice = (id: string, prompt: string, options: string[], extra: Partial<TemplateQuestion> = {}): TemplateQuestion => ({
  id, prompt, kind: 'single_choice', required: true, options: options.map((label, i) => ({ id: `${id}-${i + 1}`, label })), ...extra,
});

export const TEMPLATES: Record<AssessmentType, Template> = {
  interest: {
    title: 'Interest assessment',
    description: 'Rate how much you would enjoy each kind of work. There are no right answers.',
    max: 5,
    dimLabels: { technical: 'Building things', analytical: 'Analysing', creative: 'Designing', people: 'Working with people', structured: 'Keeping order' },
    questions: [
      likert('int-1', 'Building software or tools that other people use', 'technical', 'Not for me', 'Love it'),
      likert('int-2', 'Looking for patterns and explanations in data', 'analytical', 'Not for me', 'Love it'),
      likert('int-3', 'Designing how a product looks and feels', 'creative', 'Not for me', 'Love it'),
      likert('int-4', 'Explaining ideas and helping a group agree', 'people', 'Not for me', 'Love it'),
      likert('int-5', 'Keeping systems safe, tidy and reliable', 'structured', 'Not for me', 'Love it'),
      likert('int-6', 'Deciding what a team should work on next', 'people', 'Not for me', 'Love it'),
      choice('int-7', 'Which project would you start first?', ['Prototype an app', 'Analyse a survey', 'Sketch a new onboarding flow', 'Audit an account-security checklist'], {
        optionDims: { 'int-7-1': 'technical', 'int-7-2': 'analytical', 'int-7-3': 'creative', 'int-7-4': 'structured' },
      }),
    ],
  },
  aptitude: {
    title: 'Aptitude assessment',
    description: 'Short reasoning questions. Take your time; there is no timer.',
    max: 5,
    dimLabels: { numerical: 'Numerical reasoning', logical: 'Logical reasoning', verbal: 'Verbal reasoning' },
    questions: [
      choice('apt-1', 'What comes next: 2, 6, 12, 20, ?', ['28', '30', '32', '36'], { dim: 'numerical', correct: 'apt-1-2' }),
      choice('apt-2', 'All dashboards are reports. Some reports are exported. Which statement must be true?', ['Every report is a dashboard', 'Some reports are dashboards', 'No dashboard is exported', 'All exported items are dashboards'], { dim: 'logical', correct: 'apt-2-2' }),
      choice('apt-3', 'Three people finish a task in 6 days. How many days would nine people need at the same pace?', ['1', '2', '3', '4'], { dim: 'numerical', correct: 'apt-3-2' }),
      choice('apt-4', 'Which word is closest in meaning to “concise”?', ['Brief', 'Vague', 'Lengthy', 'Careful'], { dim: 'verbal', correct: 'apt-4-1' }),
      choice('apt-5', 'Team A ships every 3 days and team B every 4. Both shipped today. In how many days will they next ship on the same day?', ['7', '10', '12', '24'], { dim: 'logical', correct: 'apt-5-3' }),
    ],
  },
  personality: {
    title: 'Work-style questionnaire',
    description: 'Tell us how you usually work. Answer by instinct, not by what sounds best.',
    max: 5,
    dimLabels: { structure: 'Preference for structure', collaboration: 'Collaboration', initiative: 'Initiative', adaptability: 'Adaptability' },
    questions: [
      likert('wrk-1', 'I like to plan my work before I start', 'structure', 'Disagree', 'Agree'),
      likert('wrk-2', 'I think best when I talk ideas through with others', 'collaboration', 'Disagree', 'Agree'),
      likert('wrk-3', 'I start tasks without waiting to be asked', 'initiative', 'Disagree', 'Agree'),
      likert('wrk-4', 'I stay comfortable when priorities change suddenly', 'adaptability', 'Disagree', 'Agree'),
      likert('wrk-5', 'I prefer clear rules and checklists', 'structure', 'Disagree', 'Agree'),
      likert('wrk-6', 'I enjoy giving teammates feedback', 'collaboration', 'Disagree', 'Agree'),
    ],
  },
  technical: {
    title: 'Technical skill assessment',
    description: 'Rate your current hands-on level in each skill, from 1 (just starting) to 5 (could teach it).',
    max: 5,
    dimLabels: { py: 'Python', sql: 'SQL', js: 'JavaScript', ds: 'Data structures', ml: 'Machine learning', cloud: 'Cloud fundamentals' },
    questions: [
      likert('tec-1', 'Python', 'py', 'Just starting', 'Could teach it'),
      likert('tec-2', 'SQL', 'sql', 'Just starting', 'Could teach it'),
      likert('tec-3', 'JavaScript', 'js', 'Just starting', 'Could teach it'),
      likert('tec-4', 'Data structures', 'ds', 'Just starting', 'Could teach it'),
      likert('tec-5', 'Machine learning', 'ml', 'Just starting', 'Could teach it'),
      likert('tec-6', 'Cloud fundamentals', 'cloud', 'Just starting', 'Could teach it'),
    ],
  },
};

/* ---------------- learning ---------------- */

export const LEARNING: LearningRecommendation[] = [
  { id: 'lr-py', kind: 'course', title: 'The Python Tutorial', provider: 'Python documentation', description: 'The official walkthrough of the language, from data types to modules.', url: 'https://docs.python.org/3/tutorial/', skills: ['py'], level: 'beginner', reason: 'Raises Python toward the level most data and ML roles ask for.' },
  { id: 'lr-sql', kind: 'course', title: 'SQLBolt interactive lessons', provider: 'SQLBolt', description: 'Short, hands-on lessons that build from SELECT queries to joins and aggregates.', url: 'https://sqlbolt.com/', skills: ['sql'], level: 'beginner', durationLabel: 'A few evenings' },
  { id: 'lr-ml', kind: 'course', title: 'Intro to Machine Learning', provider: 'Kaggle Learn', description: 'Build and validate your first models in a notebook.', url: 'https://www.kaggle.com/learn/intro-to-machine-learning', skills: ['ml', 'py'], level: 'beginner', reason: 'Machine learning is the largest gap for ML-focused roles.' },
  { id: 'lr-sk', kind: 'skill', title: 'scikit-learn user guide', provider: 'scikit-learn', description: 'Reference for the common supervised and unsupervised methods, with worked examples.', url: 'https://scikit-learn.org/stable/user_guide.html', skills: ['ml', 'stat'], level: 'intermediate' },
  { id: 'lr-stat', kind: 'course', title: 'Statistics and probability', provider: 'Khan Academy', description: 'Distributions, sampling and inference explained step by step.', url: 'https://www.khanacademy.org/math/statistics-probability', skills: ['stat'], level: 'beginner' },
  { id: 'lr-react', kind: 'course', title: 'Learn React', provider: 'react.dev', description: 'The official guided tutorial and reference for components, state and effects.', url: 'https://react.dev/learn', skills: ['react', 'js'], level: 'beginner' },
  { id: 'lr-sd', kind: 'path', title: 'The System Design Primer', provider: 'Open source (GitHub)', description: 'A structured reading list on how large systems are put together.', url: 'https://github.com/donnemartin/system-design-primer', skills: ['sd'], level: 'intermediate' },
  { id: 'lr-path', kind: 'path', title: 'Developer roadmaps', provider: 'roadmap.sh', description: 'Community-maintained maps of what to learn, in what order, for common technology roles.', url: 'https://roadmap.sh/', skills: ['ds', 'cloud', 'sec'], level: 'beginner' },
  { id: 'lr-proj-1', kind: 'project', title: 'Predict outcomes from a public dataset', description: 'Pick an open dataset, clean it, train two models and write up which one you would trust and why.', skills: ['ml', 'py', 'stat'], level: 'intermediate', reason: 'A written comparison is the kind of evidence hiring teams look for.' },
  { id: 'lr-proj-2', kind: 'project', title: 'Ship a small API with tests', description: 'Wrap a model or a SQL query behind an HTTP endpoint, add tests, and deploy it somewhere reachable.', skills: ['cloud', 'sd', 'py'], level: 'intermediate' },
];
