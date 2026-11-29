'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FolderGit2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { visClient } from '@/modules/visibility/client';
import { toUserMessage } from '@/services/clarity';

export default function ProjectsShowcasePage() {
  const [portfolio, setPortfolio] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [story, setStory] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    title: '',
    shortDescription: '',
    problemStatement: '',
    solution: '',
    technologies: '',
    userRole: '',
    results: '',
    githubUrl: '',
    demoUrl: '',
    featured: true,
  });

  const load = async () => {
    try {
      const res = await visClient.getPortfolio();
      setPortfolio(res.portfolio);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setBusy(true);
    try {
      await visClient.addProject({
        ...form,
        technologies: form.technologies
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setForm({
        title: '',
        shortDescription: '',
        problemStatement: '',
        solution: '',
        technologies: '',
        userRole: '',
        results: '',
        githubUrl: '',
        demoUrl: '',
        featured: true,
      });
      await load();
      toast.success('Project added to your portfolio!');
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleStory = async (proj: any) => {
    setBusy(true);
    try {
      const res = await visClient.generateProjectStory({
        projectTitle: proj.title || proj.name,
        shortDescription: proj.shortDescription || '',
        technologies: proj.technologies || proj.techStack || [],
        results: proj.results || proj.impact || '',
      });
      setStory({ name: proj.title || proj.name, ...res });
      toast.success('AI project case study generated!');
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="h-48 animate-pulse rounded-3xl bg-white" />;

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <FolderGit2 className="h-5 w-5 text-teal-600" />
          <h2 className="font-display text-lg font-extrabold text-ink">Add Project to Showcase</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Project Name"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={form.userRole}
            onChange={(e) => setForm({ ...form, userRole: e.target.value })}
            placeholder="Your Role (e.g. Lead Backend Engineer)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <textarea
          rows={2}
          value={form.shortDescription}
          onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
          placeholder="Short description of what the project does"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            value={form.problemStatement}
            onChange={(e) => setForm({ ...form, problemStatement: e.target.value })}
            placeholder="Problem Statement"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={form.solution}
            onChange={(e) => setForm({ ...form, solution: e.target.value })}
            placeholder="Solution Built"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            value={form.technologies}
            onChange={(e) => setForm({ ...form, technologies: e.target.value })}
            placeholder="Tech Stack (comma separated)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={form.githubUrl}
            onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
            placeholder="GitHub URL"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={form.demoUrl}
            onChange={(e) => setForm({ ...form, demoUrl: e.target.value })}
            placeholder="Live Demo URL"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <input
          value={form.results}
          onChange={(e) => setForm({ ...form, results: e.target.value })}
          placeholder="Measurable Impact (only real metrics you achieved)"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />

        <button
          type="submit"
          disabled={busy || !portfolio}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> Save Project
        </button>
        {!portfolio && <p className="text-xs text-amber-700">Create your portfolio in Builder first.</p>}
      </form>

      {story && (
        <div className="rounded-3xl border border-teal-400 bg-teal-50/70 p-6 space-y-3">
          <h3 className="font-display text-base font-extrabold text-teal-900">AI Case Study — {story.name}</h3>
          <p className="text-sm text-ink"><strong>Summary:</strong> {story.summary}</p>
          <p className="text-sm text-ink"><strong>Problem:</strong> {story.problemStatement}</p>
          <p className="text-sm text-ink"><strong>Architecture:</strong> {story.architectureExplanation}</p>
          <ul className="list-disc pl-5 text-sm text-ink">
            {(story.resumeBullets || []).map((b: string, i: number) => <li key={i}>{b}</li>)}
          </ul>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {(portfolio?.projects || []).map((p: any) => (
          <div key={p.id} className="rounded-2xl border border-teal-900/10 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-ink">{p.title || p.name}</h3>
                {(p.userRole || p.role) && <p className="text-xs text-mute">{p.userRole || p.role}</p>}
              </div>
              <button
                type="button"
                onClick={async () => {
                  await visClient.deleteProject(p.id);
                  await load();
                  toast.success('Project deleted');
                }}
                className="rounded-lg p-1.5 text-mute hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-ink/85">{p.shortDescription}</p>
            <div className="flex flex-wrap gap-1.5">
              {(p.technologies || p.techStack || []).map((t: string) => (
                <span key={t} className="rounded-lg bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800">{t}</span>
              ))}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStory(p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-500/30 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100"
            >
              <Sparkles className="h-3.5 w-3.5" /> Generate AI Case Study
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
