'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Bookmark, BookmarkCheck, GraduationCap } from 'lucide-react';
import { toast } from 'sonner';
import { toUserMessage } from '@/services/clarity/errors';
import { ErrorState, LoadingSkeleton, PageHeader } from '@/components/clarity/States';
import { Badge } from '@/components/clarity/ui/Badge';
import { Button, buttonClass } from '@/components/clarity/ui/Button';
import { SectionCard } from '@/components/clarity/ui/Card';
import { useApi } from '../hooks/useApi';
import { useClarity } from '../ClarityProvider';
import { useProfile } from '../ProfileContext';
import { CLARITY_BASE } from '../routes';

export function CareerDetailPage({ id }: { id: string }) {
  const { client, shortlist } = useClarity();
  const router = useRouter();
  const profile = useProfile();
  const { data: c, loading, error, reload } = useApi((cl, s) => cl.getCareer(id, { signal: s }), [id]);
  const [creating, setCreating] = useState(false);

  async function createRoadmap() {
    setCreating(true);
    try { await client.createRoadmap({ careerId: id }); toast.success('Roadmap created'); router.push(`${CLARITY_BASE}/roadmap`); }
    catch (e) { toast.error(toUserMessage(e)); setCreating(false); }
  }

  if (loading) return <LoadingSkeleton variant="page" label="Loading role" />;
  if (error || !c) return <ErrorState message={error ?? 'This role did not load.'} onRetry={reload} />;
  const saved = shortlist.has(c.id);
  const mine = (cid: string) => profile.data?.skills.find((s) => s.id === cid)?.level;

  return (
    <>
      <PageHeader title={c.title} description={c.description} actions={<Link href={`${CLARITY_BASE}/discovery`} className={buttonClass('ghost', 'sm')}><ArrowLeft className="h-4 w-4" aria-hidden />All careers</Link>} />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Badge>{c.category}</Badge>
        <Button size="sm" variant="secondary" aria-pressed={saved} onClick={() => toast(shortlist.toggle(c.id) ? `${c.title} added to your shortlist` : `${c.title} removed from your shortlist`)}>
          {saved ? <BookmarkCheck className="h-4 w-4" aria-hidden /> : <Bookmark className="h-4 w-4" aria-hidden />}{saved ? 'Shortlisted' : 'Shortlist'}
        </Button>
        <Link href={`${CLARITY_BASE}/skill-gaps?careerId=${encodeURIComponent(c.id)}`} className={buttonClass('secondary', 'sm')}>See my skill gaps</Link>
        <Button size="sm" loading={creating} onClick={() => void createRoadmap()}>Create a roadmap</Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {c.responsibilities?.length ? <SectionCard title="What you would do" headingId="cd-resp"><ul className="list-disc space-y-2 pl-5 text-sm text-ink">{c.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul></SectionCard> : null}
        <SectionCard title="Competencies required" description="Level 1 is beginner, 5 is expert." headingId="cd-comp">
          <ul className="space-y-3">
            {c.competencies.map((k) => {
              const m = mine(k.id);
              return (
                <li key={k.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-ink">{k.name}{k.importance === 'core' && <Badge className="ml-2">Core</Badge>}</span>
                  <span className="text-right text-mute">Needs {k.requiredLevel}{m !== undefined && <span className={m >= k.requiredLevel ? 'ml-2 font-semibold text-emerald-700' : 'ml-2 font-semibold text-violet-800'}>You: {m}</span>}</span>
                </li>
              );
            })}
          </ul>
        </SectionCard>
        <SectionCard title="Education and entry" headingId="cd-edu">
          <ul className="space-y-2.5">{c.educationRequirements.map((e) => <li key={e} className="flex gap-2.5 text-sm text-ink"><GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" aria-hidden />{e}</li>)}</ul>
        </SectionCard>
        <SectionCard title="Industries" headingId="cd-ind">
          <div className="flex flex-wrap gap-2">{c.industries.map((i) => <Badge key={i} tone="slate">{i}</Badge>)}</div>
          {c.industryNotes && <p className="mt-4 text-sm text-mute">{c.industryNotes}</p>}
        </SectionCard>
      </div>
    </>
  );
}
