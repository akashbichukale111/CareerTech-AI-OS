'use client';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { AgentRun } from '@/types/clarity';
import { toUserMessage } from '@/services/clarity/errors';
import { AIChatPanel, type ChatTurn } from '@/components/clarity/AIChatPanel';
import { PageHeader } from '@/components/clarity/States';
import { SectionCard } from '@/components/clarity/ui/Card';
import { useApi } from '../hooks/useApi';
import { useClarity } from '../ClarityProvider';
import { useProfile } from '../ProfileContext';

export function CopilotPage() {
  const { client } = useClarity();
  const profile = useProfile();
  const matches = useApi((c, s) => c.getCareerMatches({ signal: s }), []);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const top = matches.data?.matches[0];
  const suggestions = useMemo(() => (top
    ? [`Why is ${top.title} ranked first for me?`, `What should I learn first for ${top.title}?`, 'What should I do this week?']
    : ['How do assessments feed my career matches?', 'Which assessment should I take first?']), [top]);

  async function send(message: string) {
    setSending(true); setSendError(null);
    try {
      const run: AgentRun = await client.createAgentRun({ agent: 'career_copilot', input: { message, context: { topCareerIds: (matches.data?.matches ?? []).slice(0, 3).map((m) => m.careerId) } } });
      setTurns((t) => [...t, { id: run.id, question: message, run }]);
    } catch (e) { const m = toUserMessage(e); setSendError(m); toast.error(m); } finally { setSending(false); }
  }

  const seen = [
    profile.data?.completion ? `Profile ${Math.round(profile.data.completion.percent)}% complete` : null,
    profile.data ? `${profile.data.assessments.filter((a) => a.status === 'completed').length} completed assessments` : null,
    matches.data ? `${matches.data.matches.length} career matches` : null,
  ].filter((x): x is string => !!x);

  return (
    <>
      <PageHeader title="AI Career Copilot" description="Ask about roles, skills and next steps. Every answer shows the steps taken, the evidence used and whether a person needs to review it." />
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <AIChatPanel turns={turns} onSend={send} suggestions={suggestions} sending={sending} sendError={sendError} />
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <SectionCard title="What the Copilot can see" description="Context sent with your questions." headingId="cp-ctx">
            {seen.length === 0 ? <p className="text-sm text-mute">Loading your context.</p> : <ul className="space-y-2 text-sm text-ink">{seen.map((s) => <li key={s} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" aria-hidden />{s}</li>)}</ul>}
            <p className="mt-4 border-t border-violet-900/10 pt-3 text-xs text-mute">The Copilot gives guidance, not guarantees. Check important decisions with a career advisor.</p>
          </SectionCard>
        </aside>
      </div>
    </>
  );
}
