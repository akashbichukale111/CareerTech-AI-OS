'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Linkedin } from 'lucide-react';
import { toast } from 'sonner';
import { PositioningShell } from '@/modules/positioning/PositioningShell';
import { posClient } from '@/modules/positioning/client';
import { Card } from '@/components/clarity/ui/Card';
import { toUserMessage } from '@/services/clarity';

function LinkedInInner() {
  const [targetRole, setTargetRole] = useState('AI / LLM Engineer');
  const [currentHeadline, setCurrentHeadline] = useState('');
  const [drafts, setDrafts] = useState<any[]>([]);

  async function load() {
    setDrafts(await posClient.listLinkedInDrafts());
  }
  useEffect(() => { void load(); }, []);

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    try {
      await posClient.analyzeLinkedIn({ targetRole, currentHeadline: currentHeadline || undefined });
      toast.success('LinkedIn optimization draft generated.');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  async function handleApprove(d: any) {
    await posClient.updateLinkedInDraft(d.id, { approved: !d.approved });
    toast.success(d.approved ? 'Draft marked unapproved.' : 'Draft approved!');
    await load();
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">LinkedIn Profile &amp; Branding Optimizer</h2>
        <p className="text-xs text-mute">Drafts are generated for you to review and copy into LinkedIn. We never request your LinkedIn password.</p>
        <form onSubmit={handleGenerate} className="grid gap-3 sm:grid-cols-3">
          <input type="text" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Target role" className="rounded-xl border border-orange-200 px-3.5 py-2 text-sm" />
          <input type="text" value={currentHeadline} onChange={(e) => setCurrentHeadline(e.target.value)} placeholder="Current headline (optional)" className="rounded-xl border border-orange-200 px-3.5 py-2 text-sm" />
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2 text-sm font-semibold text-white">
            <Linkedin className="h-4 w-4" /> Generate Draft
          </button>
        </form>
      </Card>

      {drafts.map((d) => (
        <Card key={d.id} className="p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">{d.targetRole}</h3>
            <button type="button" onClick={() => void handleApprove(d)} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold ${d.approved ? 'bg-emerald-600 text-white' : 'bg-orange-100 text-orange-800'}`}>
              <CheckCircle2 className="h-3.5 w-3.5" /> {d.approved ? 'Approved' : 'Approve Draft'}
            </button>
          </div>
          <div className="rounded-xl bg-orange-50/60 p-3 text-xs"><strong className="text-orange-800">Headline:</strong> {d.headline}</div>
          <div className="rounded-xl bg-orange-50/60 p-3 text-xs"><strong className="text-orange-800">About:</strong> {d.aboutSection}</div>
          <div className="rounded-xl bg-orange-50/60 p-3 text-xs"><strong className="text-orange-800">Branding Narrative:</strong> {d.brandingNarrative}</div>
          <p className="text-xs text-mute"><strong>Keywords:</strong> {d.suggestedKeywords.join(', ')}</p>
        </Card>
      ))}
    </div>
  );
}

export default function LinkedInPage() {
  return <PositioningShell><LinkedInInner /></PositioningShell>;
}
