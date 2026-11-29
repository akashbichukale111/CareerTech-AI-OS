'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { visClient } from '@/modules/visibility/client';
import { PortfolioRenderer, type PortfolioData } from '@/modules/visibility/PortfolioRenderer';

export default function PublicPortfolioPage() {
  const params = useParams<{ username: string }>();
  const username = params?.username || '';
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!username) return;
    visClient
      .getPublicPortfolio(username)
      .then((res) => {
        setPortfolio(res);
        // Record a real view event
        visClient
          .trackPublicEvent(username, {
            eventType: 'view',
            referrer: typeof document !== 'undefined' ? document.referrer : '',
          })
          .catch(() => undefined);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [username]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl p-8">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-100" />
      </div>
    );
  }

  if (notFound || !portfolio) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <h1 className="font-display text-3xl font-extrabold text-slate-900">Portfolio Not Published</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          This portfolio either does not exist or is currently set to Draft / Private by its owner.
        </p>
        <Link href="/" className="mt-6 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white">
          Go to CareerTech AI OS
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-3 sm:p-6 md:p-10">
      <div className="mx-auto max-w-5xl">
        <PortfolioRenderer
          portfolio={portfolio}
          onTrackEvent={(eventType, targetLabel) => {
            visClient.trackPublicEvent(username, { eventType, targetLabel }).catch(() => undefined);
          }}
        />
      </div>
    </main>
  );
}
