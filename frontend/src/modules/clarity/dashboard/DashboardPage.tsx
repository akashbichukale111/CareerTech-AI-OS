'use client';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { ActivityItem } from '@/types/clarity';
import { ProfileCompletionCard } from '@/components/clarity/ProfileCompletionCard';
import { SkillRadarChart } from '@/components/clarity/SkillRadarChart';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/clarity/States';
import { Badge } from '@/components/clarity/ui/Badge';
import { buttonClass } from '@/components/clarity/ui/Button';
import { Card, SectionCard } from '@/components/clarity/ui/Card';
import { ProgressBar } from '@/components/clarity/ui/ProgressBar';
import { useApi } from '../hooks/useApi';
import { useProfile } from '../ProfileContext';
import { CLARITY_BASE } from '../routes';
import { formatDate, greeting } from '../format';

const ROLE_LIMIT = 3;

function Activity({ items }: { items: ActivityItem[] }) {
  if (!items.length) return <p className="text-sm text-mute">Nothing yet. Start an assessment and it will show up here.</p>;
  return (
    <ul className="space-y-3">
      {items.slice(0, 5).map((a) => (
        <li key={a.id} className="flex items-start gap-3 text-sm"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-violet-500" aria-hidden /><span className="min-w-0 flex-1 text-ink">{a.title}</span><time dateTime={a.at} className="shrink-0 text-xs text-mute">{formatDate(a.at)}</time></li>
      ))}
    </ul>
  );
}

export function DashboardPage() {
  const profile = useProfile();
  const matches = useApi((c, s) => c.getCareerMatches({ signal: s }), []);
  const roadmaps = useApi((c, s) => c.getRoadmaps({ signal: s }), []);
  const p = profile.data;

  if (profile.loading) return <LoadingSkeleton variant="page" label="Loading your dashboard" />;
  if (profile.error || !p) return <ErrorState message={profile.error ?? 'Your profile did not load.'} onRetry={profile.reload} />;

  const totalAsm = 4;
  const doneAsm = new Set(p.assessments.filter((a) => a.status === 'completed' || a.status === 'submitted').map((a) => a.type)).size;
  const active = roadmaps.data?.roadmaps[0];
  const tasks = active?.milestones.flatMap((m) => m.tasks) ?? [];
  const tasksDone = tasks.filter((t) => t.done).length;
  const topSkills = [...p.skills].sort((a, b) => b.level - a.level).slice(0, 6);

  return (
    <div className="space-y-6">
      <section aria-labelledby="dash-hero" className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-950 via-violet-900 to-violet-700 text-white shadow-lift">
        <Image src="/clarity/engine-01-career-clarity.jpg" alt="" width={1400} height={658} priority className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-3/5 object-cover opacity-45 [mask-image:linear-gradient(to_right,transparent,black_55%)] md:block" />
        <div className="relative max-w-xl p-6 sm:p-9">
          <h1 id="dash-hero" className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">{greeting()}, {p.displayName}</h1>
          <p className="mt-2 text-violet-100">
            {doneAsm === 0 ? 'Start with an assessment and we will build your first career matches.' : `You have completed ${doneAsm} of ${totalAsm} assessments. Keep going to sharpen your matches.`}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('secondary', 'md', 'border-transparent')}>{doneAsm === 0 ? 'Start an assessment' : 'Continue assessments'}</Link>
            <Link href={`${CLARITY_BASE}/matches`} className={buttonClass('ghost', 'md', 'text-white hover:bg-white/15')}>See career matches</Link>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <ProfileCompletionCard completion={p.completion} />
        <SectionCard title="Assessment progress" description="Interest, aptitude, work style and technical skills." headingId="dash-asm">
          <p className="mb-2 font-display text-3xl font-extrabold text-ink">{doneAsm}<span className="text-lg font-bold text-mute"> of {totalAsm} done</span></p>
          <ProgressBar value={doneAsm} max={totalAsm} label="Assessments completed" />
          <Link href={`${CLARITY_BASE}/assessments`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-violet-800 hover:underline">Open assessments<ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </SectionCard>
        <SectionCard title="Roadmap progress" description={active ? active.title : undefined} headingId="dash-road">
          {!active ? <p className="text-sm text-mute">No roadmap yet. Create one from a career match.</p> : (
            <>
              <p className="mb-2 font-display text-3xl font-extrabold text-ink">{tasksDone}<span className="text-lg font-bold text-mute"> of {tasks.length} tasks</span></p>
              <ProgressBar value={tasksDone} max={tasks.length || 1} label="Roadmap tasks completed" />
              <Link href={`${CLARITY_BASE}/roadmap`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-violet-800 hover:underline">Open roadmap<ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <SectionCard className="lg:col-span-3" title="Recommended career paths" description="Ranked from your completed assessments." headingId="dash-paths" action={<Link href={`${CLARITY_BASE}/matches`} className={buttonClass('ghost', 'sm')}>View all</Link>}>
          {matches.loading ? <LoadingSkeleton variant="list" label="Loading recommendations" /> : matches.error ? <ErrorState title="Recommendations did not load" message={matches.error} onRetry={matches.reload} /> :
            !matches.data?.matches.length ? <EmptyState title="No matches yet" description="Complete an assessment and your recommended careers will appear here." action={<Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('primary', 'sm')}>Start an assessment</Link>} /> : (
              <ol className="space-y-3">
                {matches.data.matches.slice(0, ROLE_LIMIT).map((m) => (
                  <li key={m.careerId}>
                    <Link href={`${CLARITY_BASE}/discovery/${m.careerId}`} className="flex items-center gap-4 rounded-2xl border border-violet-900/10 bg-white/70 p-4 hover:border-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-900 font-display font-extrabold text-white" aria-label={`Rank ${m.rank}`}>{m.rank}</span>
                      <span className="min-w-0 flex-1"><span className="block font-display text-base font-bold text-ink">{m.title}</span><span className="block truncate text-sm text-mute">{m.strengths.length} strengths, {m.missing.length} to build</span></span>
                      <Badge tone="slate" className="hidden sm:inline-flex">{m.category}</Badge>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
        </SectionCard>

        <SectionCard className="lg:col-span-2" title="Skills overview" description="Your current self-reported and assessed levels." headingId="dash-skills">
          {topSkills.length < 3 ? <p className="text-sm text-mute">Add at least three skills to see your overview.</p> : <SkillRadarChart data={topSkills.map((s) => ({ label: s.name, current: s.level }))} ariaLabel="Your top skills by level" height={250} />}
        </SectionCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <SectionCard className="lg:col-span-3" title="Recent activity" headingId="dash-activity"><Activity items={p.activities} /></SectionCard>
        <Card className="flex flex-col justify-between bg-gradient-to-br from-violet-500/15 to-white/80 lg:col-span-2" role="region" aria-labelledby="dash-copilot">
          <div>
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-700 text-white" aria-hidden><Sparkles className="h-5 w-5" /></span>
            <h2 id="dash-copilot" className="mt-4 font-display text-lg font-bold text-ink">AI Career Copilot</h2>
            <p className="mt-1 text-sm text-mute">Ask what to learn next or why a role ranked where it did. You will see each step it takes and the evidence it used.</p>
          </div>
          <Link href={`${CLARITY_BASE}/copilot`} className={buttonClass('primary', 'md', 'mt-5 self-start')}>Open the Copilot</Link>
        </Card>
      </div>
    </div>
  );
}
