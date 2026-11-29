'use client';
import { useEffect, useState } from 'react';
import type { AgentRun } from '@/types/clarity';
import { toUserMessage } from '@/services/clarity/errors';
import { useClarity } from '../ClarityProvider';

const TERMINAL: AgentRun['status'][] = ['completed', 'failed', 'awaiting_review'];
export const isTerminal = (s: AgentRun['status']) => TERMINAL.includes(s);

/** Polls GET /agents/runs/{id} until the run finishes. */
export function useAgentRun(initial: AgentRun, intervalMs = 1000) {
  const { client } = useClarity();
  const [run, setRun] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isTerminal(run.status)) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      client.getAgentRun(run.id, { signal: ctrl.signal })
        .then((r) => { if (!ctrl.signal.aborted) setRun(r); })
        .catch((e: unknown) => { if (!ctrl.signal.aborted) setError(toUserMessage(e)); });
    }, intervalMs);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [client, run, intervalMs]);

  return { run, error };
}
