import { readConfig, ApiError, NetworkError } from '@/services/clarity';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('clarity.access_token');
  } catch {
    return null;
  }
}

async function glReq<T>(method: string, path: string, body?: unknown): Promise<T> {
  const cfg = readConfig();
  const url = `${cfg.baseUrl}/api/v1/programs/graduate-launch${path}`;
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
    let errBody = {};
    try { errBody = await res.json(); } catch { /* ignore */ }
    throw new ApiError(res.status, errBody);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const gradClient = {
  getCatalog: () => glReq<any>('GET', '/catalog'),
  getDashboard: () => glReq<any>('GET', '/dashboard'),
  saveProfile: (body: Record<string, unknown>) => glReq<any>('PUT', '/profile', body),
  assess: (body: { targetRole: string; selfRatings: Record<string, number> }) => glReq<any>('POST', '/assess', body),
  getSkillGap: (role?: string) => glReq<any>('GET', `/skill-gap${role ? `?target_role=${encodeURIComponent(role)}` : ''}`),
  createRoadmap: (body: { targetRole: string; trackLevel: 'beginner' | 'advanced' }) => glReq<any>('POST', '/roadmap', body),
  toggleMilestone: (roadmapId: string, body: { milestoneId: string; completed: boolean }) =>
    glReq<any>('PATCH', `/roadmap/${roadmapId}/milestone`, body),
  submitPractice: (body: { category: 'aptitude' | 'communication'; answers: Record<string, string> }) =>
    glReq<any>('POST', '/practice', body),
  askCopilot: (message: string) => glReq<any>('POST', '/copilot', { message }),
};
