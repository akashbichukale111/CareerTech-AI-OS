import { describe, expect, it, vi } from 'vitest';
import { createClarityClient, type Transport } from './client';
import { ApiError, NetworkError, toUserMessage } from './errors';
import { readConfig } from './config';

const ok = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function setup(res: Response | (() => Response) = ok({})) {
  const transport = vi.fn<Transport>(async () => (typeof res === 'function' ? res() : res.clone()));
  return { transport, client: createClarityClient({ baseUrl: 'https://api.example.test/', transport, getAccessToken: () => 'tok-123' }) };
}

describe('clarity API client (mocked transport)', () => {
  it.each([
    ['getProfile', (c: ReturnType<typeof createClarityClient>) => c.getProfile(), 'GET', '/api/v1/clarity/profile'],
    ['createAssessment', (c: ReturnType<typeof createClarityClient>) => c.createAssessment({ type: 'interest' }), 'POST', '/api/v1/clarity/assessments'],
    ['getAssessment', (c: ReturnType<typeof createClarityClient>) => c.getAssessment('a 1'), 'GET', '/api/v1/clarity/assessments/a%201'],
    ['saveResponses', (c: ReturnType<typeof createClarityClient>) => c.saveResponses('a1', { responses: [] }), 'POST', '/api/v1/clarity/assessments/a1/responses'],
    ['submitAssessment', (c: ReturnType<typeof createClarityClient>) => c.submitAssessment('a1'), 'POST', '/api/v1/clarity/assessments/a1/submit'],
    ['getCareerMatches', (c: ReturnType<typeof createClarityClient>) => c.getCareerMatches(), 'GET', '/api/v1/clarity/career-matches'],
    ['getCareer', (c: ReturnType<typeof createClarityClient>) => c.getCareer('c1'), 'GET', '/api/v1/clarity/careers/c1'],
    ['getSkillGaps', (c: ReturnType<typeof createClarityClient>) => c.getSkillGaps(), 'GET', '/api/v1/clarity/skill-gaps'],
    ['getRoadmaps', (c: ReturnType<typeof createClarityClient>) => c.getRoadmaps(), 'GET', '/api/v1/clarity/roadmaps'],
    ['createRoadmap', (c: ReturnType<typeof createClarityClient>) => c.createRoadmap({ careerId: 'c1' }), 'POST', '/api/v1/clarity/roadmaps'],
    ['updateMilestone', (c: ReturnType<typeof createClarityClient>) => c.updateMilestone('r1', 'm1', { status: 'completed' }), 'PATCH', '/api/v1/clarity/roadmaps/r1/milestones/m1'],
    ['getLearningRecommendations', (c: ReturnType<typeof createClarityClient>) => c.getLearningRecommendations(), 'GET', '/api/v1/clarity/learning-recommendations'],
    ['createAgentRun', (c: ReturnType<typeof createClarityClient>) => c.createAgentRun({ agent: 'career_copilot', input: { message: 'hi' } }), 'POST', '/api/v1/agents/runs'],
    ['getAgentRun', (c: ReturnType<typeof createClarityClient>) => c.getAgentRun('run1'), 'GET', '/api/v1/agents/runs/run1'],
  ])('%s calls %s %s', async (_n, call, method, path) => {
    const { client, transport } = setup();
    await call(client);
    const [url, init] = transport.mock.calls[0]!;
    expect(url).toBe(`https://api.example.test${path}`);
    expect(init?.method).toBe(method);
  });

  it('sends the bearer token, JSON body and content type', async () => {
    const { client, transport } = setup();
    await client.createAssessment({ type: 'technical' });
    const init = transport.mock.calls[0]![1]!;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok-123');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual({ type: 'technical' });
  });

  it('adds only defined query params', async () => {
    const { client, transport } = setup();
    await client.getSkillGaps({ careerId: 'ml engineer' });
    expect(transport.mock.calls[0]![0]).toContain('/skill-gaps?careerId=ml+engineer');
    await client.getSkillGaps({});
    expect(transport.mock.calls[1]![0]).not.toContain('?');
  });

  it('maps error responses to ApiError with field errors', async () => {
    const { client } = setup(ok({ code: 'validation_error', message: 'Bad input', fieldErrors: { type: 'Unknown' } }, 422));
    const err = await client.createAssessment({ type: 'interest' }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(422);
    expect((err as ApiError).fieldErrors).toEqual({ type: 'Unknown' });
    expect(toUserMessage(err)).toBe('Bad input');
  });

  it('falls back to a readable message when the error body is not JSON', async () => {
    const { client } = setup(new Response('<html>oops</html>', { status: 503 }));
    await expect(client.getProfile()).rejects.toThrow(/Something went wrong on our side/);
  });

  it('wraps transport failures in NetworkError but lets aborts through', async () => {
    const down = createClarityClient({ transport: async () => { throw new TypeError('fetch failed'); } });
    await expect(down.getProfile()).rejects.toBeInstanceOf(NetworkError);
    const aborted = createClarityClient({ transport: async () => { throw new DOMException('x', 'AbortError'); } });
    await expect(aborted.getProfile()).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('returns undefined for 204 responses', async () => {
    const { client } = setup(new Response(null, { status: 204 }));
    await expect(client.request('DELETE', '/x')).resolves.toBeUndefined();
  });
});

describe('integration switch', () => {
  it('defaults to live so production never serves mock data by accident', () => {
    expect(readConfig({}).mode).toBe('live');
    expect(readConfig({ NEXT_PUBLIC_CLARITY_API_MODE: 'anything' }).mode).toBe('live');
    expect(readConfig({ NEXT_PUBLIC_CLARITY_API_MODE: 'mock' }).mode).toBe('mock');
    expect(readConfig({ NEXT_PUBLIC_API_BASE_URL: 'https://a.test///' }).baseUrl).toBe('https://a.test');
  });
});
