'use client';
import Link from 'next/link';
import { Menu, Settings, Sparkles } from 'lucide-react';
import { buttonClass } from './ui/Button';
import { CLARITY_BASE } from '@/modules/clarity/routes';

interface Props { title: string; displayName?: string; onOpenMenu: () => void; menuOpen: boolean }

export function CareerTopbar({ title, displayName, onOpenMenu, menuOpen }: Props) {
  const initial = displayName?.trim().charAt(0).toUpperCase();
  return (
    <header className="sticky top-0 z-30 border-b border-violet-900/10 bg-white/75 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button" onClick={onOpenMenu} aria-label="Open navigation menu" aria-expanded={menuOpen} aria-controls="mobile-nav"
          className="grid h-11 w-11 place-items-center rounded-2xl border border-violet-900/10 bg-white/80 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
        <p className="min-w-0 flex-1 truncate font-display text-lg font-bold text-ink" aria-hidden>{title}</p>
        <Link href={`${CLARITY_BASE}/copilot`} className={buttonClass('secondary', 'sm', 'hidden sm:inline-flex')}>
          <Sparkles className="h-4 w-4" aria-hidden /> Ask the Copilot
        </Link>
        <Link
          href="/settings"
          aria-label="Account settings"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-violet-900/10 bg-white/80 text-mute transition hover:text-ink"
        >
          <Settings className="h-4 w-4" aria-hidden />
        </Link>
        {initial && (
          <Link
            href="/profile"
            className="flex items-center gap-2 rounded-full border border-violet-900/10 bg-white/80 py-1 pl-1 pr-3 transition hover:bg-white"
            aria-label={`Signed in as ${displayName}`}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-900 font-display text-xs font-bold text-white" aria-hidden>
              {initial}
            </span>
            <span className="hidden max-w-[130px] truncate text-xs font-semibold text-ink md:inline">{displayName}</span>
          </Link>
        )}
      </div>
    </header>
  );
}
