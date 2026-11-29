'use client';

import { useEffect, useState } from 'react';
import { Bot, Send } from 'lucide-react';
import { toast } from 'sonner';
import { enterpriseApi } from '@/modules/enterprise_workforce/client';

export default function EnterpriseCopilotPage() {
  const [orgId, setOrgId] = useState('');
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState<{ reply: string; mode: string; evidenceUsed: string[] } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setOrgId(window.localStorage.getItem('ew.active_id') || '');
  }, []);

  async function ask(q: string) {
    if (!orgId) {
      toast.error('Please select or register an enterprise organization first.');
      return;
    }
    setBusy(true);
    try {
      setReply(await enterpriseApi.copilot(orgId, q));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Copilot failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <Bot className="h-5 w-5 text-orange-600" aria-hidden />
          <h2 className="font-display text-lg font-extrabold text-ink">AI Enterprise Workforce Copilot</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            'Summarize workforce skill coverage and reskilling.',
            'Which internal mobility pathways can be explored?',
            'Suggest development activities for our engineering team.',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setMessage(preset);
                void ask(preset);
              }}
              className="rounded-full border border-orange-200 bg-orange-50/50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100"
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
            placeholder="Ask about skill coverage, IDPs, internal mobility, or reskilling..."
            className="flex-1 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" aria-hidden /> {busy ? 'Thinking...' : 'Ask'}
          </button>
        </form>
      </div>

      {reply && (
        <div className="rounded-3xl border border-orange-900/10 bg-white p-6 shadow-xs space-y-3">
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
