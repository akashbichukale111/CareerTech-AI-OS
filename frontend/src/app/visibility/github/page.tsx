'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { GitBranch, Loader2, Star } from 'lucide-react';
import { visClient } from '@/modules/visibility/client';
import { toUserMessage } from '@/services/clarity';

export default function GitHubInsightsPage() {
  const [repos, setRepos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [repoUrl, setRepoUrl] = useState('');
  const [manualFallback, setManualFallback] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState('');
  const [addToPortfolio, setAddToPortfolio] = useState(true);

  const load = async () => {
    try {
      const res = await visClient.listGithubRepos();
      setRepos(res);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl.trim()) return;
    setBusy(true);
    try {
      const res = await visClient.importGithubRepo({
        repoUrl: repoUrl.trim(),
        manualFallback,
        name: name || undefined,
        description: description || undefined,
        language: language || undefined,
        addToPortfolio,
      });
      if (res.warning) {
        toast.info(res.warning);
      } else {
        toast.success(`Imported ${res.repo?.fullName || 'repository'}!`);
      }
      setRepoUrl('');
      setName('');
      setDescription('');
      setLanguage('');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleImport} className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <GitBranch className="h-5 w-5 text-teal-600" />
          <h2 className="font-display text-lg font-extrabold text-ink">Import Public GitHub Repository</h2>
        </div>
        <p className="text-sm text-mute">
          Paste a public GitHub URL (`https://github.com/owner/repo` or `owner/repo`). If GitHub is unreachable or rate-limited,
          enable manual fallback to preserve the repository metadata accurately.
        </p>

        <input
          required
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          placeholder="https://github.com/owner/repository"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />

        <div className="flex flex-wrap gap-4 text-xs font-semibold text-ink">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={addToPortfolio} onChange={(e) => setAddToPortfolio(e.target.checked)} />
            Also add to Portfolio Project Showcase
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={manualFallback} onChange={(e) => setManualFallback(e.target.checked)} />
            Use manual metadata fallback
          </label>
        </div>

        {manualFallback && (
          <div className="grid gap-3 sm:grid-cols-3 rounded-2xl bg-slate-50 p-4">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Repo Name" className="rounded-xl border px-3 py-2 text-sm bg-white" />
            <input value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Primary Language" className="rounded-xl border px-3 py-2 text-sm bg-white" />
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short Description" className="rounded-xl border px-3 py-2 text-sm bg-white" />
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Import Repository
        </button>
      </form>

      {loading ? (
        <div className="h-32 animate-pulse rounded-3xl bg-white" />
      ) : repos.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-teal-300 bg-white p-8 text-center text-sm text-mute">
          No GitHub repositories imported yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {repos.map((r) => (
            <div key={r.id} className="rounded-2xl border border-teal-900/10 bg-white p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <a href={r.repoUrl} target="_blank" rel="noreferrer" className="font-bold text-teal-700 hover:underline">
                  {r.fullName}
                </a>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-mute">
                  <Star className="h-3.5 w-3.5 text-amber-500" /> {r.stars}
                </span>
              </div>
              <p className="text-sm text-ink/85">{r.description || 'No description'}</p>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {r.primaryLanguage && <span className="rounded-lg bg-teal-50 px-2 py-0.5 font-semibold text-teal-800">{r.primaryLanguage}</span>}
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-slate-600">{r.sourceMode}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
