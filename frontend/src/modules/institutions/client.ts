import { readConfig, ApiError, NetworkError } from '@/services/clarity';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('clarity.access_token');
  } catch {
    return null;
  }
}

async function instReq<T>(method: string, path: string, body?: unknown): Promise<T> {
  const cfg = readConfig();
  const url = `${cfg.baseUrl}/api/v1/programs/institutions${path}`;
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

export interface InstitutionSummary {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  institutionType: string;
  officialEmail: string;
  setupStep: number;
  setupCompleted: boolean;
  myRole: string;
  myDepartmentId: string | null;
}

export interface InstitutionDashboard {
  institution: {
    id: string;
    tenantId: string;
    name: string;
    slug: string;
    institutionType: string;
    officialEmail: string;
    website: string;
    contactPerson: string;
    address: string;
    campusCount: number;
    estimatedStudents: number;
    setupStep: number;
    setupCompleted: boolean;
  };
  myRole: string;
  myDepartmentId: string | null;
  metrics: {
    enrolledStudents: number;
    activeStudents: number;
    departmentCount: number;
    courseCount: number;
    batchCount: number;
    assessmentCampaigns: number;
    assessmentParticipants: number;
    assessmentCompleters: number;
    campusPrograms: number;
    programParticipants: number;
    jobReadyStudents: number;
    verifiedPlacedStudents: number;
  };
  campuses: Array<{ id: string; name: string; location: string }>;
  departments: Array<{ id: string; name: string; code: string }>;
  programs: Array<{ id: string; name: string; degreeLevel: string; durationYears: number; departmentId: string | null }>;
  batches: Array<{ id: string; batchName: string; academicYear: string; graduationYear: number; programId: string | null }>;
  students: Array<{
    id: string;
    fullName: string;
    email: string;
    rollNumber: string;
    departmentId: string | null;
    academicYear: string;
    graduationYear: number;
    enrollmentStatus: string;
    skills: string[];
    readinessScore: number;
    resumeCompleted: boolean;
    assessmentsCompleted: number;
    placementStatus: string;
    placedCompany: string;
  }>;
  assessmentCampaigns: Array<{ id: string; title: string; assessmentType: string; dueDate: string; status: string }>;
  campusPrograms: Array<{
    id: string;
    title: string;
    category: string;
    objectives: string;
    durationWeeks: number;
    milestones: string[];
    status: string;
  }>;
  departmentAnalytics: Array<{
    departmentId: string;
    name: string;
    code: string;
    studentCount: number;
    privacySuppressed: boolean;
    avgReadiness: number | null;
    jobReadyCount: number | null;
  }>;
  facultyNotes: Array<{ id: string; enrollmentId: string; noteType: string; content: string }>;
  notifications: Array<{ id: string; category: string; title: string; body: string; isRead: boolean }>;
}

export const institutionsApi = {
  catalog: () =>
    instReq<{
      institutionTypes: string[];
      roles: Array<{ key: string; label: string; scope: string }>;
      assessmentTypes: Array<{ key: string; name: string; description: string; disclaimer: string }>;
      programCategories: string[];
      setupSteps: Array<{ step: number; title: string; description: string }>;
      metricDefinitions: Record<string, string>;
      minGroupSizeSafeguard: number;
    }>('GET', '/catalog'),
  myInstitutions: () => instReq<{ institutions: InstitutionSummary[] }>('GET', '/my'),
  register: (payload: {
    name: string;
    institutionType: string;
    officialEmail: string;
    website?: string;
    contactPerson?: string;
    address?: string;
    campusCount?: number;
    estimatedStudents?: number;
  }) => instReq<InstitutionDashboard>('POST', '/register', payload),
  dashboard: (institutionId: string) => instReq<InstitutionDashboard>('GET', `/${institutionId}/dashboard`),
  updateSetup: (institutionId: string, payload: { setupStep: number; setupCompleted: boolean }) =>
    instReq<InstitutionDashboard>('PUT', `/${institutionId}/setup`, payload),
  createCampus: (institutionId: string, payload: { name: string; location: string }) =>
    instReq<{ id: string; name: string; location: string }>('POST', `/${institutionId}/campuses`, payload),
  createDepartment: (institutionId: string, payload: { name: string; code: string; campusId?: string }) =>
    instReq<{ id: string; name: string; code: string }>('POST', `/${institutionId}/departments`, payload),
  createProgram: (
    institutionId: string,
    payload: { name: string; departmentId?: string; degreeLevel: string; durationYears: number },
  ) => instReq<{ id: string; name: string }>('POST', `/${institutionId}/academic-programs`, payload),
  createBatch: (
    institutionId: string,
    payload: { programId?: string; academicYear: string; batchName: string; graduationYear: number },
  ) => instReq<{ id: string; batchName: string }>('POST', `/${institutionId}/batches`, payload),
  inviteStaff: (institutionId: string, payload: { email: string; role: string; departmentId?: string }) =>
    instReq<{ userId: string; email: string; role: string }>('POST', `/${institutionId}/staff/invite`, payload),
  enrollStudent: (
    institutionId: string,
    payload: {
      fullName: string;
      email: string;
      rollNumber?: string;
      departmentId?: string;
      programId?: string;
      batchId?: string;
      skills?: string[];
    },
  ) => instReq<{ id: string; fullName: string; email: string }>('POST', `/${institutionId}/students`, payload),
  importCsv: (institutionId: string, payload: { csvText: string; departmentId?: string }) =>
    instReq<{ imported: number; skipped: number; errors: string[] }>(
      'POST',
      `/${institutionId}/students/import-csv`,
      payload,
    ),
  updateStudent: (
    institutionId: string,
    enrollmentId: string,
    payload: { resumeCompleted?: boolean; placementStatus?: string; placedCompany?: string; readinessScore?: number },
  ) => instReq('PATCH', `/${institutionId}/students/${enrollmentId}`, payload),
  createCampaign: (
    institutionId: string,
    payload: { title: string; assessmentType: string; targetDepartmentId?: string; dueDate?: string },
  ) => instReq<{ id: string; title: string; assignedCount: number }>(
    'POST',
    `/${institutionId}/assessments/campaigns`,
    payload,
  ),
  createCampusProgram: (
    institutionId: string,
    payload: { title: string; category: string; objectives: string; departmentId?: string; durationWeeks: number },
  ) => instReq<{ id: string; title: string; enrolledCount: number }>(
    'POST',
    `/${institutionId}/campus-programs`,
    payload,
  ),
  addNote: (institutionId: string, payload: { enrollmentId: string; noteType: string; content: string }) =>
    instReq('POST', `/${institutionId}/notes`, payload),
  copilot: (institutionId: string, message: string) =>
    instReq<{ reply: string; mode: string; role: string; evidenceUsed: string[] }>(
      'POST',
      `/${institutionId}/copilot`,
      { message },
    ),
  exportCsvUrl: (institutionId: string) => {
    const cfg = readConfig();
    return `${cfg.baseUrl}/api/v1/programs/institutions/${institutionId}/reports/export.csv`;
  },
  exportPdfUrl: (institutionId: string) => {
    const cfg = readConfig();
    return `${cfg.baseUrl}/api/v1/programs/institutions/${institutionId}/reports/export.pdf`;
  },
};
