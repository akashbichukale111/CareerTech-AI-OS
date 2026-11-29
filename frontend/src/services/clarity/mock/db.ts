import type {
  ActivityItem, Assessment, AssessmentResults, AssessmentSummary, AssessmentType, Career, CareerMatch,
  ClarityProfile, Milestone, ProfileSkill, ResponseMap, Roadmap, SkillGapItem, SkillGapReport, Priority,
} from '@/types/clarity';
import { CAREERS, LEARNING, SEED_SKILLS, SKILLS, TEMPLATES, type MockCareer, type TemplateQuestion } from './data';

export interface StoredAssessment {
  id: string;
  type: AssessmentType;
  status: Assessment['status'];
  responses: ResponseMap;
  updatedAt: string;
  submittedAt?: string;
  results?: AssessmentResults;
}
export interface MockDb {
  seq: number;
  assessments: StoredAssessment[];
  roadmaps: Roadmap[];
  activities: ActivityItem[];
}

const KEY = 'clarity.mock.db.v1';

/* ---------- persistence (dev only) ---------- */

export function loadDb(storage: Storage | null, now: () => Date): MockDb {
  if (storage) {
    try {
      const raw = storage.getItem(KEY);
      if (raw) return JSON.parse(raw) as MockDb;
    } catch { /* fall through to seed */ }
  }
  const db = seed(now);
  saveDb(storage, db);
  return db;
}
export function saveDb(storage: Storage | null, db: MockDb): void {
  try { storage?.setItem(KEY, JSON.stringify(db)); } catch { /* storage full or blocked */ }
}
export const nextId = (db: MockDb, prefix: string) => `${prefix}-${(db.seq += 1)}`;

/* ---------- results computed from the actual answers ---------- */

export function computeResults(type: AssessmentType, responses: ResponseMap, at: string): AssessmentResults {
  const tpl = TEMPLATES[type];
  const buckets: Record<string, number[]> = {};
  const push = (dim: string | undefined, v: number) => { if (dim) (buckets[dim] ??= []).push(v); };
  for (const q of tpl.questions) {
    const r = responses[q.id];
    if (r === undefined) continue;
    if (q.kind === 'scale' && typeof r === 'number') push(q.dim, r);
    else if (q.kind === 'single_choice' && typeof r === 'string') {
      if (q.correct) push(q.dim, r === q.correct ? 5 : 0);
      else if (q.optionDims?.[r]) push(q.optionDims[r], 5);
    }
  }
  const dimensions = Object.entries(buckets).map(([key, vals]) => ({
    key,
    label: tpl.dimLabels[key] ?? key,
    value: Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10,
    max: tpl.max,
  }));
  const top = [...dimensions].sort((a, b) => b.value - a.value).slice(0, 2).map((d) => d.label.toLowerCase());
  return {
    dimensions,
    generatedAt: at,
    summary: top.length ? `Your answers were strongest for ${top.join(' and ')}.` : undefined,
    methodology: 'Each score is the average of your answers for that area on a 0 to 5 scale. It describes your answers only and is not a diagnosis.',
  };
}

