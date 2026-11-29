'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import type { ClarityClient } from '@/services/clarity/client';
import { createConfiguredClient, readConfig, type ApiMode } from '@/services/clarity';
import { useShortlistStore, type ShortlistStore } from './hooks/useShortlist';

interface Ctx { client: ClarityClient; mode: ApiMode; shortlist: ShortlistStore }
const ClarityContext = createContext<Ctx | null>(null);

export function useClarity(): Ctx {
  const ctx = useContext(ClarityContext);
  if (!ctx) throw new Error('useClarity must be used inside <ClarityProvider>');
  return ctx;
}

interface Props { children: ReactNode; client?: ClarityClient; mode?: ApiMode }

/** Supplies the API client, the integration mode and the shortlist. Tests pass their own client. */
export function ClarityProvider({ children, client, mode }: Props) {
  const resolved = useMemo(
    () =>
      client ??
      createConfiguredClient({
        getAccessToken: () => (typeof window !== 'undefined' ? window.localStorage.getItem('clarity.access_token') : null),
      }),
    [client],
  );
  const shortlist = useShortlistStore();
  const value = useMemo<Ctx>(() => ({ client: resolved, mode: mode ?? readConfig().mode, shortlist }), [resolved, mode, shortlist]);
  return (
    <ClarityContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ClarityContext.Provider>
  );
}
