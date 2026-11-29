import { BookOpen, ExternalLink, Hammer, Layers, Wrench } from 'lucide-react';
import type { LearningKind, LearningRecommendation } from '@/types/clarity';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { buttonClass } from './ui/Button';

const KIND: Record<LearningKind, { label: string; Icon: typeof BookOpen }> = {
  course: { label: 'Course', Icon: BookOpen }, skill: { label: 'Skill guide', Icon: Wrench }, project: { label: 'Project', Icon: Hammer }, path: { label: 'Learning path', Icon: Layers },
};

export function LearningResourceCard({ item, skillNames }: { item: LearningRecommendation; skillNames: Record<string, string> }) {
  const { label, Icon } = KIND[item.kind];
  const hid = `lr-${item.id}`;
  return (
    <Card className="flex flex-col" role="article" aria-labelledby={hid}>
      <div className="flex items-center justify-between gap-2">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-violet-500/12 text-violet-700" aria-hidden><Icon className="h-5 w-5" /></span>
        <Badge tone="slate">{label}{item.level ? `, ${item.level}` : ''}</Badge>
      </div>
      <h3 id={hid} className="mt-4 font-display text-lg font-bold text-ink">{item.title}</h3>
      {(item.provider || item.durationLabel) && <p className="text-xs font-semibold text-mute">{[item.provider, item.durationLabel].filter(Boolean).join(', ')}</p>}
      <p className="mt-2 text-sm text-mute">{item.description}</p>
      {item.reason && <p className="mt-2 text-sm font-semibold text-violet-900">{item.reason}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">{item.skills.map((s) => <Badge key={s}>{skillNames[s] ?? s}</Badge>)}</div>
      {item.url && (
        <div className="mt-auto pt-5">
          <a href={item.url} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'sm')}>
            Open resource<span className="sr-only"> {item.title} (opens in a new tab)</span><ExternalLink className="h-4 w-4" aria-hidden />
          </a>
        </div>
      )}
    </Card>
  );
}
