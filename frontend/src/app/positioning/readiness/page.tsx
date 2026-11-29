'use client';

import { useEffect, useState } from 'react';
import { PositioningShell } from '@/modules/positioning/PositioningShell';
import { posClient } from '@/modules/positioning/client';
import { Card } from '@/components/clarity/ui/Card';
import { ProgressBar } from '@/components/clarity/ui/ProgressBar';

function ReadinessInner() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    posClient.getReadiness().then(setData).catch(() => setData(null));
  }, []);

  if (!data) return <p className="text-sm text-mute">Loading readiness report…</p>;

  const { readiness, user } = data;

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Job Readiness Intelligence</h2>
            <p className="text-xs text-mute">{readiness.summary}</p>
          </div>
          <span className="font-display text-3xl font-extrabold text-orange-600">{readiness.overall}%</span>
        </div>
        <ProgressBar value={readiness.overall} max={100} label="Overall readiness" />
        <div className="grid gap-3 sm:grid-cols-5 text-xs">
          {Object.entries(readiness.components).map(([k, v]) => (
            <div key={k} className="rounded-xl border border-orange-100 bg-orange-50/50 p-3">
              <p className="font-bold uppercase text-orange-800">{k}</p>
              <p className="mt-1 font-display text-lg font-extrabold text-ink">{String(v)}%</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6 space-y-3">
        <h3 className="font-display text-lg font-bold text-ink">Synchronized Professional Skill Inventory (from Module 01)</h3>
        <div className="flex flex-wrap gap-2">
          {user.skills.map((s: any) => (
            <span key={s.id} className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-ink">
              {s.name} · Level {s.level}/5
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function ReadinessPage() {
  return <PositioningShell><ReadinessInner /></PositioningShell>;
}
