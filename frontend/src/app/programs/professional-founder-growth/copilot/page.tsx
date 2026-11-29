'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Bot, Loader2, Send } from 'lucide-react';
import { growthClient } from '@/modules/founder_growth/client';
import { MarkdownView } from '@/components/common/MarkdownView';
import { toUserMessage } from '@/services/clarity';

export default function GrowthCopilotPage() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<any>(null);

  const ask = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setBusy(true);
    try {
      const res = await growthClient.askCopilot(message.trim());
      setReply(res);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Bot className="h-6 w-6 text-orange-600" />
          <h2 className="font-display text-lg font-extrabold text-ink">AI Professional &amp; Founder Copilot</h2>
        </div>
        <form onSubmit={ask} className="flex flex-wrap gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask about career transition, executive leadership, MVP scope, or pitch readiness..."
            className="flex-1 rounded-2xl border border-violet-200 px-4 py-2.5 text-sm"
          />
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-700 to-orange-500 px-5 py-2.5 text-xs font-bold text-white">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Ask Copilot
          </button>
        </form>

        {reply && (
          <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-5 space-y-3">
            <span className="text-xs font-bold text-violet-800">Mode: {reply.mode}</span>
            <MarkdownView content={reply.reply} />
            <p className="text-[11px] text-mute">Evidence used: {(reply.evidenceUsed || []).join(' · ')}</p>
          </div>
        )}
      </section>
    </div>
  );
}
