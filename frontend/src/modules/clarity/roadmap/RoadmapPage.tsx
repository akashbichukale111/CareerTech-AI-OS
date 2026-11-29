'use client';
import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import type { Milestone, Roadmap } from '@/types/clarity';
import { toUserMessage } from '@/services/clarity/errors';
import { CareerRoadmapTimeline } from '@/components/clarity/CareerRoadmapTimeline';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/components/clarity/States';
import { Button, buttonClass } from '@/components/clarity/ui/Button';
import { Card } from '@/components/clarity/ui/Card';
import { ConfirmDialog } from '@/components/clarity/ui/ConfirmDialog';
import { ProgressBar } from '@/components/clarity/ui/ProgressBar';
import { useApi } from '../hooks/useApi';
import { useClarity } from '../ClarityProvider';
import { CLARITY_BASE } from '../routes';

export function RoadmapPage() {
  const { client } = useClarity();
  const roadmaps = useApi((c, s) => c.getRoadmaps({ signal: s }), []);
  const matches = useApi((c, s) => c.getCareerMatches({ signal: s }), []);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, setPending] = useState<Milestone | null>(null);
  const [creating, setCreating] = useState(false);
  const [target, setTarget] = useState('');

  const list = roadmaps.data?.roadmaps ?? [];
  const roadmap: Roadmap | undefined = list.find((r) => r.id === selected) ?? list[0];

  const patchLocal = (rid: string, mid: string, fn: (m: Milestone) => Milestone) =>
    roadmaps.setData((p) => (p ? { roadmaps: p.roadmaps.map((r) => (r.id === rid ? { ...r, milestones: r.milestones.map((m) => (m.id === mid ? fn(m) : m)) } : r)) } : p));

  async function toggleTask(m: Milestone, taskId: string, done: boolean) {
    if (!roadmap) return;
    const before = m;
    patchLocal(roadmap.id, m.id, (x) => ({ ...x, tasks: x.tasks.map((t) => (t.id === taskId ? { ...t, done } : t)) }));
    setBusy(m.id);
    try {
      const saved = await client.updateMilestone(roadmap.id, m.id, { tasks: [{ id: taskId, done }] });
      patchLocal(roadmap.id, m.id, () => saved);
    } catch (e) {
      patchLocal(roadmap.id, m.id, () => before);
      toast.error(toUserMessage(e));
    } finally { setBusy(null); }
  }
  async function complete() {
    if (!roadmap || !pending) return;
    setBusy(pending.id);
    try {
      const saved = await client.updateMilestone(roadmap.id, pending.id, { status: 'completed' });
      patchLocal(roadmap.id, pending.id, () => saved);
      toast.success('Milestone completed');
      setPending(null);
    } catch (e) { toast.error(toUserMessage(e)); } finally { setBusy(null); }
  }
  async function create(careerId: string) {
    setCreating(true);
    try { const r = await client.createRoadmap({ careerId }); roadmaps.setData((p) => ({ roadmaps: [r, ...(p?.roadmaps ?? [])] })); setSelected(r.id); toast.success('Roadmap created'); }
    catch (e) { toast.error(toUserMessage(e)); } finally { setCreating(false); }
  }

  const tasks = roadmap?.milestones.flatMap((m) => m.tasks) ?? [];
  const done = tasks.filter((t) => t.done).length;
  const options = matches.data?.matches ?? [];

  return (
    <>
      <PageHeader title="Career roadmap" description="Milestones for the near, middle and far horizon, each with concrete tasks. Tick tasks off as you go; progress saves instantly." />
      {roadmaps.loading && <LoadingSkeleton variant="list" label="Loading roadmap" />}
      {roadmaps.error && <ErrorState message={roadmaps.error} onRetry={roadmaps.reload} />}
      {roadmaps.data && !roadmap && (
        <EmptyState title="You do not have a roadmap yet" description={options.length ? 'Pick a career and we will turn its skill gaps into milestones.' : 'Complete an assessment first so we know which careers to plan for.'}
          action={options.length ? (
            <div className="flex flex-col items-center gap-3 sm:flex-row"><label htmlFor="rm-target" className="sr-only">Career for the roadmap</label>
              <select id="rm-target" value={target || options[0]?.careerId} onChange={(e) => setTarget(e.target.value)} className="h-11 rounded-full border border-violet-900/15 bg-white px-4 text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">{options.map((o) => <option key={o.careerId} value={o.careerId}>{o.title}</option>)}</select>
              <Button loading={creating} onClick={() => void create(target || options[0]!.careerId)}>Create roadmap</Button></div>
          ) : <Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('primary')}>Go to assessments</Link>} />
      )}
      {roadmap && (
        <div className="space-y-6">
          <Card className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1"><h2 className="font-display text-xl font-bold text-ink">{roadmap.title}</h2><p className="mt-1 text-sm text-mute">{done} of {tasks.length} tasks done</p><ProgressBar className="mt-3" value={done} max={tasks.length || 1} label="Overall roadmap progress" /></div>
            {list.length > 1 && <div><label htmlFor="rm-pick" className="mb-1 block text-xs font-semibold text-mute">Roadmap</label><select id="rm-pick" value={roadmap.id} onChange={(e) => setSelected(e.target.value)} className="h-11 rounded-full border border-violet-900/15 bg-white px-4 text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">{list.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select></div>}
          </Card>
          <CareerRoadmapTimeline roadmap={roadmap} busyMilestoneId={busy} onToggleTask={(m, t, d) => void toggleTask(m, t, d)} onCompleteMilestone={setPending} />
        </div>
      )}
      <ConfirmDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)} title="Mark this milestone complete?" description={pending ? `This ticks off every task in "${pending.title}".` : ''} confirmLabel="Mark complete" loading={!!busy} onConfirm={complete} />
    </>
  );
}
