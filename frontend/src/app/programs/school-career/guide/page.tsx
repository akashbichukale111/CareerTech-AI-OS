'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Bot, FlaskConical, Loader2, Send, ShieldCheck } from 'lucide-react';
import { schoolClient } from '@/modules/school_career/client';
import { MarkdownView } from '@/components/common/MarkdownView';
import { toUserMessage } from '@/services/clarity';

export default function SchoolGuideAndLabPage() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<any>(null);
  const [sims, setSims] = useState<any[]>([]);
  const [simFeedback, setSimFeedback] = useState<Record<string, string>>({});

  useEffect(() => {
    schoolClient.getCatalog().then((c) => setSims(c.simulations || [])).catch(() => undefined);
  }, []);

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setBusy(true);
    try {
      const res = await schoolClient.askGuide(message.trim());
      setReply(res);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="h-6 w-6 text-violet-700" />
            <h2 className="font-display text-lg font-extrabold text-ink">AI School Career Guide (Age-Aware)</h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Child-Safe AI
          </span>
        </div>

        <form onSubmit={handleAsk} className="flex flex-wrap gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask about subjects, streams, creative projects, or degree paths..."
            className="flex-1 rounded-2xl border border-violet-200 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-2xl bg-violet-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Ask Guide
          </button>
        </form>

        {reply && (
          <div className="rounded-2xl bg-violet-50/60 p-5 space-y-3 border border-violet-200">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-violet-800">
              <span>Mode: {reply.mode}</span>
              {reply.requiresAdultReview && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">Adult / Parent Review Recommended</span>}
            </div>
            <MarkdownView content={reply.reply} />
            <p className="text-[11px] text-mute">Evidence used: {(reply.evidenceUsed || []).join(' · ')}</p>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5 text-violet-700" />
          <h3 className="font-display text-lg font-extrabold text-ink">Career Simulation Lab</h3>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {sims.map((sim) => (
            <article key={sim.id} className="rounded-3xl border border-violet-900/10 bg-white p-5 shadow-xs space-y-3">
              <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700">{sim.stage} · {sim.field}</span>
              <h4 className="font-bold text-ink">{sim.title}</h4>
              <p className="text-xs text-mute">{sim.scenario}</p>
              <div className="space-y-2">
                {sim.choices.map((ch: any) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSimFeedback((prev) => ({ ...prev, [sim.id]: ch.feedback }))}
                    className="w-full rounded-xl border border-violet-200 bg-violet-50/40 p-2.5 text-left text-xs font-semibold text-ink hover:bg-violet-50"
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
              {simFeedback[sim.id] && (
                <p className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">{simFeedback[sim.id]}</p>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
