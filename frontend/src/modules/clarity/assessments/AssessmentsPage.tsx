'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import type { AssessmentType } from '@/types/clarity';
import { ASSESSMENT_ORDER } from '@/types/clarity/ui';
import { toUserMessage } from '@/services/clarity/errors';
import { AssessmentCard } from '@/components/clarity/AssessmentCard';
import { ErrorState, LoadingSkeleton, PageHeader, PsychometricNotice } from '@/components/clarity/States';
import { useClarity } from '../ClarityProvider';
import { useProfile } from '../ProfileContext';
import { CLARITY_BASE } from '../routes';

export function AssessmentsPage() {
  const { client } = useClarity();
  const router = useRouter();
  const { data, loading, error, reload } = useProfile();
  const [starting, setStarting] = useState<AssessmentType | null>(null);

  async function start(type: AssessmentType) {
    setStarting(type);
    try {
      const created = await client.createAssessment({ type });
      router.push(`${CLARITY_BASE}/assessments/${created.id}`);
    } catch (e) {
      toast.error(toUserMessage(e));
      setStarting(null);
    }
  }

  return (
    <>
      <PageHeader title="Assessments" description="Four short assessments show where your interests, reasoning and skills point. Stop any time; your answers are saved and you can pick up where you left off." />
      <PsychometricNotice className="mb-6" />
      {loading && <LoadingSkeleton variant="cards" label="Loading assessments" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="grid gap-4 sm:grid-cols-2">
          {ASSESSMENT_ORDER.map((type) => {
            // newest summary for the type; an unfinished one is preferred so people resume instead of restarting
            const all = data.assessments.filter((a) => a.type === type);
            const summary = all.find((a) => a.status === 'in_progress') ?? [...all].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
            return <AssessmentCard key={type} type={type} summary={summary} onStart={(t) => void start(t)} starting={starting === type} />;
          })}
        </div>
      )}
    </>
  );
}
