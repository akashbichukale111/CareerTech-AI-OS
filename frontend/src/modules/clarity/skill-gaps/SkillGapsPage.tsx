'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/components/clarity/States';
import { LearningResourceCard } from '@/components/clarity/LearningResourceCard';
import { ProgressChart } from '@/components/clarity/ProgressChart';
import { SkillGapMatrix } from '@/components/clarity/SkillGapMatrix';
import { SkillRadarChart } from '@/components/clarity/SkillRadarChart';
import { buttonClass } from '@/components/clarity/ui/Button';
import { SectionCard } from '@/components/clarity/ui/Card';
import { useApi } from '../hooks/useApi';
import { useProfile } from '../ProfileContext';
import { CLARITY_BASE } from '../routes';
import { formatMonth } from '../format';

export function SkillGapsPage() {
  const params = useSearchParams();
  const [careerId, setCareerId] = useState<string | undefined>(params.get('careerId') ?? undefined);
  const matches = useApi((c, s) => c.getCareerMatches({ signal: s }), []);
  const report = useApi((c, s) => c.getSkillGaps({ careerId }, { signal: s }), [careerId]);
  const learning = useApi((c, s) => c.getLearningRecommendations({ signal: s }), []);
  const { data: profile } = useProfile();
  const [focus, setFocus] = useState<string | undefined>();

  const items = report.data?.items ?? [];
  useEffect(() => { if (!focus && items.length) setFocus(items.find((i) => i.history?.length)?.skillId ?? items[0]?.skillId); }, [items, focus]);
  const focused = items.find((i) => i.skillId === focus);
  const skillNames = useMemo(() => Object.fromEntries((profile?.skills ?? []).map((s) => [s.id, s.name])), [profile]);
  const topGapIds = new Set(items.filter((i) => i.requiredLevel > i.currentLevel).sort((a, b) => (b.requiredLevel - b.currentLevel) - (a.requiredLevel - a.currentLevel)).flatMap((i) => i.resourceIds ?? []));
  const resources = (learning.data?.recommendations ?? []).filter((r) => topGapIds.has(r.id)).slice(0, 3);

  return (
    <>
      <PageHeader title="Skill gap intelligence" description="Your current level against what the role asks for, with the order to close the gaps in." actions={matches.data?.matches.length ? (
        <div><label htmlFor="gap-career" className="mb-1 block text-xs font-semibold text-mute">Compare with</label>
          <select id="gap-career" value={report.data?.careerId ?? careerId ?? ''} onChange={(e) => { setCareerId(e.target.value); setFocus(undefined); }} className="h-11 rounded-full border border-violet-900/15 bg-white/90 px-4 text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">
            {matches.data.matches.map((m) => <option key={m.careerId} value={m.careerId}>{m.title}</option>)}
          </select></div>) : undefined} />
      {report.loading && <LoadingSkeleton variant="page" label="Loading skill gaps" />}
      {report.error && report.status === 404 && <EmptyState title="No skill gaps to show yet" description={report.error} action={<Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('primary')}>Go to assessments</Link>} />}
      {report.error && report.status !== 404 && <ErrorState message={report.error} onRetry={report.reload} />}
      {report.data && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-5">
            <SectionCard className="lg:col-span-2" title={`Your level vs ${report.data.careerTitle}`} headingId="sg-radar">
              {items.length >= 3 ? <SkillRadarChart data={items.map((i) => ({ label: i.name, current: i.currentLevel, required: i.requiredLevel }))} ariaLabel={`Current and required skill levels for ${report.data.careerTitle}`} /> : <p className="text-sm text-mute">At least three skills are needed to draw the chart.</p>}
            </SectionCard>
            <SectionCard className="lg:col-span-3" title="Skill gap matrix" description="Solid bars are your level. Dashed bars are what is still needed." headingId="sg-matrix"><SkillGapMatrix items={items} /></SectionCard>
          </div>
          <SectionCard title="Skill progression" description="How your level in one skill has changed over time." headingId="sg-prog" action={
            <div><label htmlFor="sg-skill" className="sr-only">Skill to chart</label>
              <select id="sg-skill" value={focus ?? ''} onChange={(e) => setFocus(e.target.value)} className="h-10 rounded-full border border-violet-900/15 bg-white/90 px-4 text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">{items.map((i) => <option key={i.skillId} value={i.skillId}>{i.name}</option>)}</select></div>}>
            {focused?.history && focused.history.length >= 2
              ? <ProgressChart data={focused.history.map((h) => ({ label: formatMonth(h.at), value: h.level }))} max={5} ariaLabel={`${focused.name} level over time`} />
              : <p className="text-sm text-mute">There is not enough history for {focused?.name ?? 'this skill'} yet. Retake the technical skill assessment later to see change over time.</p>}
          </SectionCard>
          <SectionCard title="Where to learn next" description="Resources linked to your biggest gaps." headingId="sg-learn" action={<Link href={`${CLARITY_BASE}/learning`} className={buttonClass('ghost', 'sm')}>All recommendations</Link>}>
            {learning.loading ? <LoadingSkeleton variant="cards" label="Loading resources" /> : resources.length === 0 ? <p className="text-sm text-mute">No resources are linked to these gaps yet.</p> : <div className="grid gap-5 md:grid-cols-3">{resources.map((r) => <LearningResourceCard key={r.id} item={r} skillNames={skillNames} />)}</div>}
          </SectionCard>
        </div>
      )}
    </>
  );
}
