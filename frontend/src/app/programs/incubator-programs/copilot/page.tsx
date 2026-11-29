'use client';

import { useEffect, useState } from 'react';
import { Bot, Send } from 'lucide-react';
import { toast } from 'sonner';
import { incubatorsApi } from '@/modules/incubators/client';

export default function IncubatorCopilotPage() {
  const [incId, setIncId] = useState('');
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState<{ reply: string; mode: string; evidenceUsed: string[] } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setIncId(window.localStorage.getItem('inc.active_id') || '');
  }, []);

  async function ask(q: string) {
    if (!incId) {
      toast.error('Please select or register an incubator first.');
      return;
    }
    setBusy(true);
    try {
      setReply(await incubatorsApi.copilot(incId, q));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Copilot failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <Bot className="h-5 w-5 text-teal-700" aria-hidden />
          <h2 className="font-display text-lg font-extrabold text-ink">AI Incubator Intelligence Copilot</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            'Summarize active cohort progress.',
            'Which startups need mentorship support?',
            'What should our next 30-day MVP milestones be?',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setMessage(preset);
                void ask(preset);
              }}
              className="rounded-full border border-teal-200 bg-teal-50/50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
            >
              {preset}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (message.trim()) void ask(message);
          }}
          className="flex gap-2"
        >
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask about cohort progress, startups, mentorship, or funding readiness..."
            className="flex-1 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" aria-hidden /> {busy ? 'Thinking...' : 'Ask'}
          </button>
        </form>
      </div>

      {reply && (
        <div className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-xs text-mute">
            <span>Mode: {reply.mode}</span>
            <span>{reply.evidenceUsed.join(' · ')}</span>
          </div>
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{reply.reply}</div>
        </div>
      )}
    </div>
  );
}
