import type { LucideIcon } from 'lucide-react';
import {
  Bot,
  Building2,
  Compass,
  GitCompare,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  Sparkles,
  Users,
} from 'lucide-react';

export const SCHOOL_BASE = '/programs/school-career';

export interface SchoolNavItem {
  href: string;
  label: string;
  title: string;
  icon: LucideIcon;
}

export const SCHOOL_NAV_ITEMS: SchoolNavItem[] = [
  { href: '/programs/school-career', label: 'Program Overview', title: 'School Career Programs', icon: Sparkles },
  { href: '/programs/school-career/student', label: 'Student Dashboard', title: 'Student Dashboard & Onboarding', icon: LayoutDashboard },
  { href: '/programs/school-career/potential-discovery', label: 'Grades 3–7 · Discovery', title: 'Potential Discovery (Grades 3–7)', icon: Compass },
  { href: '/programs/school-career/stream-clarity', label: 'Grades 8–10 · Streams', title: 'Stream Clarity & Comparison Lab', icon: GitCompare },
  { href: '/programs/school-career/degree-guidance', label: 'Grades 11–12 · Degrees', title: 'Degree & Higher Education Explorer', icon: GraduationCap },
  { href: '/programs/school-career/guide', label: 'AI Career Guide & Lab', title: 'AI School Career Guide & Simulation Lab', icon: Bot },
  { href: '/programs/school-career/parent', label: 'Parent Dashboard', title: 'Parent & Guardian Workspace', icon: Users },
  { href: '/programs/school-career/counsellor', label: 'Counsellor Workspace', title: 'Counsellor Review Workspace', icon: HeartHandshake },
  { href: '/programs/school-career/school-admin', label: 'School Admin', title: 'School Organization Admin', icon: Building2 },
];

export function isSchoolActive(href: string, pathname: string): boolean {
  if (href === SCHOOL_BASE) return pathname === SCHOOL_BASE;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function schoolTitleFor(pathname: string): string {
  return SCHOOL_NAV_ITEMS.find((item) => isSchoolActive(item.href, pathname))?.title ?? 'School Career Programs';
}
