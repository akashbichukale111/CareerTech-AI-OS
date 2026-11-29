import type { AgentRun, AgentStep, CreateAgentRunRequest, Milestone, ResponseMap } from '@/types/clarity';
import { CAREERS, LEARNING, TEMPLATES } from './data';
import {
  answeredCount, buildMatches, buildProfile, buildRoadmap, buildSkillGaps, careerById, computeResults, isAnswered,
  loadDb, nextId, profileSkills, publicAssessment, saveDb, summaryOf, toCareer, type MockDb,
} from './db';
import type { AssessmentType } from '@/types/clarity';

export interface MockTransportOptions {
  latencyMs?: number;
  /** Where to persist dev data. Defaults to localStorage in the browser, memory elsewhere. */
  storage?: Storage | null;
  now?: () => Date;
}

const STEP_MS = 900;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const fail = (status: number, message: string, extra: Record<string, unknown> = {}) => json(status, { message, ...extra });
const abortError = () => new DOMException('The request was aborted.', 'AbortError');

export function createMockTransport(options: MockTransportOptions = {}) {
  const latency = options.latencyMs ?? 250;
  const now = options.now ?? (() => new Date());
  const storage = options.storage !== undefined ? options.storage : typeof window !== 'undefined' ? window.localStorage : null;
  let db: MockDb | null = null;
  const runs = new Map<string, { createdAt: number; req: CreateAgentRunRequest }>();
  const get = () => (db ??= loadDb(storage, now));
  const persist = () => saveDb(storage, get());

  async function handle(method: string, path: string, query: URLSearchParams, body: unknown): Promise<Response> {
    const d = get();
    const seg = path.split('/').filter(Boolean);

    if (seg[0] === 'clarity') {
      if (seg[1] === 'profile' && method === 'GET') return json(200, buildProfile(d));

      if (seg[1] === 'assessments') {
        if (!seg[2] && method === 'POST') {
          const type = (body as { type?: AssessmentType } | undefined)?.type;
          if (!type || !(type in TEMPLATES)) return fail(422, 'Choose a valid assessment type.', { code: 'validation_error', fieldErrors: { type: 'Unknown assessment type' } });
          let a = d.assessments.find((x) => x.type === type && x.status === 'in_progress');
          if (!a) {
            a = { id: nextId(d, 'asm'), type, status: 'in_progress', responses: {}, updatedAt: now().toISOString() };
            d.assessments.push(a);
            d.activities.unshift({ id: nextId(d, 'act'), kind: 'assessment', title: `Started the ${TEMPLATES[type].title.toLowerCase()}`, at: now().toISOString() });
            persist();
          }
          return json(201, summaryOf(a));
        }
        const a = d.assessments.find((x) => x.id === seg[2]);
        if (!a) return fail(404, 'We could not find that assessment.');
        if (!seg[3] && method === 'GET') return json(200, publicAssessment(a));
        if (seg[3] === 'responses' && method === 'POST') {
          if (a.status === 'completed' || a.status === 'submitted') return fail(409, 'This assessment was already submitted.', { code: 'already_submitted' });
          const list = (body as { responses?: { questionId: string; value: ResponseMap[string] }[] } | undefined)?.responses;
          if (!Array.isArray(list)) return fail(422, 'Send the responses as a list.', { code: 'validation_error' });
          const valid = new Set(TEMPLATES[a.type].questions.map((q) => q.id));
          for (const r of list) if (valid.has(r.questionId)) a.responses[r.questionId] = r.value;
          a.updatedAt = now().toISOString();
          persist();
          return json(200, { savedAt: a.updatedAt, answered: answeredCount(a.type, a.responses) });
        }
        if (seg[3] === 'submit' && method === 'POST') {
          if (a.status === 'completed') return json(200, publicAssessment(a));
          const missing = TEMPLATES[a.type].questions.filter((q) => q.required && !isAnswered(q, a.responses[q.id]));
          if (missing.length) {
            return fail(422, `Answer the remaining ${missing.length} required question${missing.length === 1 ? '' : 's'} before submitting.`, {
              code: 'incomplete', fieldErrors: Object.fromEntries(missing.map((q) => [q.id, 'This question needs an answer'])),
            });
          }
          const at = now().toISOString();
          a.status = 'completed'; a.submittedAt = at; a.updatedAt = at; a.results = computeResults(a.type, a.responses, at);
          d.activities.unshift({ id: nextId(d, 'act'), kind: 'assessment', title: `Completed the ${TEMPLATES[a.type].title.toLowerCase()}`, at });
          persist();
          return json(200, publicAssessment(a));
        }
      }

      if (seg[1] === 'career-matches' && method === 'GET') {
        return json(200, { generatedAt: now().toISOString(), basedOnAssessmentIds: d.assessments.filter((a) => a.status === 'completed').map((a) => a.id), matches: buildMatches(d) });
      }
      if (seg[1] === 'careers' && seg[2] && method === 'GET') {
        const c = careerById(seg[2]);
        return c ? json(200, toCareer(c)) : fail(404, 'We could not find that career.');
      }
      if (seg[1] === 'skill-gaps' && method === 'GET') {
        const id = query.get('careerId') ?? buildMatches(d)[0]?.careerId;
        const c = id ? careerById(id) : undefined;
        return c ? json(200, buildSkillGaps(c, now().toISOString())) : fail(404, 'Complete an assessment to see your skill gaps.', { code: 'no_matches' });
      }
      if (seg[1] === 'roadmaps') {
        if (!seg[2] && method === 'GET') return json(200, { roadmaps: d.roadmaps });
        if (!seg[2] && method === 'POST') {
          const c = careerById((body as { careerId?: string } | undefined)?.careerId ?? '');
          if (!c) return fail(422, 'Choose a career for this roadmap.', { code: 'validation_error', fieldErrors: { careerId: 'Unknown career' } });
          const rm = buildRoadmap(d, c, now);
          d.roadmaps.unshift(rm);
          d.activities.unshift({ id: nextId(d, 'act'), kind: 'roadmap', title: `Created a roadmap for ${c.title}`, at: now().toISOString() });
          persist();
          return json(201, rm);
        }
        if (seg[3] === 'milestones' && seg[4] && method === 'PATCH') {
          const rm = d.roadmaps.find((r) => r.id === seg[2]);
          const ms = rm?.milestones.find((m) => m.id === seg[4]);
          if (!rm || !ms) return fail(404, 'We could not find that milestone.');
          const patch = body as { status?: Milestone['status']; tasks?: { id: string; done: boolean }[] };
          for (const t of patch.tasks ?? []) { const task = ms.tasks.find((x) => x.id === t.id); if (task) task.done = t.done; }
          const done = ms.tasks.filter((t) => t.done).length;
          ms.status = patch.status ?? (done === ms.tasks.length && done > 0 ? 'completed' : done > 0 ? 'in_progress' : 'not_started');
          if (patch.status === 'completed') ms.tasks.forEach((t) => (t.done = true));
          persist();
          return json(200, ms);
        }
      }
      if (seg[1] === 'learning-recommendations' && method === 'GET') return json(200, { recommendations: LEARNING });
    }

    if (seg[0] === 'agents' && seg[1] === 'runs') {
      if (!seg[2] && method === 'POST') {
        const req = body as CreateAgentRunRequest | undefined;
        if (!req?.input?.message?.trim()) return fail(422, 'Write a message first.', { code: 'validation_error', fieldErrors: { message: 'Required' } });
        const id = nextId(d, 'run');
        runs.set(id, { createdAt: now().getTime(), req });
        return json(201, runView(d, id));
      }
      if (seg[2] && method === 'GET') return runs.has(seg[2]) ? json(200, runView(d, seg[2])) : fail(404, 'We could not find that run.');
    }
    return fail(404, 'Unknown endpoint.', { code: 'not_found' });
  }

  function runView(d: MockDb, id: string): AgentRun {
    const r = runs.get(id)!;
    const labels = r.req.agent === 'transition_planner'
      ? ['Reading your current role', 'Comparing it with the target career', 'Drafting a transition plan']
      : ['Reading your profile', 'Checking matches and skill gaps', 'Drafting a reply', 'Collecting evidence'];
    const elapsed = now().getTime() - r.createdAt;
    const steps: AgentStep[] = labels.map((label, i) => ({
      id: `${id}-s${i + 1}`, label,
      status: elapsed >= (i + 1) * STEP_MS ? 'done' : elapsed >= i * STEP_MS ? 'running' : 'pending',
    }));
    const finished = elapsed >= labels.length * STEP_MS + 200;
    const base: AgentRun = { id, agent: r.req.agent, createdAt: new Date(r.createdAt).toISOString(), steps, review: { state: 'not_required' }, status: elapsed < STEP_MS ? 'queued' : 'running' };
    if (!finished) return base;
    if (r.req.input.message.includes('[fail]')) {
      return { ...base, steps: steps.map((s, i) => (i === steps.length - 1 ? { ...s, status: 'failed' as const } : s)), status: 'failed', error: { code: 'agent_failed', message: 'The assistant could not finish this request. Try again or rephrase it.' } };
    }
    const needsReview = r.req.agent === 'transition_planner';
    return { ...base, status: needsReview ? 'awaiting_review' : 'completed', review: needsReview ? { state: 'pending', note: 'A career advisor should review this plan before you rely on it.' } : { state: 'not_required' }, output: composeOutput(d, r.req) };
  }

  return async function transport(input: string, init?: RequestInit): Promise<Response> {
    if (init?.signal?.aborted) throw abortError();
    if (latency) await new Promise<void>((res, rej) => {
      const timer = setTimeout(res, latency);
      init?.signal?.addEventListener('abort', () => { clearTimeout(timer); rej(abortError()); }, { once: true });
    });
    const url = new URL(input, 'http://mock.local');
    const path = url.pathname.replace(/^\/api\/v1/, '');
    let body: unknown;
    if (typeof init?.body === 'string' && init.body) { try { body = JSON.parse(init.body); } catch { return fail(400, 'Malformed JSON body.'); } }
    return handle((init?.method ?? 'GET').toUpperCase(), path, url.searchParams, body);
  };
}