export function answeredCount(type: AssessmentType, responses: ResponseMap): number {
  return TEMPLATES[type].questions.filter((q) => isAnswered(q, responses[q.id])).length;
}
export function isAnswered(q: TemplateQuestion, v: unknown): boolean {
  if (v === undefined || v === null) return false;
  if (typeof v === 'string') return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

export function publicAssessment(a: StoredAssessment): Assessment {
  const tpl = TEMPLATES[a.type];
  return {
    id: a.id, type: a.type, title: tpl.title, description: tpl.description, status: a.status,
    updatedAt: a.updatedAt, responses: a.responses, results: a.results,
    sections: [{
      id: `${a.type}-main`, title: tpl.title,
      // strip server-only fields (correct answers, dimension maps)
      questions: tpl.questions.map(({ dim: _d, optionDims: _o, correct: _c, ...q }) => q),
    }],
  };
}
export function summaryOf(a: StoredAssessment): AssessmentSummary {
  return { id: a.id, type: a.type, status: a.status, answered: answeredCount(a.type, a.responses), total: TEMPLATES[a.type].questions.length, updatedAt: a.updatedAt, submittedAt: a.submittedAt };
}

/* ---------- seed ---------- */

function seed(now: () => Date): MockDb {
  const iso = (d: number) => new Date(now().getTime() - d * 86_400_000).toISOString();
  const interest: ResponseMap = { 'int-1': 5, 'int-2': 4, 'int-3': 2, 'int-4': 3, 'int-5': 3, 'int-6': 3, 'int-7': 'int-7-1' };
  const technical: ResponseMap = { 'tec-1': 3, 'tec-2': 3, 'tec-3': 3, 'tec-4': 3, 'tec-5': 2, 'tec-6': 1 };
  const db: MockDb = {
    seq: 100,
    assessments: [
      { id: 'asm-1', type: 'interest', status: 'completed', responses: interest, updatedAt: iso(20), submittedAt: iso(20), results: computeResults('interest', interest, iso(20)) },
      { id: 'asm-2', type: 'technical', status: 'completed', responses: technical, updatedAt: iso(12), submittedAt: iso(12), results: computeResults('technical', technical, iso(12)) },
      { id: 'asm-3', type: 'aptitude', status: 'in_progress', responses: { 'apt-1': 'apt-1-2', 'apt-2': 'apt-2-2' }, updatedAt: iso(2) },
    ],
    roadmaps: [],
    activities: [
      { id: 'act-1', kind: 'assessment', title: 'Started the aptitude assessment', at: iso(2) },
      { id: 'act-2', kind: 'assessment', title: 'Completed the technical skill assessment', at: iso(12) },
      { id: 'act-3', kind: 'assessment', title: 'Completed the interest assessment', at: iso(20) },
    ],
  };
  const top = rankCareers(db)[0];
  if (top) {
    const rm = buildRoadmap(db, top.career, now);
    const first = rm.milestones[0];
    if (first?.tasks[0]) { first.tasks[0].done = true; first.status = 'in_progress'; }
    db.roadmaps.push(rm);
    db.activities.unshift({ id: 'act-4', kind: 'roadmap', title: `Created a roadmap for ${top.career.title}`, at: iso(1) });
  }
  return db;
}

/* ---------- derived views ---------- */

export const careerById = (id: string): MockCareer | undefined => CAREERS.find((c) => c.id === id);
export const toCareer = ({ weights: _w, ...c }: MockCareer): Career => c;

function completedDims(db: MockDb): Record<string, number> {
  const out: Record<string, number> = {};
  for (const a of db.assessments) if (a.status === 'completed') for (const d of a.results?.dimensions ?? []) out[d.key] = d.value;
  return out;
}

const levelOf = (skills: ProfileSkill[], id: string) => skills.find((s) => s.id === id)?.level ?? 0;
const priorityFor = (gap: number, core: boolean): Priority => (gap >= 2 || (core && gap >= 1) ? 'high' : gap === 1 ? 'medium' : 'low');

export function profileSkills(): ProfileSkill[] {
  return SEED_SKILLS.map(({ history: _h, ...s }) => s);
}

export function rankCareers(db: MockDb): { career: MockCareer; strengths: CareerMatch['strengths']; missing: CareerMatch['missing']; topInterests: string[] }[] {
  const dims = completedDims(db);
  if (!Object.keys(dims).length) return [];
  const skills = profileSkills();
  const rows = CAREERS.map((career) => {
    const affinity = Object.entries(career.weights).reduce((s, [d, w]) => s + w * (dims[d] ?? 0), 0);
    const fit = career.competencies.reduce((s, k) => s + Math.min(levelOf(skills, k.id), k.requiredLevel) / k.requiredLevel, 0) / career.competencies.length;
    const strengths: CareerMatch['strengths'] = career.competencies
      .filter((k) => levelOf(skills, k.id) >= k.requiredLevel)
      .map((k) => ({ name: k.name, detail: `You are at level ${levelOf(skills, k.id)}; the role asks for ${k.requiredLevel}.` }));
    const interestNames = Object.keys(career.weights).filter((d) => (dims[d] ?? 0) >= 4).map((d) => TEMPLATES.interest.dimLabels[d] ?? d);
    for (const n of interestNames) strengths.push({ name: `Interest in ${n.toLowerCase()}`, detail: 'From your interest assessment.' });
    const missing: CareerMatch['missing'] = career.competencies
      .filter((k) => levelOf(skills, k.id) < k.requiredLevel)
      .map((k) => ({ name: k.name, priority: priorityFor(k.requiredLevel - levelOf(skills, k.id), k.importance === 'core') }));
    return { career, strengths, missing, topInterests: interestNames, sort: affinity + fit * 10 };
  });
  return rows.sort((a, b) => b.sort - a.sort);
}

export function buildMatches(db: MockDb): CareerMatch[] {
  return rankCareers(db).map((r, i) => ({
    careerId: r.career.id, rank: i + 1, title: r.career.title, category: r.career.category,
    summary: r.career.description,
    score: null,
    explanation: `Ranked from your completed assessments and how your current skills compare with what this role asks for.${r.topInterests.length ? ` Your answers leaned toward ${r.topInterests.join(' and ').toLowerCase()}.` : ''}`,
    strengths: r.strengths, missing: r.missing,
  }));
}

export function buildSkillGaps(career: MockCareer, at: string): SkillGapReport {
  const skills = profileSkills();
  const items: SkillGapItem[] = career.competencies.map((k) => {
    const cur = levelOf(skills, k.id);
    return {
      skillId: k.id, name: k.name, category: undefined, currentLevel: cur, requiredLevel: k.requiredLevel,
      priority: priorityFor(Math.max(0, k.requiredLevel - cur), k.importance === 'core'),
      history: SEED_SKILLS.find((s) => s.id === k.id)?.history,
      resourceIds: LEARNING.filter((l) => l.skills.includes(k.id)).map((l) => l.id),
    };
  });
  return { careerId: career.id, careerTitle: career.title, generatedAt: at, items };
}

export function buildRoadmap(db: MockDb, career: MockCareer, now: () => Date): Roadmap {
  const report = buildSkillGaps(career, now().toISOString());
  const gaps = report.items.filter((i) => i.requiredLevel > i.currentLevel).sort((a, b) => (b.requiredLevel - b.currentLevel) - (a.requiredLevel - a.currentLevel));
  const t = (title: string, type: Milestone['tasks'][number]['type']) => ({ id: nextId(db, 'task'), title, type, done: false });
  const first = gaps[0];
  const second = gaps[1] ?? gaps[0];
  const ms = (m: Omit<Milestone, 'id' | 'status'>): Milestone => ({ id: nextId(db, 'ms'), status: 'not_started', ...m });
  const milestones: Milestone[] = [
    ms({
      horizon: 'short', title: first ? `Raise ${first.name} to level ${first.requiredLevel}` : 'Confirm your starting point',
      description: first ? `${first.name} is your largest gap for ${career.title}.` : 'You already meet the listed competencies. Check the role description for anything to deepen.',
      targetLabel: 'Next few weeks',
      tasks: first
        ? [t(`Work through one structured resource on ${first.name}`, 'learn'), t(`Write down 3 things you can now do with ${first.name}`, 'reflect'), t(`Complete a small exercise that uses ${first.name}`, 'practice')]
        : [t('Read the full role description', 'learn')],
    }),
    ms({
      horizon: 'medium', title: second ? `Show ${second.name} in a real project` : 'Build a portfolio project',
      description: 'Turn what you learned into something another person can look at.',
      targetLabel: 'A few months out',
      tasks: [t('Pick a project scope you can finish', 'reflect'), t('Build the first working version', 'project'), t('Write a short README explaining your decisions', 'practice')],
      projects: [{ id: nextId(db, 'proj'), title: `First portfolio project for ${career.title}`, description: `Build something small that uses ${career.competencies.slice(0, 2).map((k) => k.name).join(' and ')} together and publish the code.` }],
    }),
    ms({
      horizon: 'long', title: `Be ready to apply for ${career.title} roles`,
      description: 'Make your evidence easy to find and test your readiness with real people.',
      targetLabel: 'The bigger goal',
      tasks: [t('Ask someone in the field to review your project', 'reflect'), t('Retake the technical skill assessment', 'practice'), t('Shortlist roles that match your gaps and strengths', 'reflect')],
    }),
  ];
  return { id: nextId(db, 'rm'), careerId: career.id, title: `Path to ${career.title}`, createdAt: now().toISOString(), milestones };
}

export function buildProfile(db: MockDb): ClarityProfile {
  const skills = profileSkills();
  const base = { headline: 'Computer science student', educationLevel: 'Bachelor’s degree, final year', location: undefined as string | undefined };
  const checks: [string, string, boolean][] = [
    ['headline', 'Add a headline', !!base.headline], ['education', 'Add your education level', !!base.educationLevel],
    ['location', 'Add your location', !!base.location], ['skills', 'List at least five skills', skills.length >= 5],
    ['role', 'Describe your current role', true], ['assessment', 'Complete one assessment', db.assessments.some((a) => a.status === 'completed')],
  ];
  const done = checks.filter((c) => c[2]).length;
  return {
    id: 'mock-user', displayName: 'Akash', headline: base.headline, educationLevel: base.educationLevel,
    completion: { percent: Math.round((done / checks.length) * 100), missing: checks.filter((c) => !c[2]).map(([key, label]) => ({ key, label })) },
    skills,
    currentRole: { title: 'Software intern', industry: 'Software and internet', yearsExperience: 0, skills: skills.filter((s) => ['py', 'js', 'sql', 'ds', 'comm'].includes(s.id)) },
    assessments: db.assessments.map(summaryOf),
    activities: [...db.activities].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8),
  };
}
export { SKILLS };
