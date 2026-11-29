'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, Briefcase, Compass, Menu, Settings, Sparkles, UserCircle, X } from 'lucide-react';
import { Toaster } from 'sonner';
import { ClarityProvider } from '@/modules/clarity/ClarityProvider';
import { ProfileProvider, useProfile } from '@/modules/clarity/ProfileContext';
import { VIS_NAV_ITEMS, VISIBILITY_BASE, isVisActive, visTitleFor } from './routes';

function SidebarBody({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-4 pt-6">
        <span
          className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-400 font-display text-lg font-extrabold text-white shadow-sm"
          aria-hidden
        >
          V
        </span>
        <div className="leading-tight">
          <p className="font-display text-base font-extrabold text-ink">CareerTech AI OS</p>
          <p className="text-xs font-semibold text-teal-600">Digital Visibility</p>
        </div>
      </div>

      <nav aria-label="Digital Visibility" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-1">
          {VIS_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isVisActive(href, pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-md shadow-teal-500/20'
                      : 'text-mute hover:bg-teal-500/10 hover:text-ink'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-1 border-t border-teal-900/10 p-3">
        <Link
          href="/clarity"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-500/10"
        >
          <Compass className="h-4 w-4" aria-hidden /> Career Clarity (M01)
        </Link>
        <Link
          href="/positioning"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-orange-600 hover:bg-orange-500/10"
        >
          <Briefcase className="h-4 w-4" aria-hidden /> Positioning (M02)
        </Link>
        <Link
          href="/profile"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-mute hover:bg-teal-500/10 hover:text-ink"
        >
          <UserCircle className="h-4 w-4" aria-hidden /> Profile
        </Link>
        <Link
          href="/settings"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-mute hover:bg-teal-500/10 hover:text-ink"
        >
          <Settings className="h-4 w-4" aria-hidden /> Settings
        </Link>
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-mute hover:bg-teal-500/10 hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to CareerTech
        </Link>
      </div>
    </div>
  );
}

function VisibilityShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname() || VISIBILITY_BASE;
  const { data: profile } = useProfile();
  const [open, setOpen] = useState(false);
  const title = visTitleFor(pathname);
  const initial = profile?.displayName?.trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50/60 via-white to-emerald-50/50 lg:grid lg:grid-cols-[264px_1fr]">
      <a
        href="#vis-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to main content
      </a>

      <aside className="hidden border-r border-teal-900/10 bg-white/80 backdrop-blur-xl lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarBody pathname={pathname} />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-teal-900/10 bg-white/80 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <Dialog.Root open={open} onOpenChange={setOpen}>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  aria-label="Open menu"
                  className="grid h-10 w-10 place-items-center rounded-xl border border-teal-900/10 bg-white text-ink lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-xs lg:hidden" />
                <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-2xl lg:hidden">
                  <Dialog.Title className="sr-only">Digital Visibility Navigation</Dialog.Title>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                    className="absolute right-3 top-4 grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-teal-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <SidebarBody pathname={pathname} onNavigate={() => setOpen(false)} />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <h1 className="font-display text-lg font-extrabold text-ink sm:text-xl">{title}</h1>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/visibility/advisor"
              className="hidden items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" /> Presence Advisor
            </Link>
            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-full border border-teal-900/10 bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-xs"
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-emerald-500 text-[11px] font-bold text-white">
                {initial || 'U'}
              </span>
              <span className="hidden max-w-[140px] truncate sm:inline">{profile?.displayName || 'CareerTech User'}</span>
            </Link>
          </div>
        </header>

        <main id="vis-main" className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-8">
          {children}
        </main>
      </div>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export function VisibilityShell({ children }: { children: ReactNode }) {
  return (
    <ClarityProvider>
      <ProfileProvider>
        <VisibilityShellInner>{children}</VisibilityShellInner>
      </ProfileProvider>
    </ClarityProvider>
  );
}
