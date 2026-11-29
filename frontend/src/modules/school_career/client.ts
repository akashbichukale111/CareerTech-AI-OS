import { readConfig, ApiError, NetworkError } from '@/services/clarity';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('clarity.access_token');
  } catch {
    return null;
  }
}

async function scReq<T>(method: string, path: string, body?: unknown): Promise<T> {
  const cfg = readConfig();
  const url = `${cfg.baseUrl}/api/v1/programs/school-career${path}`;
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

export const schoolClient = {
  getCatalog: () => scReq<any>('GET', '/catalog'),
  getDashboard: () => scReq<any>('GET', '/dashboard'),
  saveStudent: (body: Record<string, unknown>) => scReq<any>('PUT', '/student', body),
  deleteStudentData: () => scReq<void>('DELETE', '/student'),
  submitActivity: (body: { activityKey: string; selectedOptionId: string; reflectionNote?: string }) =>
    scReq<any>('POST', '/activities', body),
  generateStreamGuidance: (body: Record<string, unknown>) => scReq<any>('POST', '/stream-guidance', body),
  askGuide: (message: string) => scReq<any>('POST', '/guide', { message }),

  getParentDashboard: () => scReq<any>('GET', '/parent/dashboard'),
  linkParent: (body: { studentEmail: string; relationshipLabel?: string }) => scReq<any>('POST', '/parent/link', body),
  updateParentControls: (body: Record<string, unknown>) => scReq<any>('PUT', '/parent/controls', body),

  getCounsellorDashboard: () => scReq<any>('GET', '/counsellor/dashboard'),
  assignCounsellor: (studentEmail: string) => scReq<any>('POST', '/counsellor/assign', { studentEmail }),
  addCounsellorNote: (body: Record<string, unknown>) => scReq<any>('POST', '/counsellor/notes', body),

  getSchoolAdminDashboard: () => scReq<any>('GET', '/school-admin/dashboard'),
  createOrganization: (body: { name: string; board: string; city: string }) =>
    scReq<any>('POST', '/school-admin/organization', body),
  createClass: (body: { gradeLabel: string; stage: string }) => scReq<any>('POST', '/school-admin/classes', body),
  enrollStudent: (body: { studentEmail: string; schoolClassId?: string }) => scReq<any>('POST', '/school-admin/enroll', body),
};
