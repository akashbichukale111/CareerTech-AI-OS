import type { ComponentType } from 'react';
import {
  BarChart3,
  Bot,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  Globe2,
  Layers,
  LayoutDashboard,
  Lightbulb,
  Rocket,
  Sparkles,
  Users,
} from 'lucide-react';

export const INC_BASE = '/programs/incubator-programs';

export interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

export const INC_NAV_ITEMS: NavItem[] = [
  { href: INC_BASE, label: 'Incubator Overview', icon: Sparkles },
  { href: `${INC_BASE}/dashboard`, label: 'Admin & Setup Wizard', icon: LayoutDashboard },
  { href: `${INC_BASE}/applications`, label: 'Applications & Cohorts', icon: ClipboardCheck },
  { href: `${INC_BASE}/startups`, label: 'Venture Lab & MVP', icon: Rocket },
  { href: `${INC_BASE}/mentors`, label: 'Mentorship Network', icon: Users },
  { href: `${INC_BASE}/funding`, label: 'Funding & Reports', icon: BarChart3 },
  { href: `${INC_BASE}/copilot`, label: 'AI Incubator Copilot', icon: Bot },
];

export const CORE_ENGINE_LINKS: NavItem[] = [
  { href: '/clarity', label: 'Career Clarity (M01)', icon: Compass },
  { href: '/positioning', label: 'Positioning (M02)', icon: FileSpreadsheet },
  { href: '/visibility', label: 'Digital Visibility (M03)', icon: Globe2 },
];

export function isIncActive(href: string, pathname: string): boolean {
  if (href === INC_BASE) return pathname === INC_BASE;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function incTitleFor(pathname: string): string {
  return INC_NAV_ITEMS.find((i) => isIncActive(i.href, pathname))?.label ?? 'Incubator Programs';
}

export { Layers, Lightbulb };
