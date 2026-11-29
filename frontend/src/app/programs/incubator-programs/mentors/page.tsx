'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { incubatorsApi, type IncubatorDashboard } from '@/modules/incubators/client';

export default function IncubatorMentorsPage() {
  const [dash, setDash] = useState<IncubatorDashboard | null>(null);
  const [mentorName, setMentorName] = useState('');
  const [expertise, setExpertise] = useState('AI / ML, Startup Strategy');
  const [topic, setTopic] = useState('');
  const [mentorId, setMentorId] = useState('');
  const [startupId, setStartupId] = useState('');

  async function refresh() {
    const id = window.localStorage.getItem('inc.active_id');
    if (id) {
      const d = await incubatorsApi.dashboard(id);
      setDash(d);
      if (!mentorId && d.mentors[0]) setMentorId(d.mentors[0].id);
      if (!startupId && d.startups[0]) setStartupId(d.startups[0].id);
    }
  }

  useEffect(() => {
    void refresh().catch(() => {});
  }, []);

  if (!dash) {
    return <div className="rounded-3xl bg-white p-8 text-sm text-mute shadow-xs">Select or register an incubator in Admin &amp; Setup first.</div>;
  }

  const incId = dash.incubator.id;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await incubatorsApi.addMentor(incId, {
                name: mentorName,
                expertiseCategories: expertise.split(',').map((s) => s.trim()).filter(Boolean),
                industry: 'Technology',
                availability: '2 hrs/week',
              });
              setMentorName('');
              toast.success('Mentor added to directory');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed');
            }
          }}
          className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Add Mentor to Network</h2>
          <input required placeholder="Mentor Full Name" value={mentorName} onChange={(e) => setMentorName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input placeholder="Expertise (comma-separated)" value={expertise} onChange={(e) => setExpertise(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white">Add Mentor</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await incubatorsApi.requestMentorship(incId, {
                startupId: startupId || dash.startups[0]?.id || '',
                mentorId: mentorId || dash.mentors[0]?.id || '',
                topic,
              });
              setTopic('');
              toast.success('Mentorship session requested');
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Request failed');
            }
          }}
          className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-extrabold text-ink">Request Mentorship Session</h2>
          <select value={startupId || dash.startups[0]?.id || ''} onChange={(e) => setStartupId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            {dash.startups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select value={mentorId || dash.mentors[0]?.id || ''} onChange={(e) => setMentorId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            {dash.mentors.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.expertiseCategories.join(', ')})</option>)}
          </select>
          <input required placeholder="Session Topic (e.g., GTM Strategy)" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">Request Session</button>
        </form>
      </div>

      <div className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs">
        <h3 className="font-display text-base font-extrabold text-ink">Mentor Directory ({dash.mentors.length})</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {dash.mentors.map((m) => (
            <div key={m.id} className="rounded-2xl bg-teal-50/50 p-4 text-sm">
              <p className="font-bold text-ink">{m.name}</p>
              <p className="text-xs text-mute">{m.expertiseCategories.join(', ')} · {m.availability}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
