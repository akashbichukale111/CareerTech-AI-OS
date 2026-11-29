'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, Menu, Sparkles, UserCircle, X } from 'lucide-react';
import { Toaster } from 'sonner';
import { ClarityProvider } from '@/modules/clarity/ClarityProvider';
import { ProfileProvider, useProfile } from '@/modules/clarity/ProfileContext';
import { CORE_ENGINE_LINKS, EW_BASE, EW_NAV_ITEMS, ewTitleFor, isEwActive } from './routes';

function SidebarBody({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-4 pt-6">
        <span
          className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-orange-600 to-amber-500 font-display text-lg font-extrabold text-white shadow-sm"
          aria-hidden
        >
          E
        </span>
        <div className="leading-tight">
          <p className="font-display text-base font-extrabold text-ink">CareerTech AI OS</p>
          <p className="text-xs font-semibold text-orange-600">Enterprise Workforce</p>
        </div>
      </div>

      <nav aria-label="Enterprise Workforce" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-1">
          {EW_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isEwActive(href, pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-gradient-to-r from-orange-600 to-amber-500 text-white shadow-md shadow-orange-500/20'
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

        <p className="mt-5 px-3 text-[11px] font-bold uppercase tracking-wider text-mute">Core Engines</p>
        <ul className="mt-1.5 space-y-1">
          {CORE_ENGINE_LINKS.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-semibold text-ink/80 hover:bg-orange-500/10 hover:text-ink"
              >
                <Icon className="h-4 w-4 text-orange-600" aria-hidden />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-1 border-t border-orange-900/10 p-3">
        <Link href="/profile" onClick={onNavigate} className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-semibold text-mute hover:bg-orange-500/10 hover:text-ink">
          <UserCircle className="h-4 w-4" aria-hidden /> Profile
        </Link>
        <Link href="/" className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-semibold text-mute hover:bg-orange-500/10 hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to CareerTech
        </Link>
      </div>
    </div>
  );
}

function EnterpriseShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname() || EW_BASE;
  const { data: profile } = useProfile();
  const [open, setOpen] = useState(false);
  const title = ewTitleFor(pathname);
  const initial = profile?.displayName?.trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50/70 via-white to-amber-50/50 lg:grid lg:grid-cols-[276px_1fr]">
      <aside className="hidden border-r border-orange-900/10 bg-white/85 backdrop-blur lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarBody pathname={pathname} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-orange-900/10 bg-white/80 px-4 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <Dialog.Root open={open} onOpenChange={setOpen}>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-orange-900/10 bg-white text-ink lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-xs lg:hidden" />
                <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-xl focus:outline-none lg:hidden">
                  <div className="flex items-center justify-end p-2">
                    <Dialog.Close asChild>
                      <button type="button" aria-label="Close navigation menu" className="rounded-xl p-2 text-mute hover:bg-orange-500/10">
                        <X className="h-5 w-5" />
                      </button>
                    </Dialog.Close>
                  </div>
                  <SidebarBody pathname={pathname} onNavigate={() => setOpen(false)} />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <div>
              <h1 className="font-display text-lg font-extrabold text-ink">{title}</h1>
              <p className="text-xs text-mute">Program 05 · Multi-Tenant Enterprise Talent Intelligence</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={`${EW_BASE}/copilot`}
              className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-orange-700 shadow-xs hover:bg-orange-50"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> Workforce Copilot
            </Link>
            <Link
              href="/profile"
              aria-label="User profile"
              className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-orange-600 to-amber-500 text-xs font-bold text-white shadow-xs"
            >
              {initial || <UserCircle className="h-4 w-4" />}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export function EnterpriseShell({ children }: { children: ReactNode }) {
  return (
    <ClarityProvider>
      <ProfileProvider>
        <EnterpriseShellInner>{children}</EnterpriseShellInner>
      </ProfileProvider>
    </ClarityProvider>
  );
}
