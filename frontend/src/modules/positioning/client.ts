import { readConfig, ApiError, NetworkError } from '@/services/clarity';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('clarity.access_token');
  } catch {
    return null;
  }
}

async function posReq<T>(method: string, path: string, body?: unknown): Promise<T> {
  const cfg = readConfig();
  const url = `${cfg.baseUrl}/api/v1/positioning${path}`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let init: RequestInit = { method, headers, credentials: 'include' };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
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
    let errBody = {};
    try { errBody = await res.json(); } catch { /* ignore */ }
    throw new ApiError(res.status, errBody);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export function getExportUrl(path: string): string {
  const cfg = readConfig();
  return `${cfg.baseUrl}/api/v1/positioning${path}`;
}

export const posClient = {
  getDashboard: () => posReq<any>('GET', '/dashboard'),
  getReadiness: () => posReq<any>('GET', '/readiness'),

  listResumes: () => posReq<any[]>('GET', '/resumes'),
  createResume: (body: { title: string; targetRole?: string; templateId?: string }) => posReq<any>('POST', '/resumes', body),
  updateResume: (id: string, body: Record<string, unknown>) => posReq<any>('PUT', `/resumes/${id}`, body),
  assistResume: (id: string, body: { section: string; text: string; goal: string }) => posReq<any>('POST', `/resumes/${id}/assist`, body),
  reviewAssist: (id: string, decision: 'approved' | 'rejected') => posReq<any>('POST', `/resumes/${id}/assist/review`, { decision }),
  uploadResumeFile: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return posReq<any>('POST', '/resume-analysis', fd);
  },
  importParsedResume: (uploadId: string) => posReq<any>('POST', '/resume-analysis/import', { uploadId, importToProfile: true }),

  listAts: () => posReq<any[]>('GET', '/ats-analysis'),
  runAts: (body: { resumeId?: string; uploadId?: string; jobDescriptionId?: string; targetRole?: string; jobDescriptionText?: string }) =>
    posReq<any>('POST', '/ats-analysis', body),
  uploadAndRunAts: (file: File, targetRole?: string, jobDescriptionText?: string) => {
    const fd = new FormData();
    fd.append('file', file);
    if (targetRole) fd.append('target_role', targetRole);
    if (jobDescriptionText) fd.append('job_description_text', jobDescriptionText);
    return posReq<any>('POST', '/ats-analysis/upload', fd);
  },

  listJobs: () => posReq<any[]>('GET', '/jobs'),
  createJob: (body: { title: string; company?: string; rawText: string }) => posReq<any>('POST', '/jobs', body),
  listJobMatches: () => posReq<any[]>('GET', '/job-matches'),
  runJobMatch: (body: { jobDescriptionId: string; resumeId?: string }) => posReq<any>('POST', '/job-matches', body),

  analyzeLinkedIn: (body: { targetRole: string; currentHeadline?: string; currentAbout?: string }) =>
    posReq<any>('POST', '/linkedin-analysis', body),
  listLinkedInDrafts: () => posReq<any[]>('GET', '/linkedin-drafts'),
  updateLinkedInDraft: (id: string, body: Record<string, unknown>) => posReq<any>('PATCH', `/linkedin-drafts/${id}`, body),

  listInterviews: () => posReq<any[]>('GET', '/interviews'),
  createInterview: (body: { interviewType: string; targetRole: string; difficulty: string }) => posReq<any>('POST', '/interviews', body),
  submitAnswer: (sessionId: string, body: { questionId: string; answerText: string }) =>
    posReq<any>('POST', `/interviews/${sessionId}/answers`, body),
  evaluateInterview: (sessionId: string) => posReq<any>('POST', `/interviews/${sessionId}/evaluate`),

  listCoverLetters: () => posReq<any[]>('GET', '/cover-letters'),
  createCoverLetter: (body: { title: string; company?: string; targetRole: string; tone: string }) =>
    posReq<any>('POST', '/cover-letters', body),
  updateCoverLetter: (id: string, body: { title?: string; content?: string }) => posReq<any>('PATCH', `/cover-letters/${id}`, body),

  listApplications: () => posReq<any[]>('GET', '/applications'),
  createApplication: (body: Record<string, unknown>) => posReq<any>('POST', '/applications', body),
  updateApplication: (id: string, body: Record<string, unknown>) => posReq<any>('PATCH', `/applications/${id}`, body),

  runAgent: (body: { agent: string; message: string; context?: Record<string, unknown> }) =>
    posReq<any>('POST', '/agents/runs', body),
  reviewAgent: (runId: string, decision: 'approved' | 'rejected', note?: string) =>
    posReq<any>('POST', `/agents/runs/${runId}/review`, { decision, note }),
};
