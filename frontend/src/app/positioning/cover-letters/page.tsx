'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Download, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { PositioningShell } from '@/modules/positioning/PositioningShell';
import { getExportUrl, posClient } from '@/modules/positioning/client';
import { Card } from '@/components/clarity/ui/Card';
import { toUserMessage } from '@/services/clarity';

function CoverLettersInner() {
  const [letters, setLetters] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [targetRole, setTargetRole] = useState('AI / LLM Engineer');
  const [tone, setTone] = useState('professional');

  async function load() {
    setLetters(await posClient.listCoverLetters());
  }
  useEffect(() => { void load(); }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2) return toast.error('Enter a title.');
    try {
      await posClient.createCoverLetter({ title: title.trim(), company: company.trim() || undefined, targetRole, tone });
      setTitle('');
      setCompany('');
      toast.success('Cover letter draft generated from your profile.');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">Cover Letter Generator</h2>
        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-4">
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (e.g. Acme AI Role)" className="rounded-xl border border-orange-200 px-3 py-2 text-sm" />
          <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company (optional)" className="rounded-xl border border-orange-200 px-3 py-2 text-sm" />
          <input type="text" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Target role" className="rounded-xl border border-orange-200 px-3 py-2 text-sm" />
          <select value={tone} onChange={(e) => setTone(e.target.value)} className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm">
            <option value="professional">Professional</option>
            <option value="enthusiastic">Enthusiastic</option>
            <option value="concise">Concise</option>
            <option value="executive">Executive</option>
          </select>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2 text-sm font-semibold text-white sm:col-span-4 sm:justify-self-start">
            <Mail className="h-4 w-4" /> Generate Draft
          </button>
        </form>
      </Card>

      {letters.map((l) => (
        <Card key={l.id} className="p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">{l.title} ({l.tone})</h3>
            <div className="flex gap-2">
              <a href={getExportUrl(`/cover-letters/${l.id}/export?fmt=pdf`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-orange-200 px-3 py-1 text-xs font-semibold text-ink">
                <Download className="h-3.5 w-3.5" /> PDF
              </a>
              <a href={getExportUrl(`/cover-letters/${l.id}/export?fmt=docx`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-orange-200 px-3 py-1 text-xs font-semibold text-ink">
                <Download className="h-3.5 w-3.5" /> DOCX
              </a>
            </div>
          </div>
          <pre className="whitespace-pre-wrap rounded-xl bg-orange-50/50 p-4 font-sans text-xs leading-relaxed text-ink">{l.content}</pre>
        </Card>
      ))}
    </div>
  );
}

export default function CoverLettersPage() {
  return <PositioningShell><CoverLettersInner /></PositioningShell>;
}
