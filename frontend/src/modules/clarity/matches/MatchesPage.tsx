'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import type { CareerMatch } from '@/types/clarity';
import { CareerMatchCard } from '@/components/clarity/CareerMatchCard';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/components/clarity/States';
import { Button, buttonClass } from '@/components/clarity/ui/Button';
import { SectionCard } from '@/components/clarity/ui/Card';
import { Segmented } from '@/components/clarity/ui/Segmented';
import { toUserMessage } from '@/services/clarity/errors';
import { useApi } from '../hooks/useApi';
import { useClarity } from '../ClarityProvider';
import { CLARITY_BASE } from '../routes';
import { CompareTable } from './CompareTable';

type View = 'all' | 'shortlist';

export function MatchesPage() {
  const { client, shortlist } = useClarity();
  const router = useRouter();
  const { data, loading, error, reload } = useApi((c, s) => c.getCareerMatches({ signal: s }), []);
  const [view, setView] = useState<View>('all');
  const [compare, setCompare] = useState<string[]>([]);
  const [creating, setCreating] = useState<string | null>(null);

  const shown = useMemo<CareerMatch[]>(() => (data?.matches ?? []).filter((m) => view === 'all' || shortlist.has(m.careerId)), [data, view, shortlist]);
  const compared = (data?.matches ?? []).filter((m) => compare.includes(m.careerId));

  const toggleCompare = (id: string) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < 3 ? [...c, id] : c));
  function toggleShortlist(id: string) {
    const title = data?.matches.find((m) => m.careerId === id)?.title ?? 'Career';
    toast(shortlist.toggle(id) ? `${title} added to your shortlist` : `${title} removed from your shortlist`);
  }
  async function createRoadmap(careerId: string) {
    setCreating(careerId);
    try { await client.createRoadmap({ careerId }); toast.success('Roadmap created'); router.push(`${CLARITY_BASE}/roadmap`); }
    catch (e) { toast.error(toUserMessage(e)); setCreating(null); }
  }

  return (
    <>
      <PageHeader title="Career match" description="Careers ranked from your completed assessments and current skills. Scores appear only when the server calculates them." actions={<Segmented label="Show careers" value={view} onChange={setView} options={[{ value: 'all', label: 'All matches' }, { value: 'shortlist', label: `Shortlist (${shortlist.ids.length})` }]} />} />
      {loading && <LoadingSkeleton variant="cards" label="Loading career matches" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.matches.length === 0 && <EmptyState title="No career matches yet" description="Matches are built from your assessments. Complete at least one to see ranked careers with explanations." action={<Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('primary')}>Go to assessments</Link>} />}
      {data && data.matches.length > 0 && shown.length === 0 && <EmptyState title="Your shortlist is empty" description="Use Shortlist on a career to keep it here. The shortlist is saved in this browser." action={<Button variant="secondary" onClick={() => setView('all')}>Show all matches</Button>} />}
      {shown.length > 0 && (
        <div className="space-y-6">
          {compared.length >= 2 && <SectionCard title="Comparison" description="Side by side, from the same data as the cards." action={<Button size="sm" variant="ghost" onClick={() => setCompare([])}>Clear comparison</Button>}><CompareTable matches={compared} /></SectionCard>}
          {compared.length === 1 && <p role="status" className="rounded-2xl bg-violet-500/10 px-4 py-3 text-sm text-violet-950">Pick one more career to compare. You can compare up to three.</p>}
          <div className="grid gap-5 xl:grid-cols-2">
            {shown.map((m) => (
              <div key={m.careerId} className="flex flex-col gap-2">
                <CareerMatchCard match={m} shortlisted={shortlist.has(m.careerId)} onToggleShortlist={toggleShortlist} comparing={compare.includes(m.careerId)} onToggleCompare={toggleCompare} compareDisabled={compare.length >= 3} />
                <div className="flex gap-2 px-2"><Button size="sm" variant="ghost" loading={creating === m.careerId} onClick={() => void createRoadmap(m.careerId)}>Create a roadmap for this career</Button></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
