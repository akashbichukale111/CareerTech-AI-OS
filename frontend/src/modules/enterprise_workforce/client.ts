import { readConfig, ApiError, NetworkError } from '@/services/clarity';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('clarity.access_token');
  } catch {
    return null;
  }
}

async function ewReq<T>(method: string, path: string, body?: unknown): Promise<T> {
  const cfg = readConfig();
  const url = `${cfg.baseUrl}/api/v1/programs/enterprise-workforce${path}`;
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

export interface EnterpriseOrgSummary {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  industry: string;
  sizeRange: string;
  setupStep: number;
  setupCompleted: boolean;
  myRole: string;
}

export interface EnterpriseDashboard {
  organization: {
    id: string;
    tenantId: string;
    name: string;
    slug: string;
    industry: string;
    sizeRange: string;
    officialEmail: string;
    country: string;
    locations: string[];
    setupStep: number;
    setupCompleted: boolean;
  };
  myRole: string;
  myDepartmentId: string | null;
  metrics: {
    totalEmployees: number;
    departmentsCount: number;
    jobRolesCount: number;
    verifiedSkillsCount: number;
    declaredSkillsCount: number;
    activeDevelopmentPlans: number;
    openInternalOpportunities: number;
    reskillingPrograms: number;
    outplacementPrograms: number;
  };
  businessUnits: Array<{ id: string; name: string; code: string }>;
  departments: Array<{ id: string; name: string; code: string }>;
  jobRoles: Array<{ id: string; jobFamily: string; title: string; requiredSkills: string[] }>;
  employees: Array<{
    id: string;
    fullName: string;
    email: string;
    employeeCode: string;
    departmentId: string | null;
    location: string;
    targetRole: string;
    status: string;
  }>;
  skills: Array<{
    id: string;
    employeeId: string;
    skillName: string;
    category: string;
    proficiency: number;
    evidenceType: string;
  }>;
  developmentPlans: Array<{
    id: string;
    employeeId: string;
    title: string;
    objectives: string;
    skillsToImprove: string[];
    progressPct: number;
    status: string;
  }>;
  internalOpportunities: Array<{
    id: string;
    title: string;
    opportunityType: string;
    requiredSkills: string[];
    description: string;
    status: string;
  }>;
  reskillingPrograms: Array<{
    id: string;
    title: string;
    targetCapabilities: string[];
    durationWeeks: number;
    status: string;
  }>;
  outplacementPrograms: Array<{
    id: string;
    title: string;
    supportResources: string[];
    status: string;
  }>;
}

export const enterpriseApi = {
  catalog: () =>
    ewReq<{
      roles: Array<{ key: string; label: string; scope: string }>;
      skillCategories: string[];
      proficiencyLevels: Array<{ level: number; label: string }>;
      evidenceTypes: Array<{ key: string; label: string; verified: boolean }>;
      mobilityStatuses: string[];
      opportunityTypes: string[];
      setupSteps: Array<{ step: number; title: string; description: string }>;
      metricDefinitions: Record<string, string>;
    }>('GET', '/catalog'),
  myOrgs: () => ewReq<{ organizations: EnterpriseOrgSummary[] }>('GET', '/my'),
  register: (payload: {
    name: string;
    industry: string;
    sizeRange: string;
    officialEmail: string;
    country: string;
  }) => ewReq<EnterpriseDashboard>('POST', '/register', payload),
  dashboard: (orgId: string) => ewReq<EnterpriseDashboard>('GET', `/${orgId}/dashboard`),
  updateSetup: (orgId: string, payload: { setupStep: number; setupCompleted: boolean }) =>
    ewReq<EnterpriseDashboard>('PUT', `/${orgId}/setup`, payload),
  createDepartment: (orgId: string, payload: { name: string; code: string }) =>
    ewReq<{ id: string; name: string }>('POST', `/${orgId}/departments`, payload),
  createJobRole: (orgId: string, payload: { jobFamily: string; title: string; requiredSkills: string[] }) =>
    ewReq<{ id: string; title: string }>('POST', `/${orgId}/job-roles`, payload),
  createEmployee: (
    orgId: string,
    payload: { fullName: string; email: string; employeeCode?: string; departmentId?: string; targetRole?: string },
  ) => ewReq('POST', `/${orgId}/employees`, payload),
  importCsv: (orgId: string, payload: { csvText: string; departmentId?: string }) =>
    ewReq<{ imported: number; skipped: number }>('POST', `/${orgId}/employees/import-csv`, payload),
  upsertSkill: (
    orgId: string,
    payload: { employeeId: string; skillName: string; category: string; proficiency: number; evidenceType: string },
  ) => ewReq('POST', `/${orgId}/skills`, payload),
  createIdp: (orgId: string, payload: { employeeId: string; title: string; objectives: string; skillsToImprove: string[] }) =>
    ewReq('POST', `/${orgId}/development-plans`, payload),
  createOpportunity: (
    orgId: string,
    payload: { title: string; opportunityType: string; requiredSkills: string[]; description: string },
  ) => ewReq('POST', `/${orgId}/opportunities`, payload),
  applyOpportunity: (orgId: string, oppId: string, payload: { status: string }) =>
    ewReq<{ matchScore: number; transferableSkills: string[]; missingSkills: string[]; status: string }>(
      'POST',
      `/${orgId}/opportunities/${oppId}/apply`,
      payload,
    ),
  createReskilling: (orgId: string, payload: { title: string; targetCapabilities: string[]; durationWeeks: number }) =>
    ewReq<{ id: string; title: string; enrolledCount: number }>('POST', `/${orgId}/reskilling`, payload),
  createOutplacement: (orgId: string, payload: { title: string; employeeEmails: string[] }) =>
    ewReq<{ id: string; title: string; enrolledCount: number }>('POST', `/${orgId}/outplacement`, payload),
  copilot: (orgId: string, message: string) =>
    ewReq<{ reply: string; mode: string; evidenceUsed: string[] }>('POST', `/${orgId}/copilot`, { message }),
  exportCsvUrl: (orgId: string) => {
    const cfg = readConfig();
    return `${cfg.baseUrl}/api/v1/programs/enterprise-workforce/${orgId}/reports/export.csv`;
  },
  exportPdfUrl: (orgId: string) => {
    const cfg = readConfig();
    return `${cfg.baseUrl}/api/v1/programs/enterprise-workforce/${orgId}/reports/export.pdf`;
  },
};
