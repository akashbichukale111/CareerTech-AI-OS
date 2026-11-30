import Link from 'next/link';
import { Download } from 'lucide-react';
import { readConfig } from '@/services/clarity';
import type { Assessment } from '@/types/clarity';
import { ASSESSMENT_META } from '@/types/clarity/ui';
import { SkillRadarChart } from '@/components/clarity/SkillRadarChart';
import { EmptyState, PsychometricNotice } from '@/components/clarity/States';
import { Button, buttonClass } from '@/components/clarity/ui/Button';
import { Card, SectionCard } from '@/components/clarity/ui/Card';
import { ProgressBar } from '@/components/clarity/ui/ProgressBar';
import { CLARITY_BASE } from '../routes';
import { formatDate } from '../format';

export function ResultsView({ assessment, onReload }: { assessment: Assessment; onReload: () => void }) {
  const r = assessment.results;
  if (!r) {
    return <EmptyState title="Your results are being prepared" description="Your answers are submitted. Results usually appear within a moment." action={<Button onClick={onReload}>Check again</Button>} />;
  }
  return (
    <div className="space-y-5">
      <PsychometricNotice />
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title="Your results" description={`${ASSESSMENT_META[assessment.type].label}, submitted ${formatDate(r.generatedAt)}`}>
          {r.dimensions.length >= 3
            ? <SkillRadarChart data={r.dimensions.map((d) => ({ label: d.label, current: d.value }))} max={r.dimensions[0]?.max ?? 5} currentName="Your answers" ariaLabel={`${assessment.title} results by area`} />
            : <p className="text-sm text-mute">Not enough areas to draw a chart. See the scores on the right.</p>}
        </SectionCard>
        <SectionCard title="Scores by area" description={r.summary}>
          <ul className="space-y-4">
            {r.dimensions.map((d) => (
              <li key={d.key}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3"><span className="text-sm font-semibold text-ink">{d.label}</span><span className="text-sm font-bold text-violet-800">{d.value} of {d.max}</span></div>
                <ProgressBar value={d.value} max={d.max} label={`${d.label}: ${d.value} of ${d.max}`} />
                {d.description && <p className="mt-1 text-xs text-mute">{d.description}</p>}
              </li>
            ))}
          </ul>
          {r.methodology && <p className="mt-5 border-t border-violet-900/10 pt-4 text-xs text-mute">{r.methodology}</p>}
        </SectionCard>
      </div>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink">Your answers feed your career matches and skill gaps.</p>
        <div className="flex flex-wrap gap-2">
          <a
            href={`${readConfig().baseUrl}/api/v1/clarity/assessments/${assessment.id}/report.pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass('secondary', 'sm')}
          >
            <Download className="h-3.5 w-3.5" aria-hidden />Download PDF
          </a>
          <Link href={`${CLARITY_BASE}/matches`} className={buttonClass('primary', 'sm')}>See career matches</Link>
          <Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('secondary', 'sm')}>All assessments</Link>
        </div>
      </Card>
    </div>
  );
}
