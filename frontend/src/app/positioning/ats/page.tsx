'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, FileSearch, FileUp, Sparkles, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { PositioningShell } from '@/modules/positioning/PositioningShell';
import { posClient } from '@/modules/positioning/client';
import { Card } from '@/components/clarity/ui/Card';
import { ProgressBar } from '@/components/clarity/ui/ProgressBar';
import { toUserMessage } from '@/services/clarity';

function AtsInner() {
  const [resumes, setResumes] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [activeReport, setActiveReport] = useState<any>(null);

  const [sourceMode, setSourceMode] = useState<'upload' | 'saved'>('upload');
  const [resumeId, setResumeId] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const [jobId, setJobId] = useState('');
  const [targetRole, setTargetRole] = useState('AI / LLM Engineer');
  const [jdText, setJdText] = useState('');
  const [running, setRunning] = useState(false);

  useEffect(() => {
    Promise.all([posClient.listResumes(), posClient.listJobs(), posClient.listAts()]).then(([r, j, a]) => {
      setResumes(r);
      setJobs(j);
      setReports(a);
      if (a[0]) setActiveReport(a[0]);
      if (r[0]) {
        setResumeId(r[0].id);
        setSourceMode('saved');
      }
    });
  }, []);

  async function handleRun() {
    setRunning(true);
    try {
      let rep: any;
      if (sourceMode === 'upload') {
        if (!file) {
          toast.error('Please choose a PDF or DOCX resume file.');
          setRunning(false);
          return;
        }
        rep = await posClient.uploadAndRunAts(file, targetRole.trim() || undefined, jdText.trim() || undefined);
      } else {
        if (!resumeId) {
          toast.error('Select a saved resume or switch to Upload PDF/DOCX.');
          setRunning(false);
          return;
        }
        rep = await posClient.runAts({
          resumeId,
          jobDescriptionId: jobId || undefined,
          targetRole: targetRole.trim() || undefined,
          jobDescriptionText: !jobId && jdText.trim() ? jdText.trim() : undefined,
        });
      }
      setReports((prev) => [rep, ...prev]);
      setActiveReport(rep);
      toast.success(`ATS scan complete: ${rep.overallScore}/100`);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">ATS Evaluation Engine</h2>
            <p className="text-xs text-mute">
              Upload any PDF/DOCX resume or pick a saved resume, add a target role or Job Description, and run a 4-pillar ATS + Groq AI critique.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-orange-200 bg-orange-50 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSourceMode('upload')}
              className={`rounded-full px-3.5 py-1.5 transition ${sourceMode === 'upload' ? 'bg-orange-500 text-white' : 'text-ink'}`}
            >
              Upload PDF / DOCX
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('saved')}
              className={`rounded-full px-3.5 py-1.5 transition ${sourceMode === 'saved' ? 'bg-orange-500 text-white' : 'text-ink'}`}
            >
              Saved Resume ({resumes.length})
            </button>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {sourceMode === 'upload' ? (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50/50 p-5 text-center text-sm font-semibold text-orange-800 hover:bg-orange-50">
              <FileUp className="h-6 w-6" aria-hidden />
              <span>{file ? `Selected: ${file.name}` : 'Click to upload Resume (PDF or DOCX, max 5 MB)'}</span>
              <input
                type="file"
                accept=".pdf,.docx"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-ink">Select saved resume</label>
              <select
                value={resumeId}
                onChange={(e) => setResumeId(e.target.value)}
                className="w-full rounded-xl border border-orange-200 bg-white px-3.5 py-2.5 text-sm text-ink"
              >
                {resumes.length === 0 && <option value="">No saved resumes yet — switch to Upload PDF/DOCX</option>}
                {resumes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
              </select>
            </div>
          )}

          <div className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink">Target Role</label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. AI / LLM Engineer"
                  className="mt-1 w-full rounded-xl border border-orange-200 px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">Saved JD (optional)</label>
                <select
                  value={jobId}
                  onChange={(e) => setJobId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm text-ink"
                >
                  <option value="">Use pasted JD / Role</option>
                  {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
                </select>
              </div>
            </div>
            {!jobId && (
              <textarea
                rows={3}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Optional: Paste the Job Description here for exact keyword matching…"
                className="w-full rounded-xl border border-orange-200 p-2.5 text-xs text-ink"
              />
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleRun()}
          disabled={running}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-500/20 disabled:opacity-50"
        >
          <FileSearch className="h-4 w-4" aria-hidden /> {running ? 'Running Deep ATS Scan…' : 'Run Deep ATS Scan'}
        </button>
      </Card>

      {activeReport && (
        <div className="space-y-5">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-bold text-ink">
                  ATS Evaluation Report {activeReport.breakdown?.targetRole ? `· ${activeReport.breakdown.targetRole}` : ''}
                </h3>
                <p className="text-xs text-mute">
                  Words: {activeReport.breakdown?.wordCount ?? '—'} · Action Verbs: {activeReport.breakdown?.actionVerbsCount ?? 0} · Quantified Metrics: {activeReport.breakdown?.metricsCount ?? 0}
                </p>
              </div>
              <span className="font-display text-4xl font-extrabold text-orange-600">{activeReport.overallScore}/100</span>
            </div>
            <ProgressBar value={activeReport.overallScore} max={100} label="ATS score" />

            <div className="grid gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-xl border border-orange-100 bg-orange-50/70 p-3">
                <p className="font-bold text-orange-900">Completeness</p>
                <p className="mt-1 font-display text-lg font-extrabold text-ink">{activeReport.breakdown?.completeness}/25</p>
              </div>
              <div className="rounded-xl border border-orange-100 bg-orange-50/70 p-3">
                <p className="font-bold text-orange-900">Formatting</p>
                <p className="mt-1 font-display text-lg font-extrabold text-ink">{activeReport.breakdown?.formatting}/20</p>
              </div>
              <div className="rounded-xl border border-orange-100 bg-orange-50/70 p-3">
                <p className="font-bold text-orange-900">Keywords</p>
                <p className="mt-1 font-display text-lg font-extrabold text-ink">{activeReport.breakdown?.keywords}/35</p>
              </div>
              <div className="rounded-xl border border-orange-100 bg-orange-50/70 p-3">
                <p className="font-bold text-orange-900">Impact &amp; Verbs</p>
                <p className="mt-1 font-display text-lg font-extrabold text-ink">{activeReport.breakdown?.impact ?? 0}/20</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Matched Keywords ({activeReport.breakdown?.matchedKeywords?.length ?? 0})
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(activeReport.breakdown?.matchedKeywords ?? []).map((kw: string) => (
                    <span key={kw} className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">{kw}</span>
                  ))}
                  {(activeReport.breakdown?.matchedKeywords ?? []).length === 0 && <span className="text-xs text-mute">None matched yet</span>}
                </div>
              </div>

              <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                  <AlertTriangle className="h-4 w-4 text-rose-600" /> Missing Keywords ({activeReport.missingKeywords?.length ?? 0})
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(activeReport.missingKeywords ?? []).map((kw: string) => (
                    <span key={kw} className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-900">{kw}</span>
                  ))}
                  {(activeReport.missingKeywords ?? []).length === 0 && <span className="text-xs text-emerald-700">All target keywords covered!</span>}
                </div>
              </div>
            </div>

            {activeReport.formattingWarnings?.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-1">
                <p className="font-bold">Formatting &amp; Parse Warnings</p>
                {activeReport.formattingWarnings.map((w: string, i: number) => <p key={i}>⚠ {w}</p>)}
              </div>
            )}

            <div className="space-y-1 text-xs text-ink">
              <p className="font-bold">Diagnostic Findings</p>
              {activeReport.suggestions.map((s: string, i: number) => <p key={i}>• {s}</p>)}
            </div>

            {activeReport.breakdown?.aiCritique && (
              <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-white p-4 space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-orange-800">
                  <Sparkles className="h-4 w-4" /> AI Recruiter Deep Critique ({activeReport.breakdown.llmMode})
                </p>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink">{activeReport.breakdown.aiCritique}</pre>
              </div>
            )}

            <p className="rounded-xl border border-orange-100 bg-orange-50/50 p-3 text-[11px] text-mute">{activeReport.methodology}</p>
          </Card>

          {reports.length > 1 && (
            <Card className="p-5">
              <h4 className="font-display text-sm font-bold text-ink">ATS Scan History</h4>
              <div className="mt-2 space-y-1.5">
                {reports.map((rep) => (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => setActiveReport(rep)}
                    className="flex w-full items-center justify-between rounded-xl border border-orange-100 px-3.5 py-2 text-left text-xs hover:bg-orange-50"
                  >
                    <span className="font-semibold text-ink">{rep.breakdown?.targetRole || 'Resume Scan'} ({rep.breakdown?.wordCount ?? '—'} words)</span>
                    <span className="font-bold text-orange-700">{rep.overallScore}/100</span>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function AtsPage() {
  return <PositioningShell><AtsInner /></PositioningShell>;
}
