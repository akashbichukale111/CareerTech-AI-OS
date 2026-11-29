import { readConfig, ApiError, NetworkError } from '@/services/clarity';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('clarity.access_token');
  } catch {
    return null;
  }
}

async function visReq<T>(method: string, path: string, body?: unknown): Promise<T> {
  const cfg = readConfig();
  const url = `${cfg.baseUrl}/api/v1/visibility${path}`;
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

export const visClient = {
  getDashboard: () => visReq<any>('GET', '/dashboard'),

  getPortfolio: () => visReq<{ portfolio: any | null }>('GET', '/portfolio'),
  createPortfolio: (body: Record<string, unknown>) => visReq<any>('POST', '/portfolio', body),
  updatePortfolio: (body: Record<string, unknown>) => visReq<any>('PUT', '/portfolio', body),
  publishPortfolio: () => visReq<any>('POST', '/portfolio/publish'),
  unpublishPortfolio: () => visReq<any>('POST', '/portfolio/unpublish'),
  deletePortfolio: () => visReq<void>('DELETE', '/portfolio'),

  addProject: (body: Record<string, unknown>) => visReq<any>('POST', '/projects', body),
  deleteProject: (id: string) => visReq<void>('DELETE', `/projects/${id}`),
  addSkill: (body: Record<string, unknown>) => visReq<any>('POST', '/skills', body),
  deleteSkill: (id: string) => visReq<void>('DELETE', `/skills/${id}`),
  addExperience: (body: Record<string, unknown>) => visReq<any>('POST', '/experience', body),
  addEducation: (body: Record<string, unknown>) => visReq<any>('POST', '/education', body),
  addAchievement: (body: Record<string, unknown>) => visReq<any>('POST', '/achievements', body),
  addSocialLink: (body: Record<string, unknown>) => visReq<any>('POST', '/social-links', body),

  listGithubRepos: () => visReq<any[]>('GET', '/github'),
  importGithubRepo: (body: Record<string, unknown>) => visReq<any>('POST', '/github', body),

  generateBranding: (body: Record<string, unknown>) => visReq<any>('POST', '/branding', body),
  approveBranding: (genId: string, body: { applyField?: string }) =>
    visReq<any>('POST', `/branding/${genId}/approve`, body),
  generateProjectStory: (body: Record<string, unknown>) => visReq<any>('POST', '/project-intelligence', body),
  getAdvisor: () => visReq<any>('GET', '/advisor'),

  analyzeSeo: () => visReq<any>('POST', '/seo'),
  getAnalytics: () => visReq<any>('GET', '/analytics'),

  getPublicPortfolio: (username: string) => visReq<any>('GET', `/public/${encodeURIComponent(username)}`),
  trackPublicEvent: (username: string, body: { eventType: string; targetLabel?: string; referrer?: string }) =>
    visReq<any>('POST', `/public/${encodeURIComponent(username)}/events`, body),
};
