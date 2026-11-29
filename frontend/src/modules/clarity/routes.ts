import { BarChart3, BookOpen, ClipboardList, LayoutDashboard, Route, Shuffle, Sparkles, Target, Telescope, type LucideIcon } from 'lucide-react';

export const CLARITY_BASE = '/clarity';

export interface NavItem { href: string; label: string; title: string; icon: LucideIcon }

export const NAV_ITEMS: NavItem[] = [
  { href: CLARITY_BASE, label: 'Dashboard', title: 'Career Clarity', icon: LayoutDashboard },
  { href: `${CLARITY_BASE}/assessments`, label: 'Assessments', title: 'Assessments', icon: ClipboardList },
  { href: `${CLARITY_BASE}/discovery`, label: 'Career discovery', title: 'Career discovery', icon: Telescope },
  { href: `${CLARITY_BASE}/matches`, label: 'Career match', title: 'Career match', icon: Target },
  { href: `${CLARITY_BASE}/skill-gaps`, label: 'Skill gaps', title: 'Skill gap intelligence', icon: BarChart3 },
  { href: `${CLARITY_BASE}/roadmap`, label: 'Roadmap', title: 'Career roadmap', icon: Route },
  { href: `${CLARITY_BASE}/transition`, label: 'Career transition', title: 'Career transition', icon: Shuffle },
  { href: `${CLARITY_BASE}/learning`, label: 'Learning', title: 'Learning recommendations', icon: BookOpen },
  { href: `${CLARITY_BASE}/progress`, label: 'Progress', title: 'Career progress', icon: BarChart3 },
  { href: `${CLARITY_BASE}/copilot`, label: 'AI Copilot', title: 'AI Career Copilot', icon: Sparkles },
];

export const isActive = (href: string, pathname: string) => (href === CLARITY_BASE ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
export const titleFor = (pathname: string) => NAV_ITEMS.filter((n) => isActive(n.href, pathname)).sort((a, b) => b.href.length - a.href.length)[0]?.title ?? 'Career Clarity';
