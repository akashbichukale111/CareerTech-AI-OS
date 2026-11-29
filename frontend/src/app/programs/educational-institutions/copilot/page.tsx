'use client';

import { useEffect, useState } from 'react';
import { Bot, Send } from 'lucide-react';
import { toast } from 'sonner';
import { institutionsApi } from '@/modules/institutions/client';

export default function InstitutionCopilotPage() {
  const [instId, setInstId] = useState('');
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState<{ reply: string; mode: string; evidenceUsed: string[] } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const id = window.localStorage.getItem('inst.active_id') || '';
    setInstId(id);
  }, []);

  async function ask(q: string) {
    if (!instId) {
      toast.error('Please select or register an institution first.');
      return;
    }
    setBusy(true);
    try {
      const res = await institutionsApi.copilot(instId, q);
      setReply(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Copilot query failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <Bot className="h-5 w-5 text-blue-700" aria-hidden />
          <h2 className="font-display text-lg font-extrabold text-ink">Institutional Intelligence Copilot</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            'Generate an institution progress summary.',
            'How many students completed assessments?',
            'Which departments need employability support?',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setMessage(preset);
                void ask(preset);
              }}
              className="rounded-full border border-blue-200 bg-blue-50/50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100"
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
            placeholder="Ask about student readiness, assessments, departments, or campus programs..."
            className="flex-1 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-blue-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" aria-hidden /> {busy ? 'Thinking...' : 'Ask'}
          </button>
        </form>
      </div>

      {reply && (
        <div className="rounded-3xl border border-blue-900/10 bg-white p-6 shadow-xs space-y-3">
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
