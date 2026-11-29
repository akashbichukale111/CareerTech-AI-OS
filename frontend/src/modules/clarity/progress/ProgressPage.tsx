'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ProgressChart } from '@/components/clarity/ProgressChart';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/components/clarity/States';
import { Badge } from '@/components/clarity/ui/Badge';
import { buttonClass } from '@/components/clarity/ui/Button';
import { SectionCard } from '@/components/clarity/ui/Card';
import { ASSESSMENT_META } from '@/types/clarity/ui';
import { useApi } from '../hooks/useApi';
import { useClarity } from '../ClarityProvider';
import { useProfile } from '../ProfileContext';
import { CLARITY_BASE } from '../routes';
import { formatDate, formatMonth } from '../format';

export function ProgressPage() {
  const { shortlist } = useClarity();
  const profile = useProfile();
  const completed = (profile.data?.assessments ?? []).filter((a) => a.status === 'completed' || a.status === 'submitted').sort((a, b) => (b.submittedAt ?? b.updatedAt).localeCompare(a.submittedAt ?? a.updatedAt));
  const key = completed.map((a) => a.id).join(',');
  const results = useApi((c, s) => Promise.all(completed.map((a) => c.getAssessment(a.id, { signal: s }))), [key]);
  const gaps = useApi((c, s) => c.getSkillGaps(undefined, { signal: s }), []);
  const roadmaps = useApi((c, s) => c.getRoadmaps({ signal: s }), []);
  const matches = useApi((c, s) => c.getCareerMatches({ signal: s }), []);
  const [focus, setFocus] = useState<string | undefined>();

  const withHistory = (gaps.data?.items ?? []).filter((i) => (i.history?.length ?? 0) >= 2);
  useEffect(() => { if (!focus && withHistory[0]) setFocus(withHistory[0].skillId); }, [withHistory, focus]);
  const focused = withHistory.find((i) => i.skillId === focus);
  const roadmap = roadmaps.data?.roadmaps[0];
  const saved = (matches.data?.matches ?? []).filter((m) => shortlist.has(m.careerId));

  if (profile.loading) return <LoadingSkeleton variant="page" label="Loading progress" />;
  if (profile.error || !profile.data) return <ErrorState message={profile.error ?? 'Your progress did not load.'} onRetry={profile.reload} />;

  return (
    <>
      <PageHeader title="Career progress" description="How your assessments, skills and roadmap have moved over time." />
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Assessment history" description="Completed assessments, newest first." headingId="pr-asm">
          {completed.length === 0 ? <EmptyState title="No completed assessments" description="Finish an assessment and its results will be kept here." action={<Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('primary', 'sm')}>Go to assessments</Link>} /> : (
            <ul className="divide-y divide-violet-900/10">
              {completed.map((a) => {
                const r = results.data?.find((x) => x.id === a.id)?.results;
                const top = [...(r?.dimensions ?? [])].sort((x, y) => y.value - x.value).slice(0, 2);
                return (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0"><p className="text-sm font-bold text-ink">{ASSESSMENT_META[a.type].label}</p><p className="text-xs text-mute">Submitted {formatDate(a.submittedAt ?? a.updatedAt)}</p>
                      {top.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{top.map((d) => <Badge key={d.key}>{d.label}: {d.value} of {d.max}</Badge>)}</div>}</div>
                    <Link href={`${CLARITY_BASE}/assessments/${a.id}`} className={buttonClass('secondary', 'sm')}>View results<span className="sr-only"> for {ASSESSMENT_META[a.type].label}</span></Link>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Skill development" description="Level over time for skills with at least two readings." headingId="pr-skill" action={withHistory.length > 1 ? (
          <div><label htmlFor="pr-skill-pick" className="sr-only">Skill to chart</label><select id="pr-skill-pick" value={focus ?? ''} onChange={(e) => setFocus(e.target.value)} className="h-10 rounded-full border border-violet-900/15 bg-white/90 px-4 text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">{withHistory.map((i) => <option key={i.skillId} value={i.skillId}>{i.name}</option>)}</select></div>) : undefined}>
          {gaps.loading ? <LoadingSkeleton variant="chart" label="Loading skill history" /> : !focused?.history ? <p className="text-sm text-mute">No skill history yet. Retake the technical skill assessment after some practice to see change.</p> :
            <ProgressChart data={focused.history.map((h) => ({ label: formatMonth(h.at), value: h.level }))} max={5} ariaLabel={`${focused.name} level over time`} />}
        </SectionCard>

        <SectionCard title="Roadmap completion" description={roadmap?.title} headingId="pr-road">
          {roadmaps.loading ? <LoadingSkeleton variant="chart" label="Loading roadmap" /> : !roadmap ? <p className="text-sm text-mute">No roadmap yet.</p> :
            <ProgressChart variant="bar" data={roadmap.milestones.map((m) => ({ label: m.horizon === 'short' ? 'Short' : m.horizon === 'medium' ? 'Medium' : 'Long', value: m.tasks.filter((t) => t.done).length }))} max={Math.max(...roadmap.milestones.map((m) => m.tasks.length), 1)} ariaLabel="Tasks completed per milestone" unit=" tasks" />}
        </SectionCard>

        <SectionCard title="Saved careers" description="Your shortlist, saved in this browser." headingId="pr-saved">
          {saved.length === 0 ? <p className="text-sm text-mute">No saved careers. Use Shortlist on a career match to keep it here.</p> : <ul className="space-y-2">{saved.map((m) => <li key={m.careerId}><Link href={`${CLARITY_BASE}/discovery/${m.careerId}`} className="flex items-center justify-between rounded-2xl border border-violet-900/10 bg-white/70 px-4 py-3 text-sm font-semibold text-ink hover:border-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">{m.title}<Badge tone="slate">{m.category}</Badge></Link></li>)}</ul>}
        </SectionCard>

        <SectionCard className="lg:col-span-2" title="Career development timeline" headingId="pr-time">
          {profile.data.activities.length === 0 ? <p className="text-sm text-mute">Your activity will appear here as you use the engine.</p> : (
            <ol className="relative space-y-5 before:absolute before:bottom-1 before:left-[7px] before:top-1 before:w-0.5 before:bg-violet-300/60">
              {profile.data.activities.map((a) => <li key={a.id} className="relative pl-8"><span className="absolute left-0 top-1 h-4 w-4 rounded-full border-2 border-violet-600 bg-white" aria-hidden /><p className="text-sm font-semibold text-ink">{a.title}</p><time dateTime={a.at} className="text-xs text-mute">{formatDate(a.at)}</time></li>)}
            </ol>
          )}
        </SectionCard>
      </div>
    </>
  );
}
