'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Map, Plus } from 'lucide-react';
import { gradClient } from '@/modules/graduate_launch/client';
import { toUserMessage } from '@/services/clarity';

export default function GraduateRoadmapPage() {
  const [role, setRole] = useState('Software Developer');
  const [track, setTrack] = useState<'beginner' | 'advanced'>('beginner');
  const [roadmap, setRoadmap] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    gradClient.getDashboard().then((d) => {
      if (d?.graduate?.targetRole) setRole(d.graduate.targetRole);
      if (d?.latestRoadmap) setRoadmap(d.latestRoadmap);
    }).catch(() => undefined);
  }, []);

  const handleCreate = async () => {
    setBusy(true);
    try {
      const res = await gradClient.createRoadmap({ targetRole: role, trackLevel: track });
      setRoadmap(res);
      toast.success('6-Week Career Launch Roadmap generated!');
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (milestoneId: string, completed: boolean) => {
    if (!roadmap?.id) return;
    try {
      const res = await gradClient.toggleMilestone(roadmap.id, { milestoneId, completed });
      setRoadmap({ ...roadmap, milestones: res.milestones });
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Map className="h-5 w-5 text-violet-700" />
          <h2 className="font-display text-lg font-extrabold text-ink">Personalized Skill Development Roadmap</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-xl border px-3 py-2 text-sm">
            <option>Software Developer</option>
            <option>Python Developer</option>
            <option>AI / ML Engineer</option>
            <option>Data Analyst</option>
            <option>Business Analyst</option>
            <option>Product Management</option>
            <option>UX / UI Design</option>
          </select>
          <select value={track} onChange={(e) => setTrack(e.target.value as 'beginner' | 'advanced')} className="rounded-xl border px-3 py-2 text-sm">
            <option value="beginner">Beginner-Friendly Track</option>
            <option value="advanced">Accelerated / Advanced Track</option>
          </select>
          <button type="button" disabled={busy} onClick={handleCreate} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-700 to-orange-500 px-5 py-2 text-xs font-bold text-white">
            <Plus className="h-4 w-4" /> Generate Roadmap
          </button>
        </div>
      </section>

      {roadmap && (
        <section className="rounded-3xl border border-violet-200 bg-white p-6 shadow-xs space-y-3">
          <h3 className="font-display text-base font-extrabold text-ink">{roadmap.targetRole} ({roadmap.trackLevel})</h3>
          <ul className="space-y-2.5">
            {(roadmap.milestones || []).map((m: any) => (
              <li key={m.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4">
                <div>
                  <p className="text-xs font-bold text-orange-600">{m.week}</p>
                  <p className={`text-sm font-semibold ${m.completed ? 'line-through text-mute' : 'text-ink'}`}>{m.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggle(m.id, !m.completed)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                    m.completed ? 'bg-emerald-100 text-emerald-800' : 'bg-violet-50 text-violet-800'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> {m.completed ? 'Completed' : 'Mark Done'}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
