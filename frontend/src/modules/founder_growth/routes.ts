import type { LucideIcon } from 'lucide-react';
import {
  Bot,
  Briefcase,
  Compass,
  Crown,
  Flame,
  Globe,
  LayoutDashboard,
  Lightbulb,
  Presentation,
  Rocket,
  TrendingUp,
} from 'lucide-react';

export const GROWTH_BASE = '/programs/professional-founder-growth';

export interface GrowthNavItem {
  href: string;
  label: string;
  title: string;
  icon: LucideIcon;
}

export const GROWTH_NAV_ITEMS: GrowthNavItem[] = [
  { href: '/programs/professional-founder-growth', label: 'Program Overview', title: 'Professional & Founder Growth', icon: Rocket },
  { href: '/programs/professional-founder-growth/dashboard', label: 'Growth Dashboard', title: 'Personalized Growth & Goal Hub', icon: LayoutDashboard },
  { href: '/programs/professional-founder-growth/transition', label: 'Career Transition', title: 'Career Transition Intelligence', icon: TrendingUp },
  { href: '/programs/professional-founder-growth/leadership', label: 'Leadership Lab', title: 'Leadership Development & Simulations', icon: Crown },
  { href: '/programs/professional-founder-growth/venture-lab', label: 'Venture Lab & BMC', title: 'Founder Clarity & Venture Development Lab', icon: Lightbulb },
  { href: '/programs/professional-founder-growth/pitch-incubators', label: 'Pitch & Incubators', title: 'Pitch Deck, Investor Readiness & Incubators', icon: Presentation },
  { href: '/programs/professional-founder-growth/copilot', label: 'AI Growth Copilot', title: 'AI Professional & Founder Copilot', icon: Bot },
];

export const CORE_ENGINE_LINKS = [
  { href: '/clarity', label: 'Career Clarity (M01)', icon: Compass },
  { href: '/positioning', label: 'Positioning (M02)', icon: Briefcase },
  { href: '/visibility', label: 'Digital Visibility (M03)', icon: Globe },
];

export function isGrowthActive(href: string, pathname: string): boolean {
  if (href === GROWTH_BASE) return pathname === GROWTH_BASE;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function growthTitleFor(pathname: string): string {
  return GROWTH_NAV_ITEMS.find((item) => isGrowthActive(item.href, pathname))?.title ?? 'Professional & Founder Growth';
}

export const GOAL_LABELS: Record<string, string> = {
  career_transition: 'Career Transition',
  leadership: 'Leadership Development',
  professional_growth: 'Professional Growth',
  founder_clarity: 'Founder Clarity',
  venture_development: 'Venture Development',
};
