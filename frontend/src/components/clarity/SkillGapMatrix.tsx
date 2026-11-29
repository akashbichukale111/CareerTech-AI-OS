import type { SkillGapItem } from '@/types/clarity';
import { PRIORITY_LABEL } from '@/types/clarity/ui';
import { Badge, type Tone } from './ui/Badge';

const tone: Record<SkillGapItem['priority'], Tone> = { high: 'rose', medium: 'amber', low: 'slate' };

function Dots({ level, required }: { level: number; required: number }) {
  return (
    <span className="inline-flex gap-1" aria-hidden>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`h-2.5 w-5 rounded-full ${n <= level ? 'bg-violet-600' : n <= required ? 'border border-dashed border-violet-700/60 bg-transparent' : 'bg-violet-500/12'}`} />
      ))}
    </span>
  );
}

/** Rows are skills; solid = current level, dashed = still needed. An accessible table underneath. */
export function SkillGapMatrix({ items }: { items: SkillGapItem[] }) {
  const sorted = [...items].sort((a, b) => (b.requiredLevel - b.currentLevel) - (a.requiredLevel - a.currentLevel));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <caption className="sr-only">Current level against the level the role asks for, per skill</caption>
        <thead>
          <tr className="border-b border-violet-900/10 text-xs text-mute">
            <th scope="col" className="py-2 pr-3 font-semibold">Skill</th>
            <th scope="col" className="py-2 pr-3 font-semibold">Level</th>
            <th scope="col" className="py-2 pr-3 font-semibold">Gap</th>
            <th scope="col" className="py-2 font-semibold">Priority</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((i) => {
            const gap = Math.max(0, i.requiredLevel - i.currentLevel);
            return (
              <tr key={i.skillId} className="border-b border-violet-900/5 last:border-0">
                <th scope="row" className="py-3 pr-3 font-semibold text-ink">{i.name}</th>
                <td className="py-3 pr-3">
                  <Dots level={i.currentLevel} required={i.requiredLevel} />
                  <span className="ml-2 text-xs text-mute">{i.currentLevel} of {i.requiredLevel} needed</span>
                </td>
                <td className="py-3 pr-3 font-semibold text-ink">{gap === 0 ? 'Met' : `${gap} to go`}</td>
                <td className="py-3">{gap === 0 ? <Badge tone="green">On track</Badge> : <Badge tone={tone[i.priority]}>{PRIORITY_LABEL[i.priority]}</Badge>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
