'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Building, Presentation } from 'lucide-react';
import { growthClient } from '@/modules/founder_growth/client';
import { toUserMessage } from '@/services/clarity';

export default function PitchAndIncubatorsPage() {
  const [catalog, setCatalog] = useState<any>(null);
  const [ideas, setIdeas] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [deck, setDeck] = useState<Record<string, string>>({});

  useEffect(() => {
    Promise.all([growthClient.getCatalog(), growthClient.getDashboard()])
      .then(([c, d]) => {
        setCatalog(c);
        const list = d.ideas || [];
        setIdeas(list);
        if (list[0]) {
          setSelectedId(list[0].id);
          setDeck(list[0].pitchDeck || {});
        }
      })
      .catch(() => undefined);
  }, []);

  const saveDeck = async () => {
    if (!selectedId) return toast.error('Create a startup idea in Venture Lab first.');
    try {
      await growthClient.updateIdea(selectedId, { pitchDeck: deck });
      toast.success('12-Section Pitch Outline saved!');
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Presentation className="h-5 w-5 text-orange-600" />
            <h2 className="font-display text-lg font-extrabold text-ink">12-Section Pitch Deck &amp; Investor Readiness</h2>
          </div>
          {ideas.length > 0 && (
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                const found = ideas.find((i) => i.id === e.target.value);
                setDeck(found?.pitchDeck || {});
              }}
              className="rounded-xl border px-3 py-1.5 text-xs font-bold"
            >
              {ideas.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
            </select>
          )}
        </div>
        <p className="text-xs text-amber-900 bg-amber-50 rounded-xl p-2.5">
          Only record verified evidence or explicitly labeled financial/market assumptions. Never invent traction or valuation.
        </p>

        <div className="grid gap-3 md:grid-cols-2">
          {(catalog?.pitchDeckSections || []).map((sec: string) => (
            <label key={sec} className="text-xs font-bold text-mute">
              {sec}
              <textarea
                rows={2}
                value={deck[sec] || ''}
                onChange={(e) => setDeck({ ...deck, [sec]: e.target.value })}
                placeholder={`Draft ${sec}...`}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-ink"
              />
            </label>
          ))}
        </div>
        <button type="button" onClick={saveDeck} className="rounded-xl bg-gradient-to-r from-violet-700 to-orange-500 px-5 py-2 text-xs font-bold text-white">
          Save Pitch Deck Draft
        </button>
      </section>

      <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <Building className="h-5 w-5 text-violet-700" /> Incubator &amp; Accelerator Discovery
        </h3>
        <div className="grid gap-4 md:grid-cols-3">
          {(catalog?.incubators || []).map((inc: any) => (
            <div key={inc.id} className="rounded-2xl border border-violet-100 bg-violet-50/40 p-4 space-y-1.5">
              <p className="font-bold text-sm text-ink">{inc.name}</p>
              <p className="text-xs font-semibold text-violet-700">{inc.location}</p>
              <p className="text-xs text-mute">{inc.focus}</p>
              <p className="text-xs text-ink"><strong>Eligibility:</strong> {inc.eligibility}</p>
              <p className="text-[11px] text-amber-900">{inc.officialSource}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
