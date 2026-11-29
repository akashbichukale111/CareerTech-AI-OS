'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Briefcase } from 'lucide-react';
import { toast } from 'sonner';
import { PositioningShell } from '@/modules/positioning/PositioningShell';
import { posClient } from '@/modules/positioning/client';
import { Card } from '@/components/clarity/ui/Card';
import { toUserMessage } from '@/services/clarity';

function JobsInner() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [rawText, setRawText] = useState('');

  async function load() {
    const [j, m] = await Promise.all([posClient.listJobs(), posClient.listJobMatches()]);
    setJobs(j);
    setMatches(m);
  }

  useEffect(() => { void load(); }, []);

  async function handleAddAndMatch(e: FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2 || rawText.trim().length < 30) {
      return toast.error('Enter a job title and at least 30 characters of description.');
    }
    try {
      const jd = await posClient.createJob({ title: title.trim(), company: company.trim() || undefined, rawText: rawText.trim() });
      await posClient.runJobMatch({ jobDescriptionId: jd.id });
      setTitle('');
      setCompany('');
      setRawText('');
      toast.success('Job description saved and matched against your profile!');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-ink">Paste &amp; Match a Job Description</h2>
        <form onSubmit={handleAddAndMatch} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Role title (e.g. AI Engineer)" className="rounded-xl border border-orange-200 px-3.5 py-2 text-sm" />
            <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company (optional)" className="rounded-xl border border-orange-200 px-3.5 py-2 text-sm" />
          </div>
          <textarea rows={4} value={rawText} onChange={(e) => setRawText(e.target.value)} placeholder="Paste the full job description here…" className="w-full rounded-xl border border-orange-200 p-3 text-sm" />
          <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-semibold text-white">
            <Briefcase className="h-4 w-4" /> Save &amp; Analyze Match
          </button>
        </form>
      </Card>

      <div className="space-y-4">
        {matches.map((m) => (
          <Card key={m.id} className="p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-ink">{m.jobTitle}</h3>
                {m.company && <p className="text-xs text-mute">{m.company}</p>}
              </div>
              <span className="rounded-full bg-orange-100 px-4 py-1 font-display text-lg font-extrabold text-orange-700">{m.matchScore}%</span>
            </div>
            <p className="text-xs text-emerald-800"><strong>Strengths:</strong> {m.strengths.join(', ') || 'None matched yet'}</p>
            <p className="text-xs text-rose-800"><strong>Missing Competencies:</strong> {m.missingCompetencies.join(', ') || 'None'}</p>
            <p className="text-xs text-mute"><strong>Interview Topics:</strong> {m.interviewTopics.join(' · ')}</p>
          </Card>
        ))}
        {jobs.length === 0 && <p className="text-sm text-mute">No job descriptions saved yet.</p>}
      </div>
    </div>
  );
}

export default function JobsPage() {
  return <PositioningShell><JobsInner /></PositioningShell>;
}
