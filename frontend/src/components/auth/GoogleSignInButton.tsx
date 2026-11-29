'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { createConfiguredClient, readConfig, toUserMessage } from '@/services/clarity';

export function GoogleSignInButton() {
  const router = useRouter();
  const [googleOAuth, setGoogleOAuth] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const client = createConfiguredClient();
    client
      .getAuthProviders()
      .then((p) => setGoogleOAuth(p.googleOAuth))
      .catch(() => setGoogleOAuth(false));
  }, []);

  function handleClick() {
    if (googleOAuth) {
      const cfg = readConfig();
      window.location.href = `${cfg.baseUrl}/api/v1/auth/google/login`;
      return;
    }
    setError(null);
    setModalOpen(true);
  }

  async function handleDevGoogleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your Google account full name.');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Please enter a valid Google email address.');
      return;
    }
    setLoading(true);
    try {
      const client = createConfiguredClient();
      const res = await client.googleDevLogin({
        email: email.trim().toLowerCase(),
        fullName: name.trim(),
      });
      try {
        window.localStorage.setItem('clarity.access_token', res.accessToken);
      } catch { /* ignore */ }
      setModalOpen(false);
      router.push(res.onboardingCompleted ? '/clarity' : '/onboarding');
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex w-full items-center justify-center gap-3 rounded-full border border-violet-200 bg-white px-5 py-2.5 text-sm font-semibold text-ink shadow-sm transition hover:bg-lavender-50"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        Continue with Google
      </button>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-dev-title"
          className="fixed inset-0 z-50 grid place-items-center bg-violet-950/40 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-violet-200 bg-white p-6 shadow-2xl">
            <h2 id="google-dev-title" className="font-display text-lg font-bold text-ink">
              Choose Google Account
            </h2>
            <p className="mt-1 text-xs text-mute">
              Local dev mode (no <code className="rounded bg-lavender-100 px-1">GOOGLE_CLIENT_ID</code> set). Enter your Google account details to sign in.
            </p>

            <form onSubmit={handleDevGoogleSubmit} className="mt-4 space-y-3">
              <div>
                <label htmlFor="g-name" className="block text-xs font-semibold text-ink">Full name</label>
                <input
                  id="g-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Akash Patil"
                  className="mt-1 w-full rounded-xl border border-violet-200 px-3 py-2 text-sm text-ink focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="g-email" className="block text-xs font-semibold text-ink">Google email</label>
                <input
                  id="g-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="akash.patil@gmail.com"
                  className="mt-1 w-full rounded-xl border border-violet-200 px-3 py-2 text-sm text-ink focus:border-violet-500 focus:outline-none"
                />
              </div>
              {error && (
                <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-violet-200 px-4 py-2 text-xs font-semibold text-ink hover:bg-lavender-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-full bg-gradient-to-r from-violet-600 to-orange-500 px-5 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-60"
                >
                  {loading ? 'Signing in…' : 'Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
