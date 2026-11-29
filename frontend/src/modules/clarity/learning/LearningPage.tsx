'use client';
import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { LearningKind } from '@/types/clarity';
import { LearningResourceCard } from '@/components/clarity/LearningResourceCard';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/components/clarity/States';
import { Button } from '@/components/clarity/ui/Button';
import { Segmented } from '@/components/clarity/ui/Segmented';
import { useApi } from '../hooks/useApi';
import { useProfile } from '../ProfileContext';

type Filter = 'all' | LearningKind;

export function LearningPage() {
  const { data, loading, error, reload } = useApi((c, s) => c.getLearningRecommendations({ signal: s }), []);
  const { data: profile } = useProfile();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const names = useMemo(() => Object.fromEntries((profile?.skills ?? []).map((s) => [s.id, s.name])), [profile]);
  const shown = (data?.recommendations ?? []).filter((r) => (filter === 'all' || r.kind === filter) && `${r.title} ${r.description} ${r.skills.map((s) => names[s] ?? s).join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <PageHeader title="Learning recommendations" description="Courses, skill guides, projects and learning paths chosen for the gaps in your profile." />
      {loading && <LoadingSkeleton variant="cards" label="Loading recommendations" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.recommendations.length === 0 && <EmptyState title="No recommendations yet" description="Recommendations appear once your skill gaps are calculated. Complete the technical skill assessment to get them." />}
      {data && data.recommendations.length > 0 && (
        <div className="space-y-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <Segmented label="Resource type" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'course', label: 'Courses' }, { value: 'skill', label: 'Skills' }, { value: 'project', label: 'Projects' }, { value: 'path', label: 'Paths' }]} />
            <div className="relative w-full lg:w-72"><label htmlFor="learn-search" className="sr-only">Search resources</label><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden />
              <input id="learn-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by title or skill" className="h-11 w-full rounded-full border border-violet-900/15 bg-white/90 pl-10 pr-4 text-sm text-ink placeholder:text-mute/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600" /></div>
          </div>
          <p className="text-sm text-mute" role="status">{shown.length} {shown.length === 1 ? 'resource' : 'resources'} shown</p>
          {shown.length === 0 ? <EmptyState icon={<Search className="h-6 w-6" />} title="Nothing matches" description="Try another type or a different search word." action={<Button variant="secondary" size="sm" onClick={() => { setFilter('all'); setQuery(''); }}>Clear filters</Button>} /> :
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{shown.map((r) => <LearningResourceCard key={r.id} item={r} skillNames={names} />)}</div>}
        </div>
      )}
    </>
  );
}
