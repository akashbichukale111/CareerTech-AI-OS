'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ID, ResponseMap, ResponseValue } from '@/types/clarity';
import { toUserMessage } from '@/services/clarity/errors';
import { useClarity } from '../ClarityProvider';

export type SaveStatus = { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved'; at: string } | { kind: 'error'; message: string };

/**
 * Debounced autosave of changed answers via POST /assessments/{id}/responses.
 * Only changed questions are sent. Pending changes are flushed when the screen unmounts.
 */
export function useAutosave(assessmentId: ID, enabled: boolean, delayMs = 800) {
  const { client } = useClarity();
  const dirty = useRef<ResponseMap>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = useRef<Promise<void>>(Promise.resolve());
  const [status, setStatus] = useState<SaveStatus>({ kind: 'idle' });
  const mounted = useRef(true);

  const flush = useCallback((): Promise<void> => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    const batch = dirty.current;
    const entries = Object.entries(batch);
    if (!entries.length) return inflight.current;
    dirty.current = {};
    if (mounted.current) setStatus({ kind: 'saving' });
    inflight.current = inflight.current.then(() =>
      client.saveResponses(assessmentId, { responses: entries.map(([questionId, value]) => ({ questionId, value })) })
        .then((r) => { if (mounted.current) setStatus({ kind: 'saved', at: r.savedAt }); })
        .catch((e: unknown) => {
          dirty.current = { ...batch, ...dirty.current }; // keep for retry
          if (mounted.current) setStatus({ kind: 'error', message: toUserMessage(e) });
        }),
    );
    return inflight.current;
  }, [client, assessmentId]);

  const queue = useCallback((questionId: ID, value: ResponseValue) => {
    if (!enabled) return;
    dirty.current[questionId] = value;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), delayMs);
  }, [enabled, flush, delayMs]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; if (Object.keys(dirty.current).length) void flush(); };
  }, [flush]);

  return { status, queue, flush };
}
