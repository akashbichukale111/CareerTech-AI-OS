/**
 * Career Clarity Engine – API contract types.
 *
 * The endpoint list comes from the product brief; the response *shapes* below are the
 * frontend's assumed contract and must be confirmed with the backend developer
 * (see docs/INTEGRATION.md, "Contract assumptions"). Nothing here is persisted by the UI.
 */

export type ID = string;
export type ISODate = string;

/* ---------- Profile ---------- */

export type SkillSource = 'self_reported' | 'assessment' | 'roadmap';

export interface ProfileSkill {
  id: ID;
  name: string;
  /** 0 (none) – 5 (expert). */
  level: number;
  source?: SkillSource;
}

export interface CurrentRole {
  title: string;
  industry?: string;
  yearsExperience?: number;
  skills: ProfileSkill[];
}

export interface ProfileCompletion {
  /** Calculated by the backend, 0-100. */
  percent: number;
  missing: { key: string; label: string }[];
}

export interface ActivityItem {
  id: ID;
  kind: 'assessment' | 'roadmap' | 'career' | 'skill' | 'copilot';
  title: string;
  at: ISODate;
}

export interface ClarityProfile {
  id: ID;
  displayName: string;
  verifiedEmail?: string;
  headline?: string;
  mobileNumber?: string;
  avatarUrl?: string;
  dateOfBirth?: string;
  educationLevel?: string;
  institution?: string;
  graduationYear?: number;
  currentStatus?: string;
  targetRole?: string;
  location?: string;
  guardianConsent?: boolean;
  onboardingCompleted?: boolean;
  interests?: string[];
  preferences?: Record<string, unknown>;
  completion?: ProfileCompletion;
  skills: ProfileSkill[];
  currentRole?: CurrentRole;
  assessments: AssessmentSummary[];
  activities: ActivityItem[];
}

/* ---------- Auth & Sessions ---------- */

export type OtpPurpose = 'signup' | 'signin';

export interface OtpRequestResponse {
  message: string;
  email: string;
  purpose: OtpPurpose;
  expiresInSeconds: number;
  cooldownSeconds: number;
  deliveryMode: 'smtp' | 'development_preview';
  devOtpPreview?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  userId: ID;
  email: string;
  displayName: string;
  onboardingCompleted: boolean;
}

export interface UserSessionInfo {
  id: ID;
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: ISODate;
  expiresAt: ISODate;
  isCurrent: boolean;
}

/* ---------- Assessments ---------- */

export type AssessmentType = 'interest' | 'aptitude' | 'personality' | 'technical';
export type AssessmentStatus = 'not_started' | 'in_progress' | 'submitted' | 'completed';

export interface AssessmentSummary {
  id: ID;
  type: AssessmentType;
  status: AssessmentStatus;
  answered: number;
  total: number;
  updatedAt: ISODate;
  submittedAt?: ISODate;
}

export type QuestionKind = 'single_choice' | 'multi_choice' | 'scale' | 'text';

export interface QuestionOption {
  id: string;
  label: string;
}

export interface AssessmentQuestion {
  id: ID;
  prompt: string;
  help?: string;
  kind: QuestionKind;
  required: boolean;
  options?: QuestionOption[];
  scale?: { min: number; max: number; minLabel: string; maxLabel: string };
  /** text questions */
  minLength?: number;
  maxLength?: number;
}

export interface AssessmentSection {
  id: ID;
  title: string;
  description?: string;
  questions: AssessmentQuestion[];
}

export type ResponseValue = string | string[] | number;
export type ResponseMap = Record<ID, ResponseValue>;

export interface ResultDimension {
  key: string;
  label: string;
  value: number;
  max: number;
  description?: string;
}

export interface AssessmentResults {
  dimensions: ResultDimension[];
  summary?: string;
  methodology?: string;
  generatedAt: ISODate;
}

export interface Assessment {
  id: ID;
  type: AssessmentType;
  title: string;
  description: string;
  status: AssessmentStatus;
  sections: AssessmentSection[];
  responses: ResponseMap;
  updatedAt: ISODate;
  results?: AssessmentResults;
}

export interface CreateAssessmentRequest {
  type: AssessmentType;
}
export interface SaveResponsesRequest {
  responses: { questionId: ID; value: ResponseValue }[];
}
export interface SaveResponsesResult {
  savedAt: ISODate;
  answered: number;
}

