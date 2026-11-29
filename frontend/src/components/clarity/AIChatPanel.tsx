'use client';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, SendHorizonal, Sparkles } from 'lucide-react';
import type { AgentRun } from '@/types/clarity';
import { useAgentRun } from '@/modules/clarity/hooks/useAgentRun';
import { AgentActivityPanel, ReviewBadge } from './AgentActivityPanel';
import { MarkdownView } from '../common/MarkdownView';
import { Button } from './ui/Button';
import { TextArea } from './ui/Field';

export interface ChatTurn { id: string; question: string; run: AgentRun }

export function AssistantTurn({ run: initial }: { run: AgentRun }) {
  const { run, error } = useAgentRun(initial);
  return (
    <div className="space-y-3">
      <AgentActivityPanel run={run} />
      {error && <p role="alert" className="text-sm font-semibold text-rose-700">{error}</p>}
      {run.status === 'failed' && run.error && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{run.error.message}</p>}
      {run.output && (
        <div className="rounded-2xl bg-white p-4 shadow-glass">
          <div className="mb-3 flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1.5 text-sm font-bold text-violet-800"><Sparkles className="h-4 w-4" aria-hidden />Copilot</span><ReviewBadge state={run.review.state} /></div>
          <MarkdownView content={run.output.text} />
          {run.review.note && <p className="mt-2 text-xs font-semibold text-amber-900">{run.review.note}</p>}
          {run.output.sources.length > 0 && (
            <div className="mt-3 border-t border-violet-900/10 pt-3">
              <p className="mb-2 text-xs font-bold text-mute">Evidence used</p>
              <ul className="space-y-2">
                {run.output.sources.map((s) => (
                  <li key={s.id} className="flex gap-2 text-sm"><FileText className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden />
                    <span><span className="font-semibold text-ink">{s.url ? <a className="underline decoration-violet-300 underline-offset-2 hover:decoration-violet-700" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}<span className="sr-only"> (opens in a new tab)</span></a> : s.title}</span>{s.snippet && <span className="block text-mute">{s.snippet}</span>}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface Props { turns: ChatTurn[]; onSend: (message: string) => Promise<void>; suggestions: string[]; sending: boolean; sendError?: string | null }

export function AIChatPanel({ turns, onSend, suggestions, sending, sendError }: Props) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | undefined>();
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [turns.length]);

  async function submit(text: string) {
    const msg = text.trim();
    if (!msg) { setError('Write a question first.'); return; }
    if (msg.length > 1000) { setError('Keep it under 1000 characters.'); return; }
    setError(undefined);
    setDraft('');
    await onSend(msg);
  }
  const onSubmit = (e: FormEvent) => { e.preventDefault(); void submit(draft); };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void submit(draft); } };

  return (
    <div className="flex flex-col gap-4">
      <div className="min-h-[18rem] space-y-6" role="log" aria-label="Conversation with the Career Copilot">
        {turns.length === 0 && (
          <div className="rounded-3xl border border-dashed border-violet-400/50 bg-white/60 p-6">
            <p className="font-display text-lg font-bold text-ink">Ask about your career path</p>
            <p className="mt-1 text-sm text-mute">The Copilot reads your profile, matches and skill gaps, shows each step it takes, and lists the evidence behind its answer.</p>
          </div>
        )}
        <AnimatePresence initial={false}>
          {turns.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              <div className="ml-auto max-w-[85%] rounded-3xl rounded-br-lg bg-violet-800 px-4 py-3 text-sm text-white sm:max-w-[70%]"><span className="sr-only">You asked: </span>{t.question}</div>
              <AssistantTurn run={t.run} />
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={endRef} />
      </div>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested questions">
          {suggestions.map((s) => <button key={s} type="button" disabled={sending} onClick={() => void submit(s)} className="rounded-full border border-violet-300/70 bg-white/80 px-3.5 py-2 text-left text-sm font-semibold text-violet-900 hover:bg-violet-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 disabled:opacity-50">{s}</button>)}
        </div>
      )}

      <form onSubmit={onSubmit} className="rounded-3xl border border-violet-900/10 bg-white/85 p-3 shadow-glass" noValidate>
        <TextArea label="Your question for the Career Copilot" hideLabel rows={2} value={draft} onChange={(e) => { setDraft(e.target.value); if (error) setError(undefined); }} onKeyDown={onKey} placeholder="Ask about roles, skills or what to do next" error={error ?? sendError ?? undefined} className="resize-none border-0 bg-transparent shadow-none focus-visible:ring-0" />
        <div className="mt-2 flex items-center justify-between gap-3"><p className="text-xs text-mute">Enter to send, Shift + Enter for a new line</p><Button type="submit" size="sm" loading={sending}><SendHorizonal className="h-4 w-4" aria-hidden />Send</Button></div>
      </form>
    </div>
  );
}
