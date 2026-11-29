'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowRight, Mail } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { createConfiguredClient, toUserMessage } from '@/services/clarity';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Please enter a valid registered email address.');
      return;
    }
    setLoading(true);
    try {
      const client = createConfiguredClient();
      const res = await client.requestOtp({ email: trimmed, purpose: 'signin' });
      try {
        window.sessionStorage.setItem(
          'careertech.otp_meta',
          JSON.stringify({
            email: res.email,
            purpose: res.purpose,
            deliveryMode: res.deliveryMode,
            devOtpPreview: res.devOtpPreview ?? null,
            challengeToken: (res as { challengeToken?: string | null }).challengeToken ?? null,
            expiresInSeconds: res.expiresInSeconds,
            cooldownSeconds: res.cooldownSeconds,
          }),
        );
      } catch { /* ignore storage errors */ }
      router.push(`/verify-email?email=${encodeURIComponent(res.email)}&purpose=signin`);
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in securely using a 6-digit verification code sent to your registered email."
      footer={
        <>
          New to CareerTech AI OS?{' '}
          <Link href="/signup" className="font-semibold text-violet-700 hover:underline">
            Create a free account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="signin-email" className="block text-sm font-semibold text-ink">
            Registered email address
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="signin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="akash@example.com"
              className="w-full rounded-xl border border-violet-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
            />
          </div>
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
          {loading ? 'Sending verification code…' : 'Send Email OTP'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="relative my-3 flex items-center">
          <div className="flex-grow border-t border-violet-100" />
          <span className="mx-3 text-xs font-medium text-muted">or</span>
          <div className="flex-grow border-t border-violet-100" />
        </div>

        <GoogleSignInButton />
      </form>
    </AuthShell>
  );
}
