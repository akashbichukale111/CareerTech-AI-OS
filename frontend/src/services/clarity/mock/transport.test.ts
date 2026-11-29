import { describe, expect, it } from 'vitest';
import { createClarityClient } from '../client';
import { ApiError } from '../errors';
import { createMockTransport } from './transport';

const fresh = () => createClarityClient({ transport: createMockTransport({ latencyMs: 0, storage: null, now: () => new Date('2026-11-27T10:00:00Z') }) });

describe('mock backend (development only)', () => {
  it('never invents a match score', async () => {
    const { matches } = await fresh().getCareerMatches();
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every((m) => m.score === null)).toBe(true);
    expect(matches.map((m) => m.rank)).toEqual(matches.map((_, i) => i + 1));
  });

  it('does not expose correct answers to the client', async () => {
    const a = await fresh().getAssessment('asm-3');
    expect(JSON.stringify(a)).not.toMatch(/correct|optionDims/);
  });

  it('rejects submitting an incomplete assessment with per-question errors', async () => {
    const err = await fresh().submitAssessment('asm-3').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(422);
    expect(Object.keys((err as ApiError).fieldErrors ?? {})).toEqual(['apt-3', 'apt-4', 'apt-5']);
  });

  it('computes results from the submitted answers', async () => {
    const c = fresh();
    await c.saveResponses('asm-3', { responses: [{ questionId: 'apt-3', value: 'apt-3-2' }, { questionId: 'apt-4', value: 'apt-4-1' }, { questionId: 'apt-5', value: 'apt-5-1' }] });
    const done = await c.submitAssessment('asm-3');
    expect(done.status).toBe('completed');
    const num = done.results!.dimensions.find((d) => d.key === 'numerical')!;
    expect(num.value).toBe(5); // apt-1 and apt-3 both correct
    const logical = done.results!.dimensions.find((d) => d.key === 'logical')!;
    expect(logical.value).toBe(2.5); // apt-2 correct, apt-5 wrong
  });

  it('saves and resumes answers', async () => {
    const c = fresh();
    const saved = await c.saveResponses('asm-3', { responses: [{ questionId: 'apt-3', value: 'apt-3-1' }] });
    expect(saved.answered).toBe(3);
    expect((await c.getAssessment('asm-3')).responses['apt-3']).toBe('apt-3-1');
  });

  it('patches milestone tasks and derives status', async () => {
    const c = fresh();
    const rm = (await c.getRoadmaps()).roadmaps[0]!;
    const ms = rm.milestones[1]!;
    const first = await c.updateMilestone(rm.id, ms.id, { tasks: [{ id: ms.tasks[0]!.id, done: true }] });
    expect(first.status).toBe('in_progress');
    const all = await c.updateMilestone(rm.id, ms.id, { tasks: ms.tasks.map((t) => ({ id: t.id, done: true })) });
    expect(all.status).toBe('completed');
  });

  it('returns 404 for unknown resources and 422 for bad input', async () => {
    const c = fresh();
    await expect(c.getCareer('nope')).rejects.toMatchObject({ status: 404 });
    await expect(c.createRoadmap({ careerId: 'nope' })).rejects.toMatchObject({ status: 422 });
  });

  it('agent runs progress through steps, with review required for plans', async () => {
    let t = new Date('2026-11-27T10:00:00Z').getTime();
    const c = createClarityClient({ transport: createMockTransport({ latencyMs: 0, storage: null, now: () => new Date(t) }) });
    const run = await c.createAgentRun({ agent: 'transition_planner', input: { message: 'Plan it' } });
    expect(run.status).toBe('queued');
    t += 1200;
    expect((await c.getAgentRun(run.id)).steps.map((s) => s.status)).toEqual(['done', 'running', 'pending']);
    t += 5000;
    const fin = await c.getAgentRun(run.id);
    expect(fin.status).toBe('awaiting_review');
    expect(fin.review.state).toBe('pending');
    expect(fin.output?.sources.length).toBeGreaterThan(0);
  });
});
