'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Plus, Rocket } from 'lucide-react';
import { growthClient } from '@/modules/founder_growth/client';
import { GOAL_LABELS } from '@/modules/founder_growth/routes';
import { toUserMessage } from '@/services/clarity';

export default function GrowthDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [cat, setCat] = useState('Professional');
  const [curRole, setCurRole] = useState('Senior Engineer');
  const [curInd, setCurInd] = useState('Software / SaaS');
  const [expYears, setExpYears] = useState(5);
  const [targetRole, setTargetRole] = useState('Product Management');
  const [skills, setSkills] = useState('Python, Roadmapping, SQL / Analytics');
  const [goals, setGoals] = useState<string[]>(['career_transition', 'leadership']);
  const [startupStage, setStartupStage] = useState('Exploring');

  const [goalTitle, setGoalTitle] = useState('');
  const [goalHorizon, setGoalHorizon] = useState('short_term');

  const load = async () => {
    try {
      const res = await growthClient.getDashboard();
      setData(res);
      if (res.profile) {
        setCat(res.profile.userCategory || 'Professional');
        setCurRole(res.profile.currentRole || '');
        setCurInd(res.profile.currentIndustry || '');
        setExpYears(res.profile.yearsExperience ?? 3);
        setTargetRole(res.profile.targetRole || '');
        setSkills((res.profile.skills || []).join(', '));
        setGoals(res.profile.selectedGoals || []);
        setStartupStage(res.profile.startupStage || 'Exploring');
      }
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleGoal = (g: string) => {
    setGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await growthClient.saveProfile({
        userCategory: cat,
        currentRole: curRole,
        currentIndustry: curInd,
        yearsExperience: Number(expYears),
        targetRole,
        skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
        selectedGoals: goals,
        startupStage,
      });
      toast.success('Growth Profile & Goals saved!');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-56 animate-pulse rounded-3xl bg-white" />;

  const activeGoals = new Set(data?.profile?.selectedGoals || goals);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-r from-violet-800 to-orange-500 p-6 text-white shadow-lg sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-orange-100">{data?.profile?.userCategory || 'Professional / Founder'} Hub</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
          Welcome, {data?.user?.displayName || 'Leader'}!
        </h2>
        <p className="mt-1 text-sm text-violet-100">
          Your workspace adapts to your selected goals—Career Transition, Leadership, Professional Growth, or Venture Building.
        </p>
      </section>

      {/* Onboarding & Goal Selector */}
      <form onSubmit={saveProfile} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Rocket className="h-5 w-5 text-orange-600" />
          <h3 className="font-display text-lg font-extrabold text-ink">Onboarding &amp; Goal Selection</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <label className="text-xs font-bold text-mute">
            Category
            <select value={cat} onChange={(e) => setCat(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink">
              <option>Professional</option>
              <option>CXO</option>
              <option>Founder</option>
            </select>
          </label>
          <label className="text-xs font-bold text-mute">
            Current Role
            <input value={curRole} onChange={(e) => setCurRole(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs font-bold text-mute">
            Years Experience
            <input type="number" min={0} max={50} value={expYears} onChange={(e) => setExpYears(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs font-bold text-mute">
            Target Role / Focus
            <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
        </div>

        <label className="block text-xs font-bold text-mute">
          Core Skills (comma separated)
          <input value={skills} onChange={(e) => setSkills(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
        </label>

        <div>
          <p className="text-xs font-bold text-mute mb-2">Select Your Active Goals (Personalizes Your Workspaces)</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(GOAL_LABELS).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => toggleGoal(k)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  goals.includes(k) ? 'bg-violet-700 text-white' : 'border border-violet-200 bg-white text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" disabled={saving} className="rounded-xl bg-gradient-to-r from-violet-700 to-orange-500 px-6 py-2.5 text-xs font-bold text-white">
          {saving ? 'Saving...' : 'Save Growth Profile'}
        </button>
      </form>

      {/* Personalized Workspace Shortcuts */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(activeGoals.has('career_transition') || activeGoals.has('professional_growth')) && (
          <Link href="/programs/professional-founder-growth/transition" className="rounded-2xl border border-violet-200 bg-white p-5 hover:border-orange-400">
            <p className="font-bold text-ink">Career Transition Workspace →</p>
            <p className="mt-1 text-xs text-mute">Transferable skills &amp; explainable transition roadmap.</p>
          </Link>
        )}
        {activeGoals.has('leadership') && (
          <Link href="/programs/professional-founder-growth/leadership" className="rounded-2xl border border-violet-200 bg-white p-5 hover:border-orange-400">
            <p className="font-bold text-ink">Leadership Simulation Lab →</p>
            <p className="mt-1 text-xs text-mute">Conflict, uncertainty &amp; executive delegation scenarios.</p>
          </Link>
        )}
        {(activeGoals.has('founder_clarity') || activeGoals.has('venture_development')) && (
          <Link href="/programs/professional-founder-growth/venture-lab" className="rounded-2xl border border-orange-200 bg-white p-5 hover:border-orange-400">
            <p className="font-bold text-ink">Founder Venture Lab →</p>
            <p className="mt-1 text-xs text-mute">Startup ideas, Business Model Canvas, MVP &amp; Pitch Deck.</p>
          </Link>
        )}
      </div>

      {/* Professional Growth Goals */}
      <section className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <h3 className="font-display text-lg font-extrabold text-ink">Growth Goals &amp; Milestones</h3>
        <div className="flex flex-wrap gap-2">
          <select value={goalHorizon} onChange={(e) => setGoalHorizon(e.target.value)} className="rounded-xl border px-3 py-2 text-xs">
            <option value="short_term">Short-Term (0–3m)</option>
            <option value="medium_term">Medium-Term (3–12m)</option>
            <option value="long_term">Long-Term (1–3y)</option>
          </select>
          <input value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} placeholder="Add a measurable growth goal..." className="flex-1 rounded-xl border px-3 py-2 text-xs" />
          <button
            type="button"
            onClick={async () => {
              if (!goalTitle.trim()) return;
              try {
                await growthClient.createGoal({ horizon: goalHorizon, title: goalTitle.trim() });
                setGoalTitle('');
                toast.success('Goal added');
                await load();
              } catch (err) {
                toast.error(toUserMessage(err));
              }
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Goal
          </button>
        </div>

        <ul className="space-y-2">
          {(data?.goals || []).map((g: any) => (
            <li key={g.id} className="flex items-center justify-between rounded-xl bg-violet-50/50 px-4 py-2.5 text-xs">
              <span className="flex items-center gap-2 font-semibold text-ink">
                <CheckCircle2 className="h-4 w-4 text-violet-600" /> {g.title}
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-violet-700">{g.horizon.replace('_', ' ')}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
