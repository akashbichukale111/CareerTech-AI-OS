'use client';

import Link from 'next/link';
import { ShieldCheck, Lock, MailCheck } from 'lucide-react';
import type { ReactNode } from 'react';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-lavender-100 px-4 py-8 sm:px-6">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-extrabold text-ink">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-orange-400 text-sm text-white shadow-sm">
            ◆
          </span>
          <span>
            CareerTech <span className="text-xs font-semibold text-violet-600">AI OS</span>
          </span>
        </Link>
        <Link
          href="/"
          className="rounded-full border border-violet-200 bg-white/80 px-4 py-1.5 text-sm font-medium text-ink transition hover:bg-white"
        >
          ← Back to Home
        </Link>
      </header>

      <main className="mx-auto my-8 w-full max-w-md">
        <div className="rounded-3xl border border-violet-200/80 bg-white/90 p-7 shadow-xl shadow-violet-500/10 backdrop-blur-md sm:p-8">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified Email OTP · HttpOnly Session
          </div>

          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>

          <div className="mt-6">{children}</div>

          {footer && <div className="mt-6 border-t border-violet-100 pt-4 text-center text-sm text-muted">{footer}</div>}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs text-muted">
          <div className="flex items-center gap-2 rounded-xl border border-violet-200/60 bg-white/70 px-3 py-2">
            <Lock className="h-3.5 w-3.5 shrink-0 text-violet-600" aria-hidden="true" />
            <span>HMAC-SHA256 hashed OTPs</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-violet-200/60 bg-white/70 px-3 py-2">
            <MailCheck className="h-3.5 w-3.5 shrink-0 text-violet-600" aria-hidden="true" />
            <span>Attempt &amp; rate-limit protected</span>
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-muted">
        © 2026 CareerTech AI OS · Module 01 Career Clarity Engine
      </footer>
    </div>
  );
}
