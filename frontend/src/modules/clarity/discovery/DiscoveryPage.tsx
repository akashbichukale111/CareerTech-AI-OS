'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/components/clarity/States';
import { Badge } from '@/components/clarity/ui/Badge';
import { buttonClass } from '@/components/clarity/ui/Button';
import { Card } from '@/components/clarity/ui/Card';
import { cn } from '@/components/clarity/ui/cn';
import { useApi } from '../hooks/useApi';
import { CLARITY_BASE } from '../routes';

export function DiscoveryPage() {
  // The agreed API has no "list careers" endpoint, so discovery browses the careers the backend has matched to you.
  const { data, loading, error, reload } = useApi((c, s) => c.getCareerMatches({ signal: s }), []);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');

  const categories = useMemo(() => ['All', ...Array.from(new Set((data?.matches ?? []).map((m) => m.category))).sort()], [data]);
  const shown = useMemo(() => (data?.matches ?? []).filter((m) => (category === 'All' || m.category === category) && `${m.title} ${m.summary} ${m.category}`.toLowerCase().includes(query.trim().toLowerCase())), [data, query, category]);

  return (
    <>
      <PageHeader title="Career discovery" description="Explore roles by category. Open one to see what the work involves, the competencies it asks for and what education it usually needs." />
      {loading && <LoadingSkeleton variant="cards" label="Loading careers" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.matches.length === 0 && <EmptyState title="Nothing to explore yet" description="Careers appear here once you complete an assessment." action={<Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('primary')}>Go to assessments</Link>} />}
      {data && data.matches.length > 0 && (
        <div className="space-y-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div role="group" aria-label="Career categories" className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={cn('rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600', category === c ? 'border-violet-800 bg-violet-800 text-white' : 'border-violet-300/70 bg-white/80 text-ink hover:bg-violet-500/10')}>{c}</button>
              ))}
            </div>
            <div className="relative w-full lg:w-72">
              <label htmlFor="career-search" className="sr-only">Search careers</label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden />
              <input id="career-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search careers" className="h-11 w-full rounded-full border border-violet-900/15 bg-white/90 pl-10 pr-4 text-sm text-ink placeholder:text-mute/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600" />
            </div>
          </div>
          <p className="text-sm text-mute" role="status">{shown.length} {shown.length === 1 ? 'career' : 'careers'} shown</p>
          {shown.length === 0 ? <EmptyState icon={<Search className="h-6 w-6" />} title="No careers match your search" description="Try a different word or switch category." action={<button type="button" className={buttonClass('secondary', 'sm')} onClick={() => { setQuery(''); setCategory('All'); }}>Clear filters</button>} /> : (
            <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((m) => (
                <li key={m.careerId}>
                  <Card className="flex h-full flex-col">
                    <Badge tone="slate" className="self-start">{m.category}</Badge>
                    <h2 className="mt-3 font-display text-xl font-bold text-ink">{m.title}</h2>
                    <p className="mt-2 flex-1 text-sm text-mute">{m.summary}</p>
                    <Link href={`${CLARITY_BASE}/discovery/${m.careerId}`} className={buttonClass('secondary', 'sm', 'mt-5 self-start')}>Explore role<span className="sr-only">: {m.title}</span></Link>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
