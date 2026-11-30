import { readConfig, ApiError, NetworkError } from '@/services/clarity';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('clarity.access_token');
  } catch {
    return null;
  }
}

async function incReq<T>(method: string, path: string, body?: unknown): Promise<T> {
  const cfg = readConfig();
  const url = `${cfg.baseUrl}/api/v1/programs/incubators${path}`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const init: RequestInit = { method, headers, credentials: 'include' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (err) {
    throw new NetworkError(err);
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new ApiError(res.status, errBody.detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export interface IncubatorSummary {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  orgType: string;
  setupStep: number;
  setupCompleted: boolean;
  myRole: string;
}

export interface IncubatorDashboard {
  incubator: {
    id: string;
    tenantId: string;
    name: string;
    slug: string;
    orgType: string;
    officialEmail: string;
    operatingLocation: string;
    capacity: number;
    setupStep: number;
    setupCompleted: boolean;
  };
  myRole: string;
  metrics: {
    totalApplications: number;
    acceptedStartups: number;
    activeStartups: number;
    activePrograms: number;
    activeCohorts: number;
    mentorNetwork: number;
    mentorshipSessions: number;
    mvpCompletionAvg: number;
    fundingReadinessAvg: number;
  };
  programs: Array<{ id: string; name: string; durationWeeks: number; eligibility: string }>;
  cohorts: Array<{ id: string; name: string; status: string; programId: string | null }>;
  applications: Array<{
    id: string;
    startupName: string;
    founderName: string;
    industry: string;
    startupStage: string;
    status: string;
  }>;
  startups: Array<{
    id: string;
    name: string;
    industry: string;
    stage: string;
    mvpStatus: string;
    mvpCompletionPct: number;
    fundingReadinessPct: number;
  }>;
  capabilities: Array<{
    id: string;
    startupId: string;
    domain: string;
    capabilityName: string;
    proficiency: number;
    verified: boolean;
  }>;
  experiments: Array<{
    id: string;
    startupId: string;
    hypothesis: string;
    validationMethod: string;
    confidenceLevel: string;
    status: string;
  }>;
  milestones: Array<{ id: string; startupId: string; title: string; phase: string; status: string }>;
  mentors: Array<{ id: string; name: string; expertiseCategories: string[]; industry: string; availability: string }>;
  mentorshipSessions: Array<{ id: string; startupId: string; mentorId: string; topic: string; status: string }>;
}

export const incubatorsApi = {
  catalog: () =>
    incReq<{
      incubatorTypes: string[];
      roles: Array<{ key: string; label: string }>;
      capabilityDomains: string[];
      mentorExpertise: string[];
      applicationStatuses: string[];
      pitchDeckSections: string[];
      setupSteps: Array<{ step: number; title: string; description: string }>;
      metricDefinitions: Record<string, string>;
    }>('GET', '/catalog'),
  myIncubators: () => incReq<{ incubators: IncubatorSummary[] }>('GET', '/my'),
  register: (payload: { name: string; orgType: string; officialEmail: string; operatingLocation: string; capacity: number }) =>
    incReq<IncubatorDashboard>('POST', '/register', payload),
  dashboard: (id: string) => incReq<IncubatorDashboard>('GET', `/${id}/dashboard`),
  updateSetup: (id: string, payload: { setupStep: number; setupCompleted: boolean }) =>
    incReq<IncubatorDashboard>('PUT', `/${id}/setup`, payload),
  createProgram: (id: string, payload: { name: string; description: string; durationWeeks: number }) =>
    incReq<{ id: string; name: string }>('POST', `/${id}/programs`, payload),
  createCohort: (id: string, payload: { programId?: string; name: string }) =>
    incReq<{ id: string; name: string }>('POST', `/${id}/cohorts`, payload),
  submitApplication: (
    id: string,
    payload: { startupName: string; founderName: string; founderEmail: string; problemStatement: string; industry: string },
  ) => incReq('POST', `/${id}/applications`, payload),
  reviewApplication: (id: string, appId: string, payload: { status: string; cohortId?: string; reviewNotes?: string }) =>
    incReq('POST', `/${id}/applications/${appId}/review`, payload),
  addCapability: (id: string, payload: { startupId: string; domain: string; capabilityName: string; proficiency: number }) =>
    incReq('POST', `/${id}/capabilities`, payload),
  addExperiment: (id: string, payload: { startupId: string; hypothesis: string; validationMethod: string }) =>
    incReq('POST', `/${id}/experiments`, payload),
  addMilestone: (id: string, payload: { startupId: string; title: string; phase: string }) =>
    incReq('POST', `/${id}/milestones`, payload),
  addMentor: (id: string, payload: { name: string; expertiseCategories: string[]; industry: string; availability: string }) =>
    incReq('POST', `/${id}/mentors`, payload),
  requestMentorship: (id: string, payload: { startupId: string; mentorId: string; topic: string }) =>
    incReq('POST', `/${id}/mentorship/request`, payload),
  updateFunding: (id: string, startupId: string, payload: { mvpCompletionPct?: number; fundingReadinessPct?: number }) =>
    incReq('PATCH', `/${id}/startups/${startupId}/funding`, payload),
  copilot: (id: string, message: string) =>
    incReq<{ reply: string; mode: string; evidenceUsed: string[] }>('POST', `/${id}/copilot`, { message }),
  exportCsvUrl: (id: string) => {
    const cfg = readConfig();
    return `${cfg.baseUrl}/api/v1/programs/incubators/${id}/reports/export.csv`;
  },
  exportPdfUrl: (id: string) => {
    const cfg = readConfig();
    return `${cfg.baseUrl}/api/v1/programs/incubators/${id}/reports/export.pdf`;
  },
};
