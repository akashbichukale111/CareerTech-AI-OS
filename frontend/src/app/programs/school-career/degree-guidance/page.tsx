'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Award, GraduationCap, Info, Search } from 'lucide-react';
import { schoolClient } from '@/modules/school_career/client';
import { toUserMessage } from '@/services/clarity';

export default function DegreeGuidancePage() {
  const [catalog, setCatalog] = useState<any>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    schoolClient.getCatalog().then(setCatalog).catch((e) => toast.error(toUserMessage(e)));
  }, []);

  const degrees = (catalog?.degrees || []).filter((d: any) =>
    `${d.name} ${d.relatedCareers.join(' ')} ${d.skills.join(' ')}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-r from-purple-700 to-fuchsia-600 p-6 text-white shadow-lg">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
          <GraduationCap className="h-3.5 w-3.5" /> Grades 11–12 · Degree &amp; Higher Education Explorer
        </span>
        <h2 className="mt-2 font-display text-2xl font-extrabold">Explore Degrees, Eligibility &amp; Scholarships</h2>
        <p className="mt-1 text-sm text-purple-100">
          Transparent higher-education guidance. Current-year cutoffs, exam dates, and scholarship deadlines are always labeled for official verification.
        </p>
      </section>

      <div className="relative">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-mute" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search degrees, skills, or careers (e.g. B.Tech, Design, Law, Data Science)..."
          className="w-full rounded-2xl border border-violet-200 bg-white py-2.5 pl-10 pr-4 text-sm"
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {degrees.map((d: any) => (
          <article key={d.id} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-lg font-extrabold text-ink">{d.name}</h3>
              <span className="rounded-full bg-violet-100 px-3 py-0.5 text-xs font-bold text-violet-800">{d.duration}</span>
            </div>
            <p className="text-xs text-ink"><strong>Subjects:</strong> {d.subjectRequirements}</p>
            <p className="text-xs text-mute"><strong>Eligibility:</strong> {d.eligibility}</p>
            <p className="text-xs text-ink"><strong>Entrance Exams:</strong> {d.entranceExams.join(' · ')}</p>
            <p className="text-xs text-violet-800 font-semibold"><strong>Careers:</strong> {d.relatedCareers.join(', ')}</p>
            <p className="text-xs text-mute"><strong>Higher Education:</strong> {d.higherEducation.join(', ')}</p>
            <div className="flex flex-wrap gap-1.5">
              {d.skills.map((s: string) => (
                <span key={s} className="rounded-lg bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-800">{s}</span>
              ))}
            </div>
            <p className="flex items-start gap-1.5 rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-900">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {d.verificationStatus}
            </p>
          </article>
        ))}
      </div>

      <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <Award className="h-5 w-5 text-violet-600" /> Scholarship Finder (Official Verification Required)
        </h3>
        <div className="grid gap-4 md:grid-cols-3">
          {(catalog?.scholarships || []).map((sc: any) => (
            <div key={sc.id} className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 space-y-1.5">
              <p className="font-bold text-sm text-ink">{sc.name}</p>
              <p className="text-xs font-semibold text-violet-700">{sc.stage}</p>
              <p className="text-xs text-mute">{sc.focus}</p>
              <p className="text-[11px] text-amber-900">{sc.officialSource}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