/* ---------- Careers & matching ---------- */

export interface Competency {
  id: ID;
  name: string;
  /** Required proficiency, 1-5. */
  requiredLevel: number;
  importance?: 'core' | 'important' | 'helpful';
}

export interface Career {
  id: ID;
  title: string;
  category: string;
  description: string;
  responsibilities?: string[];
  competencies: Competency[];
  educationRequirements: string[];
  industries: string[];
  industryNotes?: string;
}

export interface MatchedItem {
  name: string;
  detail?: string;
}
export interface MissingItem {
  name: string;
  priority: Priority;
}

export interface CareerMatch {
  careerId: ID;
  /** 1 = best, assigned by the backend. */
  rank: number;
  title: string;
  category: string;
  summary: string;
  /** Present only when the backend actually calculated one. Never invent a value. */
  score: number | null;
  explanation: string;
  strengths: MatchedItem[];
  missing: MissingItem[];
}

export interface CareerMatchesResponse {
  generatedAt?: ISODate;
  basedOnAssessmentIds: ID[];
  matches: CareerMatch[];
}

/* ---------- Skill gaps ---------- */

export type Priority = 'high' | 'medium' | 'low';

export interface SkillGapItem {
  skillId: ID;
  name: string;
  category?: string;
  currentLevel: number;
  requiredLevel: number;
  priority: Priority;
  history?: { at: ISODate; level: number }[];
  resourceIds?: ID[];
}

export interface SkillGapReport {
  careerId: ID;
  careerTitle: string;
  generatedAt: ISODate;
  items: SkillGapItem[];
}

/* ---------- Roadmaps ---------- */

export type Horizon = 'short' | 'medium' | 'long';
export type MilestoneStatus = 'not_started' | 'in_progress' | 'completed';

export interface RoadmapTask {
  id: ID;
  title: string;
  type: 'learn' | 'practice' | 'project' | 'reflect';
  done: boolean;
}
export interface ProjectIdea {
  id: ID;
  title: string;
  description: string;
}
export interface Milestone {
  id: ID;
  title: string;
  description: string;
  horizon: Horizon;
  targetLabel?: string;
  status: MilestoneStatus;
  tasks: RoadmapTask[];
  projects?: ProjectIdea[];
}
export interface Roadmap {
  id: ID;
  careerId: ID;
  title: string;
  createdAt: ISODate;
  milestones: Milestone[];
}
export interface RoadmapsResponse {
  roadmaps: Roadmap[];
}
export interface CreateRoadmapRequest {
  careerId: ID;
}
export interface UpdateMilestoneRequest {
  status?: MilestoneStatus;
  tasks?: { id: ID; done: boolean }[];
}

/* ---------- Learning ---------- */

export type LearningKind = 'course' | 'skill' | 'project' | 'path';
export interface LearningRecommendation {
  id: ID;
  kind: LearningKind;
  title: string;
  provider?: string;
  description: string;
  url?: string;
  skills: string[];
  level?: 'beginner' | 'intermediate' | 'advanced';
  durationLabel?: string;
  reason?: string;
}
export interface LearningRecommendationsResponse {
  recommendations: LearningRecommendation[];
}

/* ---------- Agents (AI Career Copilot) ---------- */

export type AgentRunStatus = 'queued' | 'running' | 'awaiting_review' | 'completed' | 'failed';
export type AgentStepStatus = 'pending' | 'running' | 'done' | 'failed';
export type ReviewState = 'not_required' | 'pending' | 'approved' | 'rejected';

export interface AgentStep {
  id: ID;
  label: string;
  status: AgentStepStatus;
  detail?: string;
}
export interface EvidenceSource {
  id: ID;
  title: string;
  url?: string;
  snippet?: string;
}
export interface AgentRun {
  id: ID;
  agent: string;
  status: AgentRunStatus;
  createdAt: ISODate;
  steps: AgentStep[];
  output?: { text: string; sources: EvidenceSource[] };
  review: { state: ReviewState; note?: string };
  error?: { code: string; message: string };
}
export interface CreateAgentRunRequest {
  agent: 'career_copilot' | 'transition_planner';
  input: { message: string; context?: Record<string, unknown> };
}

/* ---------- Errors ---------- */

export interface ApiErrorBody {
  code?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}
