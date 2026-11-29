'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { visClient } from '@/modules/visibility/client';
import { toUserMessage } from '@/services/clarity';

export default function BrandingStudioPage() {
  const [tone, setTone] = useState('technical');
  const [targetAudience, setTargetAudience] = useState('Hiring managers & engineering teams');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleGenerate = async () => {
    setBusy(true);
    try {
      const res = await visClient.generateBranding({ tone, targetAudience });
      setResult(res);
      toast.success('AI branding variants generated! Review before applying.');
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleApply = async (applyField: 'bio' | 'headline') => {
    if (!result?.id) return;
    setBusy(true);
    try {
      await visClient.approveBranding(result.id, { applyField });
      toast.success(`Applied approved ${applyField} to your portfolio!`);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const out = result?.output || {};

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-teal-600" />
          <h2 className="font-display text-lg font-extrabold text-ink">AI Bio & Personal Branding Studio</h2>
        </div>
        <p className="text-sm text-mute">
          Generates grounded bios, elevator pitches, and positioning headlines using only your verified profile, skills, and projects.
          Nothing is saved to your live portfolio until you approve it.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-bold text-mute">
            Tone
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink"
            >
              <option value="technical">Technical & Builder-Focused</option>
              <option value="professional">Executive & Professional</option>
              <option value="creative">Creative & Storytelling</option>
              <option value="concise">Crisp & Minimal</option>
            </select>
          </label>
          <label className="block text-xs font-bold text-mute">
            Target Audience
            <input
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink"
            />
          </label>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleGenerate}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Generate Branding Copy
        </button>
      </div>

      {result && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-teal-200 bg-white p-5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-teal-800">Recommended Headline</h3>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleApply('headline')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Apply Headline
              </button>
            </div>
            <p className="text-sm font-semibold text-ink">{out.headline}</p>
          </div>

          <div className="rounded-2xl border border-teal-200 bg-white p-5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-teal-800">Medium Portfolio Bio</h3>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleApply('bio')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Apply Bio
              </button>
            </div>
            <p className="text-sm leading-relaxed text-ink">{out.mediumBio}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h4 className="text-xs font-bold uppercase text-mute">Short Bio</h4>
              <p className="mt-2 text-sm text-ink">{out.shortBio}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h4 className="text-xs font-bold uppercase text-mute">Elevator Pitch</h4>
              <p className="mt-2 text-sm text-ink">{out.elevatorPitch}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h4 className="text-xs font-bold uppercase text-mute">Detailed Story</h4>
            <p className="mt-2 text-sm text-ink whitespace-pre-line">{out.detailedStory}</p>
          </div>
        </div>
      )}
    </div>
  );
}
