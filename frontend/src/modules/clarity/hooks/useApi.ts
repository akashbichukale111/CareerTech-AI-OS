'use client';
import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';
import { toUserMessage } from '@/services/clarity/errors';
import type { ClarityClient } from '@/services/clarity/client';
import { useClarity } from '../ClarityProvider';

export interface ApiState<T> {
  data: T | null;
  error: string | null;
  /** HTTP status when the failure came from the API (404 is often an empty state, not an error). */
  status: number | null;
  loading: boolean;
  reload: () => void;
  setData: (updater: (prev: T | null) => T | null) => void;
}

/** Loads data through the shared client. Cancels in-flight requests on unmount and on reload. */
export function useApi<T>(fetcher: (client: ClarityClient, signal: AbortSignal) => Promise<T>, deps: DependencyList = []): ApiState<T> {
  const { client } = useClarity();
  const [data, setDataState] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    setStatus(null);
    fetchRef.current(client, ctrl.signal)
      .then((d) => { if (!ctrl.signal.aborted) { setDataState(d); setLoading(false); } })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setError(toUserMessage(e));
        setStatus(typeof (e as { status?: unknown }).status === 'number' ? (e as { status: number }).status : null);
        setLoading(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, tick, ...deps]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const setData = useCallback((u: (p: T | null) => T | null) => setDataState((p) => u(p)), []);
  return { data, error, status, loading, reload, setData };
}
