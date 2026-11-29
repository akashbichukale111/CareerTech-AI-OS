'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PositioningShell } from '@/modules/positioning/PositioningShell';
import { posClient } from '@/modules/positioning/client';
import { Card } from '@/components/clarity/ui/Card';
import { toUserMessage } from '@/services/clarity';

const STAGES = ['saved', 'applied', 'shortlisted', 'assessment', 'interview', 'offer', 'rejected', 'withdrawn'];

function ApplicationsInner() {
  const [apps, setApps] = useState<any[]>([]);
  const [companyName, setCompanyName] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [stage, setStage] = useState('applied');

  async function load() {
    setApps(await posClient.listApplications());
  }
  useEffect(() => { void load(); }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!companyName.trim() || jobRole.trim().length < 2) return toast.error('Enter company and role.');
    try {
      await posClient.createApplication({ companyName: companyName.trim(), jobRole: jobRole.trim(), stage });
      setCompanyName('');
      setJobRole('');
      toast.success('Application added to tracker.');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  async function handleStageChange(id: string, nextStage: string) {
    await posClient.updateApplication(id, { stage: nextStage });
    toast.success(`Stage updated to ${nextStage}.`);
    await load();
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-ink">Track a Job Application</h2>
        <form onSubmit={handleAdd} className="mt-3 grid gap-3 sm:grid-cols-4">
          <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company name" className="rounded-xl border border-orange-200 px-3 py-2 text-sm" />
          <input type="text" value={jobRole} onChange={(e) => setJobRole(e.target.value)} placeholder="Job role" className="rounded-xl border border-orange-200 px-3 py-2 text-sm" />
          <select value={stage} onChange={(e) => setStage(e.target.value)} className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm">
            {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-sm font-semibold text-white">
            <Plus className="h-4 w-4" /> Add Application
          </button>
        </form>
      </Card>

      <div className="space-y-3">
        {apps.map((a) => (
          <Card key={a.id} className="p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-ink">{a.jobRole}</h3>
                <p className="text-xs text-mute">{a.companyName}</p>
              </div>
              <select value={a.stage} onChange={(e) => void handleStageChange(a.id, e.target.value)} className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-bold uppercase text-orange-800">
                {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {a.activities?.length > 0 && (
              <p className="text-xs text-mute">Latest: {a.activities[0].detail}</p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function ApplicationsPage() {
  return <PositioningShell><ApplicationsInner /></PositioningShell>;
}
