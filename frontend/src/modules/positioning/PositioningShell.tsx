'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, Compass, Menu, Settings, Sparkles, UserCircle, X } from 'lucide-react';
import { Toaster } from 'sonner';
import { ClarityProvider } from '@/modules/clarity/ClarityProvider';
import { ProfileProvider, useProfile } from '@/modules/clarity/ProfileContext';
import { POS_NAV_ITEMS, POSITIONING_BASE, isPosActive, posTitleFor } from './routes';

function SidebarBody({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-4 pt-6">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 font-display text-lg font-extrabold text-white shadow-sm" aria-hidden>
          P
        </span>
        <div className="leading-tight">
          <p className="font-display text-base font-extrabold text-ink">CareerTech AI OS</p>
          <p className="text-xs font-semibold text-orange-600">Positioning Engine</p>
        </div>
      </div>

      <nav aria-label="Professional Positioning" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-1">
          {POS_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isPosActive(href, pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/20'
                      : 'text-mute hover:bg-orange-500/10 hover:text-ink'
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

      <div className="space-y-1 border-t border-orange-900/10 p-3">
        <Link href="/clarity" onClick={onNavigate} className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-500/10">
          <Compass className="h-4 w-4" aria-hidden /> Career Clarity (M01)
        </Link>
        <Link href="/visibility" onClick={onNavigate} className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-500/10">
          <Sparkles className="h-4 w-4" aria-hidden /> Digital Visibility (M03)
        </Link>
        <Link href="/profile" onClick={onNavigate} className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-mute hover:bg-orange-500/10 hover:text-ink">
          <UserCircle className="h-4 w-4" aria-hidden /> Profile
        </Link>
        <Link href="/settings" onClick={onNavigate} className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-mute hover:bg-orange-500/10 hover:text-ink">
          <Settings className="h-4 w-4" aria-hidden /> Settings
        </Link>
        <Link href="/" className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-mute hover:bg-orange-500/10 hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to CareerTech
        </Link>
      </div>
    </div>
  );
}

function PositioningShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname() || POSITIONING_BASE;
  const { data: profile } = useProfile();
  const [open, setOpen] = useState(false);
  const title = posTitleFor(pathname);
  const initial = profile?.displayName?.trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50/60 via-white to-lavender-100/50 lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#pos-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-2">
        Skip to main content
      </a>

      <aside className="hidden border-r border-orange-900/10 bg-white/75 backdrop-blur-xl lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarBody pathname={pathname} />
      </aside>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm lg:hidden" />
          <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-2xl lg:hidden">
            <Dialog.Title className="sr-only">Positioning navigation</Dialog.Title>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 grid h-10 w-10 place-items-center rounded-xl text-mute hover:bg-orange-50"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarBody pathname={pathname} onNavigate={() => setOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-orange-900/10 bg-white/80 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open navigation menu"
              className="grid h-10 w-10 place-items-center rounded-xl border border-orange-200 bg-white text-ink lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="min-w-0 flex-1 truncate font-display text-lg font-bold text-ink">{title}</p>
            <Link
              href={`${POSITIONING_BASE}/copilot`}
              className="hidden items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> Positioning Copilot
            </Link>
            {initial && (
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-full border border-orange-200 bg-white py-1 pl-1 pr-3 text-xs font-semibold text-ink hover:bg-orange-50"
                aria-label={`Signed in as ${profile?.displayName}`}
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500 font-display text-xs font-bold text-white">
                  {initial}
                </span>
                <span className="hidden max-w-[130px] truncate md:inline">{profile?.displayName}</span>
              </Link>
            )}
          </div>
        </header>

        <main id="pos-main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
        <Toaster position="bottom-right" richColors closeButton />
      </div>
    </div>
  );
}

export function PositioningShell({ children }: { children: ReactNode }) {
  return (
    <ClarityProvider>
      <ProfileProvider>
        <PositioningShellInner>{children}</PositioningShellInner>
      </ProfileProvider>
    </ClarityProvider>
  );
}
