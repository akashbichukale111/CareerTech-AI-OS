'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowRight, Mail, User } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { createConfiguredClient, toUserMessage } from '@/services/clarity';

export default function SignUpPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const nameTrim = fullName.trim();
    const emailTrim = email.trim().toLowerCase();

    if (nameTrim.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!emailTrim || !emailTrim.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!consent) {
      setError('Please accept the data processing and privacy consent to continue.');
      return;
    }

    setLoading(true);
    try {
      const client = createConfiguredClient();
      const res = await client.requestOtp({
        email: emailTrim,
        purpose: 'signup',
        fullName: nameTrim,
        consentAccepted: consent,
      });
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
            fullName: nameTrim,
          }),
        );
      } catch { /* ignore storage errors */ }
      router.push(`/verify-email?email=${encodeURIComponent(res.email)}&purpose=signup`);
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your Career OS"
      subtitle="Verify your email once to unlock assessments, career matching, and your AI Copilot."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/signin" className="font-semibold text-violet-700 hover:underline">
            Sign in here
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="signup-name" className="block text-sm font-semibold text-ink">
            Full name
          </label>
          <div className="relative mt-1.5">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Akash Patil"
              className="w-full rounded-xl border border-violet-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-email" className="block text-sm font-semibold text-ink">
            Email address
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="signup-email"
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

        <label className="flex items-start gap-2.5 rounded-xl border border-violet-100 bg-lavender-50/70 p-3 text-xs text-muted">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-violet-300 text-violet-600 focus:ring-violet-500"
          />
          <span>
            I consent to CareerTech AI OS storing my career profile, assessment responses, and roadmap data securely. I can export or delete my data anytime.
          </span>
        </label>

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
          {loading ? 'Sending verification code…' : 'Continue with Email OTP'}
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
