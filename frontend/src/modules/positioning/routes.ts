import {
  Award,
  Briefcase,
  CheckSquare,
  FileSearch,
  FileText,
  LayoutDashboard,
  Linkedin,
  Mail,
  MessageSquareCode,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

export const POSITIONING_BASE = '/positioning';

export interface PosNavItem {
  href: string;
  label: string;
  title: string;
  icon: LucideIcon;
}

export const POS_NAV_ITEMS: PosNavItem[] = [
  { href: POSITIONING_BASE, label: 'Dashboard', title: 'Positioning Dashboard', icon: LayoutDashboard },
  { href: `${POSITIONING_BASE}/resumes`, label: 'Resume Builder', title: 'AI Resume Builder & Parser', icon: FileText },
  { href: `${POSITIONING_BASE}/ats`, label: 'ATS Analysis', title: 'ATS Evaluation Engine', icon: FileSearch },
  { href: `${POSITIONING_BASE}/jobs`, label: 'Job Matching', title: 'Job Description Matching', icon: Briefcase },
  { href: `${POSITIONING_BASE}/linkedin`, label: 'LinkedIn Optimizer', title: 'LinkedIn & Branding', icon: Linkedin },
  { href: `${POSITIONING_BASE}/interviews`, label: 'Interview Coach', title: 'AI Interview Coach', icon: MessageSquareCode },
  { href: `${POSITIONING_BASE}/cover-letters`, label: 'Cover Letters', title: 'Cover Letter Generator', icon: Mail },
  { href: `${POSITIONING_BASE}/applications`, label: 'Applications', title: 'Job Application Tracker', icon: CheckSquare },
  { href: `${POSITIONING_BASE}/readiness`, label: 'Job Readiness', title: 'Readiness & Skill Intelligence', icon: Award },
  { href: `${POSITIONING_BASE}/copilot`, label: 'AI Copilot', title: 'Positioning AI Copilot', icon: Sparkles },
];

export const isPosActive = (href: string, pathname: string) =>
  href === POSITIONING_BASE ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

export const posTitleFor = (pathname: string) =>
  POS_NAV_ITEMS.filter((n) => isPosActive(n.href, pathname)).sort((a, b) => b.href.length - a.href.length)[0]?.title ??
  'Professional Positioning Engine';
