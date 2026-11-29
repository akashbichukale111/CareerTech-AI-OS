import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  Bot,
  Briefcase,
  Compass,
  FileText,
  Globe,
  LayoutDashboard,
  Map,
  Rocket,
  Target,
} from 'lucide-react';

export const GRAD_BASE = '/programs/graduate-career-launch';

export interface GradNavItem {
  href: string;
  label: string;
  title: string;
  icon: LucideIcon;
}

export const GRAD_NAV_ITEMS: GradNavItem[] = [
  { href: '/programs/graduate-career-launch', label: 'Program Overview', title: 'Graduate Career Launch', icon: Rocket },
  { href: '/programs/graduate-career-launch/dashboard', label: 'Graduate Dashboard', title: 'Graduate Onboarding & Readiness', icon: LayoutDashboard },
  { href: '/programs/graduate-career-launch/readiness', label: 'Readiness & Skill Gaps', title: 'Employability & Skill Gap Intelligence', icon: Target },
  { href: '/programs/graduate-career-launch/roadmap', label: 'Launch Roadmap', title: 'Personalized Skill & Career Roadmap', icon: Map },
  { href: '/programs/graduate-career-launch/practice', label: 'Aptitude & Interview Lab', title: 'Aptitude, Communication & Interview Prep', icon: BarChart3 },
  { href: '/programs/graduate-career-launch/copilot', label: 'AI Launch Copilot', title: 'AI Graduate Career Copilot', icon: Bot },
];

export const ENGINE_LINKS = [
  { href: '/positioning/resumes', label: 'Resume & ATS (M02)', icon: FileText },
  { href: '/positioning/jobs', label: 'Job & App Tracker (M02)', icon: Briefcase },
  { href: '/visibility/builder', label: 'Portfolio Showcase (M03)', icon: Globe },
  { href: '/clarity', label: 'Career Clarity (M01)', icon: Compass },
];

export function isGradActive(href: string, pathname: string): boolean {
  if (href === GRAD_BASE) return pathname === GRAD_BASE;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function gradTitleFor(pathname: string): string {
  return GRAD_NAV_ITEMS.find((item) => isGradActive(item.href, pathname))?.title ?? 'Graduate Career Launch';
}
