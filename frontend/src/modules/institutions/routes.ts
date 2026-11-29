import type { ComponentType } from 'react';
import {
  BarChart3,
  Bot,
  Building2,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  Globe2,
  Layers,
  LayoutDashboard,
  Sparkles,
  Users,
} from 'lucide-react';

export const INST_BASE = '/programs/educational-institutions';

export interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

export const INST_NAV_ITEMS: NavItem[] = [
  { href: INST_BASE, label: 'Program Overview', icon: Sparkles },
  { href: `${INST_BASE}/dashboard`, label: 'Admin & Setup Wizard', icon: LayoutDashboard },
  { href: `${INST_BASE}/structure`, label: 'Departments & Batches', icon: Layers },
  { href: `${INST_BASE}/students`, label: 'Students & CSV Import', icon: Users },
  { href: `${INST_BASE}/assessments`, label: 'Assessments & Programs', icon: ClipboardCheck },
  { href: `${INST_BASE}/analytics`, label: 'Analytics & Reports', icon: BarChart3 },
  { href: `${INST_BASE}/copilot`, label: 'Institutional Copilot', icon: Bot },
];

export const CORE_ENGINE_LINKS: NavItem[] = [
  { href: '/clarity', label: 'Career Clarity (M01)', icon: Compass },
  { href: '/positioning', label: 'Positioning (M02)', icon: FileSpreadsheet },
  { href: '/visibility', label: 'Digital Visibility (M03)', icon: Globe2 },
];

export function isInstActive(href: string, pathname: string): boolean {
  if (href === INST_BASE) return pathname === INST_BASE;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function instTitleFor(pathname: string): string {
  return INST_NAV_ITEMS.find((i) => isInstActive(i.href, pathname))?.label ?? 'Educational Institutions';
}

export { Building2 };
