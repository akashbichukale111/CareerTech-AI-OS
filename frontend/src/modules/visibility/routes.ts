import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  Bot,
  FolderGit2,
  GitBranch,
  Globe,
  LayoutDashboard,
  SearchCheck,
  Sparkles,
} from 'lucide-react';

export const VISIBILITY_BASE = '/visibility';

export interface VisNavItem {
  href: string;
  label: string;
  title: string;
  icon: LucideIcon;
}

export const VIS_NAV_ITEMS: VisNavItem[] = [
  { href: '/visibility', label: 'Dashboard', title: 'Digital Visibility Dashboard', icon: LayoutDashboard },
  { href: '/visibility/builder', label: 'Portfolio Builder', title: 'AI Portfolio & Website Builder', icon: Globe },
  { href: '/visibility/projects', label: 'Project Showcase', title: 'Project Showcase & AI Storyteller', icon: FolderGit2 },
  { href: '/visibility/github', label: 'GitHub Insights', title: 'GitHub Repository Importer', icon: GitBranch },
  { href: '/visibility/branding', label: 'Branding Studio', title: 'AI Bio & Personal Branding', icon: Sparkles },
  { href: '/visibility/seo', label: 'SEO Optimizer', title: 'SEO Readiness & Social Preview', icon: SearchCheck },
  { href: '/visibility/analytics', label: 'Analytics', title: 'Real Portfolio Analytics', icon: BarChart3 },
  { href: '/visibility/advisor', label: 'Presence Advisor', title: 'AI Digital Presence Advisor', icon: Bot },
];

export function isVisActive(href: string, pathname: string): boolean {
  if (href === VISIBILITY_BASE) return pathname === VISIBILITY_BASE;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function visTitleFor(pathname: string): string {
  return VIS_NAV_ITEMS.find((item) => isVisActive(item.href, pathname))?.title ?? 'Digital Visibility Engine';
}
