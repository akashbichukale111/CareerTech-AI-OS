'use client';

import { useState, type FormEvent } from 'react';
import { Check, Send, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { PositioningShell } from '@/modules/positioning/PositioningShell';
import { posClient } from '@/modules/positioning/client';
import { Card } from '@/components/clarity/ui/Card';
import { MarkdownView } from '@/components/common/MarkdownView';
import { toUserMessage } from '@/services/clarity';

function CopilotInner() {
  const [message, setMessage] = useState('');
  const [run, setRun] = useState<any>(null);
  const [running, setRunning] = useState(false);

  async function handleRun(e: FormEvent) {
    e.preventDefault();
    if (message.trim().length < 2) return;
    setRunning(true);
    try {
      const res = await posClient.runAgent({ agent: 'positioning_copilot', message: message.trim() });
      setRun(res);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setRunning(false);
    }
  }

  async function handleReview(decision: 'approved' | 'rejected') {
    if (!run) return;
    const updated = await posClient.reviewAgent(run.id, decision);
    setRun(updated);
    toast.success(`Agent output ${decision}.`);
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 text-orange-700">
          <Sparkles className="h-5 w-5" aria-hidden />
          <h2 className="font-display text-lg font-bold text-ink">5-Agent Positioning AI Copilot</h2>
        </div>
        <p className="text-xs text-mute">
          Orchestrates Resume Intelligence, ATS Evaluation, Job Matching, LinkedIn Optimization, and Interview Coach agents.
        </p>
        <form onSubmit={handleRun} className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="e.g. Evaluate my resume, ATS readiness, and interview prep for AI Engineer"
            className="flex-1 rounded-full border border-orange-200 px-4 py-2.5 text-sm"
          />
          <button type="submit" disabled={running} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-semibold text-white">
            <Send className="h-4 w-4" /> {running ? 'Running…' : 'Run Agents'}
          </button>
        </form>
      </Card>

      {run && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6 space-y-3">
            <h3 className="font-display text-base font-bold text-ink">Agent Execution Trace ({run.executionMode})</h3>
            <ul className="space-y-2">
              {run.steps.map((s: any) => (
                <li key={s.id} className="rounded-xl border border-orange-100 bg-orange-50/50 p-3 text-xs">
                  <p className="font-bold text-ink">✓ {s.label}</p>
                  <p className="text-mute">{s.detail}</p>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-ink">Copilot Guidance</h3>
              <span className="rounded-full bg-orange-100 px-3 py-0.5 text-xs font-bold uppercase text-orange-800">{run.review?.state}</span>
            </div>
            <MarkdownView content={run.output?.text || ''} />
            {run.review?.state === 'pending' && (
              <div className="flex gap-2">
                <button type="button" onClick={() => void handleReview('approved')} className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white">
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button type="button" onClick={() => void handleReview('rejected')} className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white">
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export default function PositioningCopilotPage() {
  return <PositioningShell><CopilotInner /></PositioningShell>;
}
