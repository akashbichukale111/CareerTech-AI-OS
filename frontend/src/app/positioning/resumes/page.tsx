'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Check, Download, Eye, EyeOff, FileUp, Plus, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { PositioningShell } from '@/modules/positioning/PositioningShell';
import { getExportUrl, posClient } from '@/modules/positioning/client';
import { Card } from '@/components/clarity/ui/Card';
import { toUserMessage } from '@/services/clarity';

function ResumesInner() {
  const [resumes, setResumes] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [templateId, setTemplateId] = useState('modern-orange');
  const [summary, setSummary] = useState('');
  const [techSkillsText, setTechSkillsText] = useState('');
  const [assistGoal, setAssistGoal] = useState('achievement');
  const [parsedResult, setParsedResult] = useState<any>(null);
  const [uploading, setUploading] = useState(false);

  async function refresh(selectId?: string) {
    const list = await posClient.listResumes();
    setResumes(list);
    const target = selectId ? list.find((r) => r.id === selectId) : list[0];
    if (target) loadIntoEditor(target);
  }

  function loadIntoEditor(r: any) {
    setSelected(r);
    setTemplateId(r.templateId);
    const v = r.versions?.[0];
    setSummary(v?.content?.summary ?? '');
    setTechSkillsText((v?.content?.skills?.technical ?? []).join(', '));
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2) return toast.error('Enter a resume title.');
    try {
      const created = await posClient.createResume({ title: title.trim(), targetRole: targetRole.trim() || undefined, templateId });
      setTitle('');
      setTargetRole('');
      toast.success('Resume created from your shared profile.');
      await refresh(created.id);
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  async function handleSave(asVersion = false) {
    if (!selected) return;
    const v = selected.versions?.[0];
    const nextContent = {
      ...(v?.content ?? {}),
      summary,
      skills: {
        ...(v?.content?.skills ?? {}),
        technical: techSkillsText.split(',').map((s) => s.trim()).filter(Boolean),
      },
    };
    try {
      const updated = await posClient.updateResume(selected.id, {
        templateId,
        sections: v?.sections,
        content: nextContent,
        saveAsVersionLabel: asVersion ? `v${(v?.versionNumber ?? 1) + 1} — Snapshot` : undefined,
      });
      toast.success(asVersion ? 'Saved new resume version.' : 'Resume saved.');
      loadIntoEditor(updated);
      await refresh(updated.id);
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  async function moveSection(idx: number, dir: -1 | 1) {
    if (!selected) return;
    const v = selected.versions?.[0];
    const secs = [...(v?.sections ?? [])];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= secs.length) return;
    [secs[idx], secs[targetIdx]] = [secs[targetIdx], secs[idx]];
    secs.forEach((s, i) => { s.order = i; });
    const updated = await posClient.updateResume(selected.id, { sections: secs });
    loadIntoEditor(updated);
  }

  async function toggleSection(idx: number) {
    if (!selected) return;
    const v = selected.versions?.[0];
    const secs = [...(v?.sections ?? [])];
    secs[idx] = { ...secs[idx], visible: !secs[idx].visible };
    const updated = await posClient.updateResume(selected.id, { sections: secs });
    loadIntoEditor(updated);
  }

  async function handleAssist() {
    if (!selected || summary.trim().length < 5) return toast.error('Write a brief summary first.');
    try {
      const updated = await posClient.assistResume(selected.id, { section: 'summary', text: summary, goal: assistGoal });
      loadIntoEditor(updated);
      toast.info('AI suggestion ready — review and approve or reject below.');
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  async function handleReviewAssist(decision: 'approved' | 'rejected') {
    if (!selected) return;
    const updated = await posClient.reviewAssist(selected.id, decision);
    loadIntoEditor(updated);
    toast.success(decision === 'approved' ? 'AI suggestion applied.' : 'AI suggestion discarded.');
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const res = await posClient.uploadResumeFile(file);
      setParsedResult(res);
      toast.success('Resume parsed! Review extracted details before importing.');
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setUploading(false);
    }
  }

  async function handleImportParsed() {
    if (!parsedResult) return;
    try {
      const res = await posClient.importParsedResume(parsedResult.uploadId);
      setParsedResult({ ...parsedResult, reviewedAndImported: true });
      toast.success(`Imported ${res.skillsImported?.length ?? 0} skill(s) into your shared profile.`);
    } catch (err) {
      toast.error(toUserMessage(err));
    }
  }

  const activeVersion = selected?.versions?.[0];
  const pendingReview = activeVersion?.aiPendingReview;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-ink">Create New Resume</h2>
          <form onSubmit={handleCreate} className="mt-4 space-y-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Resume title (e.g. AI Engineer — 2026)"
              className="w-full rounded-xl border border-orange-200 px-3.5 py-2 text-sm text-ink"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Target role (optional)"
                className="w-full rounded-xl border border-orange-200 px-3.5 py-2 text-sm text-ink"
              />
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full rounded-xl border border-orange-200 bg-white px-3.5 py-2 text-sm text-ink"
              >
                <option value="modern-orange">Modern Orange</option>
                <option value="clean-executive">Clean Executive</option>
                <option value="minimal-ats">Minimal ATS-Safe</option>
              </select>
            </div>
            <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-semibold text-white">
              <Plus className="h-4 w-4" aria-hidden /> Create Resume
            </button>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-ink">Upload &amp; Parse Existing Resume (PDF / DOCX)</h2>
          <p className="mt-1 text-xs text-mute">Max 5 MB. Extracted skills and sections require your review before importing.</p>
          <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50/50 p-5 text-sm font-semibold text-orange-800 hover:bg-orange-50">
            <FileUp className="h-5 w-5" aria-hidden />
            <span>{uploading ? 'Parsing document…' : 'Choose PDF or DOCX file'}</span>
            <input type="file" accept=".pdf,.docx" className="hidden" onChange={(e) => void handleFileUpload(e.target.files?.[0])} />
          </label>
          {parsedResult && (
            <div className="mt-4 rounded-2xl border border-orange-200 bg-white p-4 text-xs space-y-2">
              <p className="font-bold text-ink">Parsed: {parsedResult.originalFilename} ({parsedResult.parseStatus})</p>
              {parsedResult.warnings?.map((w: string, i: number) => (
                <p key={i} className="text-amber-700">⚠ {w}</p>
              ))}
              <p className="text-mute">Detected skills: {(parsedResult.structuredData?.skills ?? []).join(', ') || 'None'}</p>
              {!parsedResult.reviewedAndImported ? (
                <button type="button" onClick={() => void handleImportParsed()} className="rounded-full bg-orange-500 px-4 py-1.5 font-semibold text-white">
                  Approve &amp; Import to Profile
                </button>
              ) : (
                <span className="inline-block font-semibold text-emerald-700">✓ Imported to shared profile</span>
              )}
            </div>
          )}
        </Card>
      </div>

      {resumes.length > 0 && selected && (
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Card className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                aria-label="Select resume"
                value={selected.id}
                onChange={(e) => {
                  const found = resumes.find((r) => r.id === e.target.value);
                  if (found) loadIntoEditor(found);
                }}
                className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm font-bold text-ink"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>{r.title} ({r.versions?.length ?? 1} ver)</option>
                ))}
              </select>

              <div className="flex flex-wrap gap-2">
                <a
                  href={getExportUrl(`/resumes/${selected.id}/export?fmt=pdf`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-orange-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden /> PDF
                </a>
                <a
                  href={getExportUrl(`/resumes/${selected.id}/export?fmt=docx`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-orange-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden /> DOCX
                </a>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-ink">Professional Summary</label>
                <div className="flex items-center gap-2">
                  <select value={assistGoal} onChange={(e) => setAssistGoal(e.target.value)} className="rounded-lg border border-orange-200 px-2 py-1 text-xs">
                    <option value="achievement">Achievement tone</option>
                    <option value="quantify">Quantify impact</option>
                    <option value="grammar">Grammar polish</option>
                    <option value="summary">Role summary</option>
                  </select>
                  <button type="button" onClick={() => void handleAssist()} className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800 hover:bg-orange-200">
                    <Sparkles className="h-3 w-3" aria-hidden /> AI Assist
                  </button>
                </div>
              </div>
              <textarea
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-orange-200 p-3 text-sm text-ink"
              />
              {pendingReview && (
                <div className="mt-2 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs space-y-2">
                  <p className="font-bold text-amber-950">AI Proposal (Requires Your Review)</p>
                  <p className="text-ink">{pendingReview.proposedText}</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => void handleReviewAssist('approved')} className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 font-semibold text-white">
                      <Check className="h-3 w-3" /> Approve &amp; Apply
                    </button>
                    <button type="button" onClick={() => void handleReviewAssist('rejected')} className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 font-semibold text-white">
                      <X className="h-3 w-3" /> Reject
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="text-sm font-semibold text-ink">Technical Skills (comma-separated)</label>
              <input
                type="text"
                value={techSkillsText}
                onChange={(e) => setTechSkillsText(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-orange-200 px-3.5 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <p className="text-sm font-semibold text-ink">Section Order &amp; Visibility</p>
              <div className="mt-2 space-y-1.5">
                {(activeVersion?.sections ?? []).map((sec: any, idx: number) => (
                  <div key={sec.id} className="flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50/40 px-3 py-2 text-xs">
                    <span className={sec.visible ? 'font-semibold text-ink' : 'text-mute line-through'}>{sec.title}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => void moveSection(idx, -1)} aria-label="Move up" className="rounded p-1 hover:bg-orange-100"><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => void moveSection(idx, 1)} aria-label="Move down" className="rounded p-1 hover:bg-orange-100"><ArrowDown className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => void toggleSection(idx)} aria-label="Toggle visibility" className="rounded p-1 hover:bg-orange-100">
                        {sec.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => void handleSave(false)} className="rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-semibold text-white">
                Save Changes
              </button>
              <button type="button" onClick={() => void handleSave(true)} className="rounded-full border border-orange-300 bg-white px-5 py-2.5 text-sm font-semibold text-orange-800">
                Save as New Version
              </button>
            </div>
          </Card>

          <Card className="p-6 print:shadow-none">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-600">Live Preview · {templateId}</p>
            <div className="mt-3 rounded-2xl border border-orange-200 bg-white p-5 space-y-4">
              <div className="border-b border-orange-200 pb-3">
                <h3 className="font-display text-xl font-extrabold text-ink">{activeVersion?.content?.personal?.fullName}</h3>
                <p className="text-xs text-mute">
                  {activeVersion?.content?.personal?.email} {activeVersion?.content?.personal?.location ? `· ${activeVersion.content.personal.location}` : ''}
                </p>
              </div>
              {summary && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-orange-700">Summary</h4>
                  <p className="mt-1 text-xs leading-relaxed text-ink">{summary}</p>
                </div>
              )}
              {techSkillsText && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-orange-700">Skills</h4>
                  <p className="mt-1 text-xs text-ink">{techSkillsText}</p>
                </div>
              )}
              {(activeVersion?.content?.education ?? []).length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-orange-700">Education</h4>
                  {activeVersion.content.education.map((ed: any, i: number) => (
                    <p key={i} className="mt-1 text-xs text-ink">{ed.degree} — {ed.institution} ({ed.year})</p>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function ResumesPage() {
  return (
    <PositioningShell>
      <ResumesInner />
    </PositioningShell>
  );
}
