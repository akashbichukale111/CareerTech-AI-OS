'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bot, Compass, Home, LayoutGrid, UserCircle } from 'lucide-react';

const ITEMS = [
  { href: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
  {
    href: '/#programs',
    label: 'Explore',
    icon: LayoutGrid,
    match: (p: string) => p.startsWith('/programs/'),
  },
  {
    href: '/clarity/progress',
    label: 'Progress',
    icon: Compass,
    match: (p: string) => p.startsWith('/clarity') || p.startsWith('/positioning') || p.startsWith('/visibility'),
  },
  {
    href: '/clarity/copilot',
    label: 'AI Copilot',
    icon: Bot,
    match: (p: string) => p.endsWith('/copilot'),
  },
  {
    href: '/profile',
    label: 'Profile',
    icon: UserCircle,
    match: (p: string) => p === '/profile' || p === '/settings' || p === '/signin' || p === '/signup',
  },
];

export function MobileBottomNav() {
  const pathname = usePathname() || '/';

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-violet-900/10 bg-white/92 backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={label}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-semibold transition-colors ${
                  active ? 'text-violet-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span
                  className={`grid h-7 w-11 place-items-center rounded-full transition-colors ${
                    active ? 'bg-violet-100 text-violet-700' : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden />
                </span>
                <span className="truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
