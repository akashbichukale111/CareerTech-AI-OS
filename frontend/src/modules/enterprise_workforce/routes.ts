import type { ComponentType } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bot,
  BriefcaseBusiness,
  Building,
  Compass,
  FileSpreadsheet,
  Globe2,
  Layers,
  LayoutDashboard,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react';

export const EW_BASE = '/programs/enterprise-workforce';

export interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

export const EW_NAV_ITEMS: NavItem[] = [
  { href: EW_BASE, label: 'Workforce Overview', icon: Sparkles },
  { href: `${EW_BASE}/dashboard`, label: 'Admin & Setup Wizard', icon: LayoutDashboard },
  { href: `${EW_BASE}/skills`, label: 'Skills & Employees', icon: Users },
  { href: `${EW_BASE}/mobility`, label: 'Internal Mobility & IDPs', icon: ArrowLeftRight },
  { href: `${EW_BASE}/reskilling`, label: 'Reskilling & Outplacement', icon: RefreshCw },
  { href: `${EW_BASE}/analytics`, label: 'Analytics & Reports', icon: BarChart3 },
  { href: `${EW_BASE}/copilot`, label: 'AI Workforce Copilot', icon: Bot },
];

export const CORE_ENGINE_LINKS: NavItem[] = [
  { href: '/clarity', label: 'Career Clarity (M01)', icon: Compass },
  { href: '/positioning', label: 'Positioning (M02)', icon: FileSpreadsheet },
  { href: '/visibility', label: 'Digital Visibility (M03)', icon: Globe2 },
];

export function isEwActive(href: string, pathname: string): boolean {
  if (href === EW_BASE) return pathname === EW_BASE;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function ewTitleFor(pathname: string): string {
  return EW_NAV_ITEMS.find((i) => isEwActive(i.href, pathname))?.label ?? 'Enterprise Workforce';
}

export { BriefcaseBusiness, Building, Layers };
