import type {
  Assessment, AssessmentSummary, AgentRun, ApiErrorBody, AuthResponse, Career, CareerMatchesResponse,
  ClarityProfile, CreateAgentRunRequest, CreateAssessmentRequest, CreateRoadmapRequest, ID,
  LearningRecommendationsResponse, Milestone, OtpPurpose, OtpRequestResponse, Roadmap, RoadmapsResponse,
  SaveResponsesRequest, SaveResponsesResult, SkillGapReport, UpdateMilestoneRequest, UserSessionInfo,
} from '@/types/clarity';
import { ApiError, NetworkError } from './errors';

/** Anything shaped like window.fetch. Tests and mock mode inject their own. */
export type Transport = (input: string, init?: RequestInit) => Promise<Response>;

export interface ClarityClientOptions {
  baseUrl?: string;
  transport?: Transport;
  /** Return the access token for the current session. Never hard-code one. */
  getAccessToken?: () => string | null | undefined | Promise<string | null | undefined>;
}

const V1 = '/api/v1';

export function createClarityClient(options: ClarityClientOptions = {}) {
  const base = (options.baseUrl ?? '').replace(/\/+$/, '');
  const transport: Transport = options.transport ?? ((input, init) => fetch(input, init));

  async function request<T>(method: string, path: string, opts: { body?: unknown; query?: Record<string, string | undefined>; signal?: AbortSignal } = {}): Promise<T> {
    const qs = opts.query
      ? Object.entries(opts.query).filter((e): e is [string, string] => e[1] !== undefined && e[1] !== '')
      : [];
    const url = `${base}${V1}${path}${qs.length ? `?${new URLSearchParams(qs).toString()}` : ''}`;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    const token = await options.getAccessToken?.();
    if (token) headers.Authorization = `Bearer ${token}`;

    let res: Response;
    try {
      res = await transport(url, {
        method,
        headers,
        credentials: 'include',
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        signal: opts.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      throw new NetworkError(err);
    }

    if (!res.ok) {
      let body: ApiErrorBody = {};
      try { body = (await res.json()) as ApiErrorBody; } catch { /* non-JSON error body */ }
      throw new ApiError(res.status, body);
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  const enc = encodeURIComponent;
  type Sig = { signal?: AbortSignal };

  return {
    request,
    requestOtp: (body: { email: string; purpose: OtpPurpose; fullName?: string; consentAccepted?: boolean }, o?: Sig) =>
      request<OtpRequestResponse>('POST', '/auth/otp/request', { body, ...o }),
    verifyOtp: (body: { email: string; code: string; purpose: OtpPurpose }, o?: Sig) =>
      request<AuthResponse>('POST', '/auth/otp/verify', { body, ...o }),
    getAuthProviders: (o?: Sig) =>
      request<{ emailOtp: boolean; googleOAuth: boolean; googleDevMode: boolean }>('GET', '/auth/providers', o),
    googleDevLogin: (body: { email: string; fullName: string }, o?: Sig) =>
      request<AuthResponse>('POST', '/auth/google/dev-login', { body, ...o }),
    logout: (o?: Sig) => request<void>('POST', '/auth/logout', o),
    getSessions: (o?: Sig) => request<{ sessions: UserSessionInfo[] }>('GET', '/auth/sessions', o),
    revokeSession: (id: ID, o?: Sig) => request<void>('DELETE', `/auth/sessions/${enc(id)}`, o),
    exportMyData: (o?: Sig) => request<Record<string, unknown>>('GET', '/auth/export', o),
    deleteMyAccount: (o?: Sig) => request<void>('DELETE', '/auth/me', o),
    getProfile: (o?: Sig) => request<ClarityProfile>('GET', '/clarity/profile', o),
    updateProfile: (body: Record<string, unknown>, o?: Sig) => request<ClarityProfile>('PUT', '/clarity/profile', { body, ...o }),
    getAssessmentHistory: (o?: Sig) => request<{ assessments: Assessment[] }>('GET', '/clarity/assessments', o),
    createAssessment: (body: CreateAssessmentRequest, o?: Sig) => request<AssessmentSummary & { id: ID }>('POST', '/clarity/assessments', { body, ...o }),
    getAssessment: (id: ID, o?: Sig) => request<Assessment>('GET', `/clarity/assessments/${enc(id)}`, o),
    saveResponses: (id: ID, body: SaveResponsesRequest, o?: Sig) => request<SaveResponsesResult>('POST', `/clarity/assessments/${enc(id)}/responses`, { body, ...o }),
    submitAssessment: (id: ID, o?: Sig) => request<Assessment>('POST', `/clarity/assessments/${enc(id)}/submit`, o),
    getCareerMatches: (o?: Sig) => request<CareerMatchesResponse>('GET', '/clarity/career-matches', o),
    getCareers: (query?: { category?: string; q?: string }, o?: Sig) => request<{ careers: Career[]; shortlistedIds: ID[] }>('GET', '/clarity/careers', { query, ...o }),
    getCareer: (id: ID, o?: Sig) => request<Career>('GET', `/clarity/careers/${enc(id)}`, o),
    getShortlist: (o?: Sig) => request<{ careerIds: ID[] }>('GET', '/clarity/shortlist', o),
    addShortlist: (careerId: ID, o?: Sig) => request<{ careerIds: ID[] }>('PUT', `/clarity/shortlist/${enc(careerId)}`, o),
    removeShortlist: (careerId: ID, o?: Sig) => request<{ careerIds: ID[] }>('DELETE', `/clarity/shortlist/${enc(careerId)}`, o),
    getSkillGaps: (query?: { careerId?: ID }, o?: Sig) => request<SkillGapReport>('GET', '/clarity/skill-gaps', { query, ...o }),
    getRoadmaps: (o?: Sig) => request<RoadmapsResponse>('GET', '/clarity/roadmaps', o),
    createRoadmap: (body: CreateRoadmapRequest, o?: Sig) => request<Roadmap>('POST', '/clarity/roadmaps', { body, ...o }),
    updateMilestone: (roadmapId: ID, milestoneId: ID, body: UpdateMilestoneRequest, o?: Sig) =>
      request<Milestone>('PATCH', `/clarity/roadmaps/${enc(roadmapId)}/milestones/${enc(milestoneId)}`, { body, ...o }),
    getLearningRecommendations: (o?: Sig) => request<LearningRecommendationsResponse>('GET', '/clarity/learning-recommendations', o),
    createAgentRun: (body: CreateAgentRunRequest, o?: Sig) => request<AgentRun>('POST', '/agents/runs', { body, ...o }),
    getAgentRun: (id: ID, o?: Sig) => request<AgentRun>('GET', `/agents/runs/${enc(id)}`, o),
    reviewAgentRun: (id: ID, body: { decision: 'approved' | 'rejected'; note?: string }, o?: Sig) =>
      request<AgentRun>('POST', `/agents/runs/${enc(id)}/review`, { body, ...o }),
    getMemories: (o?: Sig) => request<{ memories: { id: string; category: string; key: string; value: string; source: string; pinned: boolean; updatedAt: string }[] }>('GET', '/clarity/memories', o),
    saveMemory: (body: { category: string; key: string; value: string; pinned?: boolean }, o?: Sig) =>
      request<{ id: string; category: string; key: string; value: string; source: string; pinned: boolean }>('POST', '/clarity/memories', { body, ...o }),
    deleteMemory: (id: ID, o?: Sig) => request<void>('DELETE', `/clarity/memories/${enc(id)}`, o),
  };
}

export type ClarityClient = ReturnType<typeof createClarityClient>;
