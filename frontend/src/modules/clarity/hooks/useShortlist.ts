'use client';
import { useCallback, useEffect, useState } from 'react';

const KEY = 'clarity.shortlist.v1';

function read(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

/**
 * Saved/shortlisted careers.
 * The agreed API has no endpoint for this yet, so the list lives in this browser only.
 * Swap the body of `persist` for an API call once the backend adds one (see docs/INTEGRATION.md).
 */
export function useShortlistStore() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => { setIds(read()); }, []);

  const persist = useCallback((next: string[]) => {
    setIds(next);
    try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
  }, []);

  const toggle = useCallback((id: string): boolean => {
    const has = ids.includes(id);
    persist(has ? ids.filter((x) => x !== id) : [...ids, id]);
    return !has;
  }, [ids, persist]);

  return { ids, has: (id: string) => ids.includes(id), toggle };
}
export type ShortlistStore = ReturnType<typeof useShortlistStore>;
