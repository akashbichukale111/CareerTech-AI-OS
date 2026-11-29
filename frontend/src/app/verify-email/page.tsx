'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, RefreshCw } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { createConfiguredClient, toUserMessage } from '@/services/clarity';
import type { OtpPurpose } from '@/types/clarity';

interface OtpMeta {
  email: string;
  purpose: OtpPurpose;
  deliveryMode: 'smtp' | 'development_preview';
  devOtpPreview?: string | null;
  challengeToken?: string | null;
  expiresInSeconds?: number;
  cooldownSeconds?: number;
  fullName?: string;
}

function VerifyEmailInner() {
  const router = useRouter();
  const params = useSearchParams();
  const email = (params.get('email') ?? '').trim().toLowerCase();
  const purpose = (params.get('purpose') === 'signup' ? 'signup' : 'signin') as OtpPurpose;

  const [code, setCode] = useState('');
  const [meta, setMeta] = useState<OtpMeta | null>(null);
  const [cooldown, setCooldown] = useState(30);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem('careertech.otp_meta');
      if (raw) {
        const parsed = JSON.parse(raw) as OtpMeta;
        if (parsed.email === email) {
          setMeta(parsed);
          setCooldown(parsed.cooldownSeconds ?? 30);
        }
      }
    } catch { /* ignore */ }
  }, [email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const cleaned = code.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    setLoading(true);
    try {
      const client = createConfiguredClient();
      const res = await client.verifyOtp({
        email,
        code: cleaned,
        purpose,
        challengeToken: meta?.challengeToken ?? undefined,
      } as any);
      try {
        window.localStorage.setItem('clarity.access_token', res.accessToken);
        if (res.displayName) window.localStorage.setItem('clarity.display_name', res.displayName);
        window.sessionStorage.removeItem('careertech.otp_meta');
      } catch { /* ignore */ }
      if (!res.onboardingCompleted) {
        router.push('/onboarding');
      } else {
        router.push('/');
      }
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (cooldown > 0 || resending) return;
    setError(null);
    setResending(true);
    try {
      const client = createConfiguredClient();
      const res = await client.requestOtp({
        email,
        purpose,
        fullName: meta?.fullName,
        consentAccepted: true,
      });
      setMeta((prev) => {
        const next: OtpMeta = {
          email: res.email,
          purpose: res.purpose,
          deliveryMode: res.deliveryMode,
          devOtpPreview: res.devOtpPreview ?? null,
          challengeToken: (res as { challengeToken?: string | null }).challengeToken ?? null,
          fullName: prev?.fullName,
        };
        try {
          window.sessionStorage.setItem('careertech.otp_meta', JSON.stringify(next));
        } catch { /* ignore */ }
        return next;
      });
      setCooldown(res.cooldownSeconds);
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setResending(false);
    }
  }

  if (!email) {
    return (
      <AuthShell title="Verify your email" subtitle="No email address was provided.">
        <Link href="/signin" className="text-sm font-semibold text-violet-700 hover:underline">
          ← Return to Sign In
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Verify your email"
      subtitle={`Enter the 6-digit code sent to ${email} to ${purpose === 'signup' ? 'activate your account' : 'sign in'}.`}
      footer={
        <Link href={purpose === 'signup' ? '/signup' : '/signin'} className="font-semibold text-violet-700 hover:underline">
          Use a different email address
        </Link>
      }
    >
      {meta?.deliveryMode === 'development_preview' && (
        <div className="mb-4 rounded-2xl border border-violet-200 bg-lavender-50 p-3.5 text-xs text-ink">
          <p className="font-bold text-violet-800">Verification code dispatched</p>
          <p className="mt-1 text-mute">
            In local development (no SMTP configured), check the backend server console log for your 6-digit code.
          </p>
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-4" noValidate>
        <div>
          <label htmlFor="otp-code" className="block text-sm font-semibold text-ink">
            6-digit verification code
          </label>
          <div className="relative mt-1.5">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="otp-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              className="w-full rounded-xl border border-violet-200 bg-white py-3 pl-10 pr-4 font-mono text-lg tracking-[0.35em] text-ink placeholder:tracking-normal placeholder:text-muted/50 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
            />
          </div>
          <p className="mt-1.5 text-xs text-muted">Code expires in 10 minutes. Maximum 5 attempts allowed.</p>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-violet-500/25 transition hover:opacity-95 disabled:opacity-60"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Verifying…' : 'Verify & Continue'}
        </button>

        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || resending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-violet-200 bg-white px-4 py-2.5 text-xs font-semibold text-ink transition hover:bg-lavender-50 disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          {cooldown > 0 ? `Resend code in ${cooldown}s` : resending ? 'Resending…' : 'Resend verification code'}
        </button>
      </form>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-lavender-100" />}>
      <VerifyEmailInner />
    </Suspense>
  );
}
