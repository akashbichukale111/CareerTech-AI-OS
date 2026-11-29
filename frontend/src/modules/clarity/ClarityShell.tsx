'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Toaster } from 'sonner';
import { CareerSidebar } from '@/components/clarity/CareerSidebar';
import { CareerTopbar } from '@/components/clarity/CareerTopbar';
import { MockDataBanner } from '@/components/clarity/States';
import type { ClarityClient } from '@/services/clarity/client';
import type { ApiMode } from '@/services/clarity';
import { ClarityProvider, useClarity } from './ClarityProvider';
import { ProfileProvider, useProfile } from './ProfileContext';
import { titleFor } from './routes';

const HOME = process.env.NEXT_PUBLIC_HOME_URL || '/';

function Frame({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/clarity';
  const { mode } = useClarity();
  const { data } = useProfile();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="min-h-screen lg:pl-72">
      <a href="#clarity-main" className="sr-only z-[60] rounded-xl bg-white px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-violet-900/10 bg-white/70 backdrop-blur-xl lg:block">
        <CareerSidebar pathname={pathname} homeHref={HOME} idPrefix="desktop" />
      </aside>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-violet-950/40 backdrop-blur-sm lg:hidden" />
          <Dialog.Content id="mobile-nav" aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-[19rem] max-w-[86vw] bg-white shadow-lift focus:outline-none lg:hidden">
            <Dialog.Title className="sr-only">Career Clarity navigation</Dialog.Title>
            <Dialog.Close className="absolute right-3 top-4 grid h-10 w-10 place-items-center rounded-full text-mute hover:bg-violet-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600" aria-label="Close navigation menu"><X className="h-5 w-5" aria-hidden /></Dialog.Close>
            <CareerSidebar pathname={pathname} homeHref={HOME} onNavigate={() => setOpen(false)} idPrefix="mobile" />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {mode === 'mock' && <MockDataBanner />}
      <CareerTopbar title={titleFor(pathname)} displayName={data?.displayName} onOpenMenu={() => setOpen(true)} menuOpen={open} />
      <main id="clarity-main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8">{children}</main>
      <Toaster position="bottom-right" richColors closeButton toastOptions={{ classNames: { toast: 'font-sans' } }} />
    </div>
  );
}

export function ClarityShell({ children, client, mode }: { children: ReactNode; client?: ClarityClient; mode?: ApiMode }) {
  return (
    <ClarityProvider client={client} mode={mode}>
      <ProfileProvider><Frame>{children}</Frame></ProfileProvider>
    </ClarityProvider>
  );
}
