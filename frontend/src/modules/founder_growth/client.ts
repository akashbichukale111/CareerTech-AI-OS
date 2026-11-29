import { readConfig, ApiError, NetworkError } from '@/services/clarity';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('clarity.access_token');
  } catch {
    return null;
  }
}

async function fgReq<T>(method: string, path: string, body?: unknown): Promise<T> {
  const cfg = readConfig();
  const url = `${cfg.baseUrl}/api/v1/programs/founder-growth${path}`;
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

export const growthClient = {
  getCatalog: () => fgReq<any>('GET', '/catalog'),
  getDashboard: () => fgReq<any>('GET', '/dashboard'),
  saveProfile: (body: Record<string, unknown>) => fgReq<any>('PUT', '/profile', body),
  analyzeTransition: (targetRole: string) => fgReq<any>('POST', '/transition/analyze', { targetRole }),
  runLeadership: (body: { scenarioKey: string; selectedOptionId: string; reasoning?: string }) =>
    fgReq<any>('POST', '/leadership/run', body),
  createGoal: (body: Record<string, unknown>) => fgReq<any>('POST', '/goals', body),
  createIdea: (body: Record<string, unknown>) => fgReq<any>('POST', '/ideas', body),
  updateIdea: (id: string, body: Record<string, unknown>) => fgReq<any>('PATCH', `/ideas/${id}`, body),
  askCopilot: (message: string) => fgReq<any>('POST', '/copilot', { message }),
};
