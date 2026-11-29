'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, GitCompare, Loader2, Sparkles } from 'lucide-react';
import { schoolClient } from '@/modules/school_career/client';
import { toUserMessage } from '@/services/clarity';

export default function StreamClarityPage() {
  const [catalog, setCatalog] = useState<any>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>(['science-pcm', 'commerce']);
  const [subjects, setSubjects] = useState('Mathematics, Physics, Economics');
  const [interests, setInterests] = useState('Problem Solving, Technology, Business');
  const [preference, setPreference] = useState('Hands-on + Analytical');
  const [report, setReport] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    schoolClient.getCatalog().then(setCatalog).catch((e) => toast.error(toUserMessage(e)));
  }, []);

  const toggleStream = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : [...prev.slice(1), id],
    );
  };

  const handleGenerate = async () => {
    setBusy(true);
    try {
      const res = await schoolClient.generateStreamGuidance({
        favoriteSubjects: subjects.split(',').map((s) => s.trim()).filter(Boolean),
        interests: interests.split(',').map((s) => s.trim()).filter(Boolean),
        learningPreference: preference,
      });
      setReport(res);
      toast.success('Explainable Stream Clarity Report generated!');
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const streams = (catalog?.streams || []).filter((s: any) => selectedIds.includes(s.id));

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-r from-indigo-700 to-violet-600 p-6 text-white shadow-lg">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
          <GitCompare className="h-3.5 w-3.5" /> Grades 8–10 · Stream Comparison Lab
        </span>
        <h2 className="mt-2 font-display text-2xl font-extrabold">Compare Academic &amp; Vocational Streams</h2>
        <p className="mt-1 text-sm text-indigo-100">
          Select up to 3 streams below to compare subjects, degrees, and careers side-by-side. Recommendations never rely on marks alone.
        </p>
      </section>

      {/* Stream Selector Chips */}
      <div className="flex flex-wrap gap-2">
        {(catalog?.streams || []).map((st: any) => (
          <button
            key={st.id}
            type="button"
            onClick={() => toggleStream(st.id)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              selectedIds.includes(st.id)
                ? 'bg-violet-700 text-white shadow-sm'
                : 'border border-violet-200 bg-white text-ink hover:bg-violet-50'
            }`}
          >
            {st.name}
          </button>
        ))}
      </div>

      {/* Comparison Cards */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {streams.map((st: any) => (
          <article key={st.id} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-3">
            <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700">{st.category}</span>
            <h3 className="font-display text-lg font-extrabold text-ink">{st.name}</h3>
            <p className="text-xs text-mute">{st.learningRequirements}</p>
            <div>
              <p className="text-[11px] font-bold uppercase text-mute">Core Subjects</p>
              <p className="mt-1 text-xs font-semibold text-ink">{st.subjects.join(' · ')}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase text-mute">Related Degrees</p>
              <p className="mt-1 text-xs text-ink">{st.relatedDegrees.join(', ')}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase text-mute">Possible Careers</p>
              <p className="mt-1 text-xs text-violet-800 font-semibold">{st.possibleCareers.join(', ')}</p>
            </div>
            <p className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-900">{st.verificationNote}</p>
          </article>
        ))}
      </div>

      {/* Subject-to-Career Mapper */}
      <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <h3 className="font-display text-lg font-extrabold text-ink">Subject-to-Career Mapper</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(catalog?.subjectCareerMap || []).map((row: any) => (
            <div key={row.subject} className="rounded-2xl bg-violet-50/50 p-4 space-y-1">
              <p className="font-bold text-sm text-violet-900">{row.subject}</p>
              <p className="text-xs text-mute"><strong>Streams:</strong> {row.streams.join(', ')}</p>
              <p className="text-xs text-mute"><strong>Degrees:</strong> {row.degrees.join(', ')}</p>
              <p className="text-xs text-ink"><strong>Careers:</strong> {row.careers.join(', ')}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Explainable Stream Guidance Generator */}
      <section className="rounded-3xl border border-violet-200 bg-white p-6 shadow-xs space-y-4">
        <h3 className="font-display text-lg font-extrabold text-ink">Generate Explainable Stream Clarity Report</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <input value={subjects} onChange={(e) => setSubjects(e.target.value)} placeholder="Favorite subjects" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="Interests" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input value={preference} onChange={(e) => setPreference(e.target.value)} placeholder="Learning preference" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleGenerate}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Generate Stream Guidance Report
        </button>

        {report && (
          <div className="mt-4 rounded-2xl bg-violet-50/70 p-5 space-y-3">
            <p className="font-bold text-violet-900">{report.title}</p>
            <p className="text-xs text-ink">{report.reasoning}</p>
            <p className="text-xs font-semibold text-mute">Evidence Used: {(report.evidenceUsed || []).join(' | ')}</p>
            <div className="space-y-2">
              {(report.recommendations || []).map((rec: any) => (
                <div key={rec.streamId} className="rounded-xl bg-white p-3 text-xs border border-violet-200">
                  <div className="flex items-center justify-between font-bold text-ink">
                    <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-violet-600" /> {rec.streamName}</span>
                    <span className="text-violet-700">{rec.matchSignal}</span>
                  </div>
                  <p className="mt-1 text-mute">{rec.why}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
