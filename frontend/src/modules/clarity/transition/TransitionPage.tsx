'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import type { AgentRun } from '@/types/clarity';
import { toUserMessage } from '@/services/clarity/errors';
import { AssistantTurn } from '@/components/clarity/AIChatPanel';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/components/clarity/States';
import { Badge } from '@/components/clarity/ui/Badge';
import { Button, buttonClass } from '@/components/clarity/ui/Button';
import { SectionCard } from '@/components/clarity/ui/Card';
import { useApi } from '../hooks/useApi';
import { useClarity } from '../ClarityProvider';
import { useProfile } from '../ProfileContext';
import { CLARITY_BASE } from '../routes';

export function TransitionPage() {
  const { client } = useClarity();
  const profile = useProfile();
  const matches = useApi((c, s) => c.getCareerMatches({ signal: s }), []);
  const [targetId, setTargetId] = useState('');
  const options = matches.data?.matches ?? [];
  const activeId = targetId || options[0]?.careerId || '';
  const career = useApi(async (c, s) => (activeId ? c.getCareer(activeId, { signal: s }) : null), [activeId]);
  const [run, setRun] = useState<AgentRun | null>(null);
  const [starting, setStarting] = useState(false);

  const role = profile.data?.currentRole;
  const { transferable, gaps } = useMemo(() => {
    if (!role || !career.data) return { transferable: [], gaps: [] };
    const have = new Map(role.skills.map((s) => [s.id, s.level]));
    const rows = career.data.competencies.map((k) => ({ ...k, mine: have.get(k.id) ?? 0 }));
    return { transferable: rows.filter((r) => r.mine >= r.requiredLevel), gaps: rows.filter((r) => r.mine < r.requiredLevel) };
  }, [role, career.data]);

  async function plan() {
    if (!career.data || !role) return;
    setStarting(true); setRun(null);
    try {
      setRun(await client.createAgentRun({ agent: 'transition_planner', input: { message: `Plan my move from ${role.title} to ${career.data.title}`, context: { targetCareerId: career.data.id, currentRole: role.title } } }));
    } catch (e) { toast.error(toUserMessage(e)); } finally { setStarting(false); }
  }

  if (profile.loading || matches.loading) return <LoadingSkeleton variant="page" label="Loading transition workspace" />;
  if (profile.error) return <ErrorState message={profile.error} onRetry={profile.reload} />;
  if (matches.error) return <ErrorState message={matches.error} onRetry={matches.reload} />;

  return (
    <>
      <PageHeader title="Career transition" description="See what carries over from your current role to a target career, what is missing, and draft a plan to bridge it." />
      {!role && <EmptyState title="Add your current role first" description="The transition workspace compares your current role with a target career. Your profile has no current role yet." />}
      {role && options.length === 0 && <EmptyState title="Choose a target after your assessments" description="Targets come from your career matches. Complete an assessment to unlock them." action={<Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('primary')}>Go to assessments</Link>} />}
      {role && options.length > 0 && (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
            <SectionCard title="Where you are" headingId="tr-cur">
              <p className="font-display text-xl font-bold text-ink">{role.title}</p>
              <p className="text-sm text-mute">{[role.industry, role.yearsExperience !== undefined ? `${role.yearsExperience} years of experience` : undefined].filter(Boolean).join(', ')}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">{role.skills.map((s) => <Badge key={s.id}>{s.name}, level {s.level}</Badge>)}</div>
            </SectionCard>
            <div className="hidden items-center justify-center md:flex" aria-hidden><ArrowRight className="h-6 w-6 text-violet-500" /></div>
            <SectionCard title="Where you are heading" headingId="tr-tgt">
              <label htmlFor="tr-target" className="mb-1.5 block text-sm font-semibold text-ink">Target career</label>
              <select id="tr-target" value={activeId} onChange={(e) => { setTargetId(e.target.value); setRun(null); }} className="h-11 w-full rounded-full border border-violet-900/15 bg-white px-4 text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">{options.map((o) => <option key={o.careerId} value={o.careerId}>{o.title}</option>)}</select>
              {career.data && <p className="mt-3 text-sm text-mute">{career.data.description}</p>}
            </SectionCard>
          </div>

          {career.loading && <LoadingSkeleton variant="cards" label="Loading target career" />}
          {career.error && <ErrorState message={career.error} onRetry={career.reload} />}
          {career.data && (
            <>
              <div className="grid gap-6 md:grid-cols-2">
                <SectionCard title="Transferable skills" description="Skills from your current role that already meet the target." headingId="tr-skills">
                  {transferable.length === 0 ? <p className="text-sm text-mute">None of the target competencies are fully met yet.</p> : <ul className="space-y-2.5">{transferable.map((t) => <li key={t.id} className="flex items-center justify-between gap-3 text-sm"><span className="font-semibold text-ink">{t.name}</span><Badge tone="green">Level {t.mine} of {t.requiredLevel} needed</Badge></li>)}</ul>}
                </SectionCard>
                <SectionCard title="Transition gaps" description="What still stands between you and this role." headingId="tr-gaps">
                  {gaps.length === 0 ? <p className="text-sm text-mute">No gaps. You meet every listed competency.</p> : <ul className="space-y-2.5">{gaps.map((g) => <li key={g.id} className="flex items-center justify-between gap-3 text-sm"><span className="font-semibold text-ink">{g.name}</span><Badge tone="amber">Level {g.mine}, needs {g.requiredLevel}</Badge></li>)}</ul>}
                </SectionCard>
              </div>
              <SectionCard title="Suggested transition plan" description="A draft written by the planning agent. It may need human review before you rely on it." headingId="tr-plan" action={<Button loading={starting} onClick={() => void plan()}>{run ? 'Draft again' : 'Draft a plan'}</Button>}>
                {run ? <AssistantTurn key={run.id} run={run} /> : <p className="text-sm text-mute">Select Draft a plan to have the agent compare your skills with {career.data.title}.</p>}
              </SectionCard>
            </>
          )}
        </div>
      )}
    </>
  );
}