function composeOutput(d: MockDb, req: CreateAgentRunRequest): NonNullable<AgentRun['output']> {
  const matches = buildMatches(d);
  if (!matches.length) {
    return { text: 'There is nothing to base advice on yet. Complete at least one assessment and I can compare roles and skills for you.', sources: [] };
  }
  if (req.agent === 'transition_planner') {
    const target = careerById(String(req.input.context?.targetCareerId ?? '')) ?? careerById(matches[0]!.careerId)!;
    const gaps = buildSkillGaps(target, now0()).items.filter((i) => i.requiredLevel > i.currentLevel).sort((a, b) => (b.requiredLevel - b.currentLevel) - (a.requiredLevel - a.currentLevel));
    const shared = target.competencies.filter((k) => profileSkills().some((s) => s.id === k.id && s.level >= k.requiredLevel)).map((k) => k.name);
    return {
      text: [
        `Draft plan for moving toward ${target.title}.`,
        shared.length ? `Start from what already transfers: ${shared.join(', ')}.` : 'None of the required competencies are fully met yet, so begin with the basics.',
        gaps.length ? `Then close these gaps in order: ${gaps.slice(0, 3).map((g) => `${g.name} (level ${g.currentLevel} to ${g.requiredLevel})`).join(', ')}.` : 'There are no listed gaps.',
        'Finish with one project that shows these skills together, and ask someone working in the role to review it.',
      ].join('\n\n'),
      sources: [{ id: 'src-role', title: `Role profile: ${target.title}`, snippet: target.description }, { id: 'src-skills', title: 'Your current skill levels', snippet: 'From your profile and technical skill assessment.' }],
    };
  }
  const [a, b] = matches;
  const gap = a!.missing[0];
  return {
    text: [
      `Right now ${a!.title}${b ? ` and ${b.title} are` : ' is'} ranked highest for you, based on your completed assessments and current skills.`,
      gap ? `For ${a!.title}, the gap to close first is ${gap.name} (${gap.priority} priority).` : `You meet every listed competency for ${a!.title}.`,
      'A good next step is to open the roadmap and finish the first task there.',
    ].join('\n\n'),
    sources: [
      { id: 'src-1', title: 'Your career matches', snippet: a!.explanation },
      { id: 'src-2', title: `Role profile: ${a!.title}`, snippet: CAREERS.find((c) => c.id === a!.careerId)?.description },
    ],
  };
}
const now0 = () => new Date().toISOString();
