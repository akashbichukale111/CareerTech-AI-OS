'use client';
import Link from 'next/link';
import { ArrowLeft, Briefcase, Globe, Settings, UserCircle } from 'lucide-react';
import { cn } from './ui/cn';
import { NAV_ITEMS, isActive } from '@/modules/clarity/routes';

interface Props { pathname: string; onNavigate?: () => void; homeHref?: string; idPrefix?: string }

export function CareerSidebar({ pathname, onNavigate, homeHref = '/', idPrefix = 'nav' }: Props) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-4 pt-6">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-violet-400 font-display text-lg font-extrabold text-white" aria-hidden>C</span>
        <div className="leading-tight">
          <p className="font-display text-base font-extrabold text-ink">CareerTech AI OS</p>
          <p className="text-xs text-mute">Career Clarity Engine</p>
        </div>
      </div>
      <nav aria-label="Career Clarity" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href, pathname);
            return (
              <li key={`${idPrefix}-${href}`}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn('flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600', active ? 'bg-violet-700 text-white shadow-glass' : 'text-mute hover:bg-violet-500/10 hover:text-ink')}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="space-y-1 border-t border-violet-900/10 p-3">
        <Link href="/positioning" onClick={onNavigate} className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-500/10">
          <Briefcase className="h-4 w-4" aria-hidden /> Positioning (M02)
        </Link>
        <Link href="/visibility" onClick={onNavigate} className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-500/10">
          <Globe className="h-4 w-4" aria-hidden /> Digital Visibility (M03)
        </Link>
        <Link href="/profile" onClick={onNavigate} className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-mute hover:bg-violet-500/10 hover:text-ink">
          <UserCircle className="h-4 w-4" aria-hidden /> Profile
        </Link>
        <Link href="/settings" onClick={onNavigate} className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-mute hover:bg-violet-500/10 hover:text-ink">
          <Settings className="h-4 w-4" aria-hidden /> Settings
        </Link>
        <a href={homeHref} className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-mute hover:bg-violet-500/10 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to CareerTech
        </a>
      </div>
    </div>
  );
}
