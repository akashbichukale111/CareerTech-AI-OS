'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Check, ExternalLink, Eye, EyeOff, Globe, Loader2, Save } from 'lucide-react';
import { visClient } from '@/modules/visibility/client';
import { PortfolioRenderer, type PortfolioData } from '@/modules/visibility/PortfolioRenderer';
import { toUserMessage } from '@/services/clarity';

const STEPS = [
  '1. Personal Info',
  '2. Identity',
  '3. Skills',
  '4. Projects',
  '5. Exp & Edu',
  '6. Achievements & Social',
  '7. Theme & Publish',
];

const IDENTITIES = [
  'Student',
  'Fresher',
  'Software Developer',
  'AI / ML Engineer',
  'Data Scientist',
  'Data Analyst',
  'Product Manager',
  'Designer',
  'Entrepreneur',
  'Working Professional',
  'Other',
];

const THEME_OPTIONS = [
  { id: 'minimal', label: 'Minimalist Clean' },
  { id: 'modern-dev', label: 'Modern Developer (Dark)' },
  { id: 'ai-engineer', label: 'AI / Tech Engineer' },
  { id: 'data-scientist', label: 'Data & Analytics' },
  { id: 'creative', label: 'Creative & Designer' },
  { id: 'executive', label: 'Executive & Consultant' },
];

export default function PortfolioBuilderPage() {
  const [portfolio, setPortfolio] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(0);
  const [showPreview, setShowPreview] = useState(true);

  const [form, setForm] = useState({
    username: '',
    title: '',
    headline: '',
    professionalIdentity: 'Software Developer',
    location: '',
    email: '',
    showEmail: false,
    publicConsent: true,
    aboutMe: '',
    careerObjective: '',
    themeId: 'modern-dev',
    sectionsOrder: ['about', 'skills', 'projects', 'experience', 'education', 'achievements', 'contact'],
    hiddenSections: [] as string[],
  });

  // Sub-item inputs
  const [skillName, setSkillName] = useState('');
  const [skillCategory, setSkillCategory] = useState('Technical');
  const [expCompany, setExpCompany] = useState('');
  const [expRole, setExpRole] = useState('');
  const [expDates, setExpDates] = useState('');
  const [eduInst, setEduInst] = useState('');
  const [eduDegree, setEduDegree] = useState('');
  const [eduYear, setEduYear] = useState('');
  const [achTitle, setAchTitle] = useState('');
  const [achIssuer, setAchIssuer] = useState('');
  const [socialPlatform, setSocialPlatform] = useState('github');
  const [socialUrl, setSocialUrl] = useState('');

  const syncFromPortfolio = (p: any) => {
    setPortfolio(p);
    if (!p) return;
    setForm({
      username: p.username || '',
      title: p.title || '',
      headline: p.headline || '',
      professionalIdentity: p.professionalIdentity || 'Software Developer',
      location: p.location || '',
      email: p.email || '',
      showEmail: Boolean(p.showEmail),
      publicConsent: p.publicConsent ?? true,
      aboutMe: p.aboutMe || '',
      careerObjective: p.careerObjective || '',
      themeId: p.themeId || 'modern-dev',
      sectionsOrder: p.sectionsOrder?.length ? p.sectionsOrder : ['about', 'skills', 'projects', 'experience', 'education', 'achievements', 'contact'],
      hiddenSections: p.hiddenSections || [],
    });
  };

  const load = async () => {
    try {
      const res = await visClient.getPortfolio();
      syncFromPortfolio(res.portfolio);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = portfolio
        ? await visClient.updatePortfolio({
            username: form.username || undefined,
            title: form.title || undefined,
            headline: form.headline,
            aboutMe: form.aboutMe,
            careerObjective: form.careerObjective,
            professionalIdentity: form.professionalIdentity,
            location: form.location,
            showEmail: form.showEmail,
            publicConsent: form.publicConsent,
            themeId: form.themeId,
            sectionsOrder: form.sectionsOrder,
          })
        : await visClient.createPortfolio({
            username: form.username,
            title: form.title || undefined,
            professionalIdentity: form.professionalIdentity,
            themeId: form.themeId,
          });
      syncFromPortfolio(updated);
      toast.success(portfolio ? 'Portfolio saved!' : 'Portfolio created and hydrated from your profile!');
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!portfolio) return toast.error('Create and save your portfolio first.');
    setSaving(true);
    try {
      const updated =
        portfolio.status === 'published'
          ? await visClient.unpublishPortfolio()
          : await visClient.publishPortfolio();
      syncFromPortfolio(updated);
      toast.success(updated.status === 'published' ? 'Portfolio is now LIVE!' : 'Portfolio unpublished to Draft.');
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...form.sectionsOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setForm((f) => ({ ...f, sectionsOrder: next }));
  };

  const toggleHideSection = (sec: string) => {
    setForm((f) => ({
      ...f,
      hiddenSections: f.hiddenSections.includes(sec)
        ? f.hiddenSections.filter((s) => s !== sec)
        : [...f.hiddenSections, sec],
    }));
  };

  if (loading) return <div className="h-64 animate-pulse rounded-3xl bg-white" />;

  const previewData: PortfolioData = {
    ...(portfolio || {}),
    ...form,
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-900/10 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {STEPS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(i)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                step === i ? 'bg-teal-600 text-white' : 'bg-teal-50 text-teal-800 hover:bg-teal-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="rounded-xl border border-teal-900/10 px-3 py-2 text-xs font-bold text-ink hover:bg-teal-50"
          >
            {showPreview ? 'Hide Preview' : 'Show Preview'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {portfolio ? 'Save Changes' : 'Create Portfolio'}
          </button>
          {portfolio && (
            <button
              type="button"
              disabled={saving}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Globe className="h-3.5 w-3.5" />
              {portfolio.status === 'published' ? 'Unpublish' : 'Publish'}
            </button>
          )}
        </div>
      </div>

      {!portfolio && (
        <div className="rounded-2xl border border-teal-300 bg-teal-50 p-4 text-sm text-teal-900">
          Your portfolio will automatically hydrate your verified name, skills, and career clarity target role when you click{' '}
          <strong>Create Portfolio</strong>.
        </div>
      )}

      <div className={`grid gap-6 ${showPreview ? 'xl:grid-cols-[1fr_1.05fr]' : 'grid-cols-1'}`}>
        {/* Editor Panel */}
        <div className="rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs space-y-5">
          {step === 0 && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-extrabold text-ink">Step 1 — Personal Information</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-bold text-mute">
                  Public Username (URL slug)
                  <input
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="e.g. akash-dev"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink"
                  />
                </label>
                <label className="block text-xs font-bold text-mute">
                  Full Name / Portfolio Title
                  <input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Your verified full name"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink"
                  />
                </label>
              </div>
              <label className="block text-xs font-bold text-mute">
                Professional Headline
                <input
                  value={form.headline}
                  onChange={(e) => setForm({ ...form, headline: e.target.value })}
                  placeholder="Full-Stack AI Engineer building scalable web systems"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink"
                />
              </label>
              <label className="block text-xs font-bold text-mute">
                Location (optional)
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Pune, India"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink"
                />
              </label>
              <label className="block text-xs font-bold text-mute">
                About Me / Bio
                <textarea
                  rows={4}
                  value={form.aboutMe}
                  onChange={(e) => setForm({ ...form, aboutMe: e.target.value })}
                  placeholder="Tell recruiters and collaborators what you build and care about..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink"
                />
              </label>
              <label className="block text-xs font-bold text-mute">
                Career Objective
                <input
                  value={form.careerObjective}
                  onChange={(e) => setForm({ ...form, careerObjective: e.target.value })}
                  placeholder="Seeking impactful roles in AI Engineering & Full-Stack systems"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink"
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={form.showEmail}
                  onChange={(e) => setForm({ ...form, showEmail: e.target.checked })}
                />
                Show my contact email on public portfolio ({form.email || 'from account'})
              </label>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-extrabold text-ink">Step 2 — Professional Identity</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {IDENTITIES.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setForm({ ...form, professionalIdentity: id })}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold text-left transition ${
                      form.professionalIdentity === id
                        ? 'border-teal-600 bg-teal-50 text-teal-800'
                        : 'border-slate-200 text-ink hover:bg-slate-50'
                    }`}
                  >
                    {id}
                  </button>
                ))}
              </div>
              <label className="block text-xs font-bold text-mute">
                Custom Professional Title (optional)
                <input
                  value={form.professionalIdentity}
                  onChange={(e) => setForm({ ...form, professionalIdentity: e.target.value })}
                  placeholder="e.g. Applied LLM Systems Engineer"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-ink"
                />
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-extrabold text-ink">Step 3 — Skills Showcase</h3>
              {!portfolio ? (
                <p className="text-sm text-mute">Save/create your portfolio first to manage skills.</p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={skillName}
                      onChange={(e) => setSkillName(e.target.value)}
                      placeholder="Skill name (e.g. FastAPI)"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <select
                      value={skillCategory}
                      onChange={(e) => setSkillCategory(e.target.value)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <option>Technical</option>
                      <option>Languages</option>
                      <option>Frameworks</option>
                      <option>Tools</option>
                      <option>Domain</option>
                      <option>Soft Skills</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!skillName.trim()) return;
                        try {
                          await visClient.addSkill({ name: skillName.trim(), category: skillCategory });
                          setSkillName('');
                          await load();
                          toast.success('Skill added');
                        } catch (err) {
                          toast.error(toUserMessage(err));
                        }
                      }}
                      className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(portfolio.skills || []).map((s: any) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800"
                      >
                        {s.name} ({s.category})
                        <button
                          type="button"
                          onClick={async () => {
                            await visClient.deleteSkill(s.id);
                            await load();
                          }}
                          className="text-teal-600 hover:text-red-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-extrabold text-ink">Step 4 — Project Showcase</h3>
              <p className="text-sm text-mute">
                You currently have <strong>{portfolio?.projects?.length ?? 0}</strong> projects. Manage full project cards and
                generate AI case studies in Project Showcase.
              </p>
              <Link
                href="/visibility/projects"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white"
              >
                Open Project Showcase Manager →
              </Link>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <h3 className="font-display text-lg font-extrabold text-ink">Step 5 — Experience & Education</h3>
              {!portfolio ? (
                <p className="text-sm text-mute">Create your portfolio first to add experience and education.</p>
              ) : (
                <>
                  <div className="space-y-2 rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-mute">Add Experience</p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input value={expCompany} onChange={(e) => setExpCompany(e.target.value)} placeholder="Company" className="rounded-xl border px-3 py-2 text-sm bg-white" />
                      <input value={expRole} onChange={(e) => setExpRole(e.target.value)} placeholder="Role" className="rounded-xl border px-3 py-2 text-sm bg-white" />
                      <input value={expDates} onChange={(e) => setExpDates(e.target.value)} placeholder="2024 – Present" className="rounded-xl border px-3 py-2 text-sm bg-white" />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!expCompany || !expRole) return;
                        try {
                          await visClient.addExperience({ organization: expCompany, role: expRole, duration: expDates });
                          setExpCompany(''); setExpRole(''); setExpDates('');
                          await load();
                          toast.success('Experience added');
                        } catch (err) {
                          toast.error(toUserMessage(err));
                        }
                      }}
                      className="rounded-xl bg-teal-600 px-4 py-1.5 text-xs font-bold text-white"
                    >
                      Add Experience
                    </button>
                  </div>

                  <div className="space-y-2 rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-mute">Add Education</p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input value={eduInst} onChange={(e) => setEduInst(e.target.value)} placeholder="Institution" className="rounded-xl border px-3 py-2 text-sm bg-white" />
                      <input value={eduDegree} onChange={(e) => setEduDegree(e.target.value)} placeholder="Degree" className="rounded-xl border px-3 py-2 text-sm bg-white" />
                      <input value={eduYear} onChange={(e) => setEduYear(e.target.value)} placeholder="2026" className="rounded-xl border px-3 py-2 text-sm bg-white" />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!eduInst || !eduDegree) return;
                        try {
                          await visClient.addEducation({ institution: eduInst, degree: eduDegree, year: eduYear });
                          setEduInst(''); setEduDegree(''); setEduYear('');
                          await load();
                          toast.success('Education added');
                        } catch (err) {
                          toast.error(toUserMessage(err));
                        }
                      }}
                      className="rounded-xl bg-teal-600 px-4 py-1.5 text-xs font-bold text-white"
                    >
                      Add Education
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <h3 className="font-display text-lg font-extrabold text-ink">Step 6 — Achievements & Social Links</h3>
              {!portfolio ? (
                <p className="text-sm text-mute">Create your portfolio first to add achievements & links.</p>
              ) : (
                <>
                  <div className="space-y-2 rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-mute">Add Achievement / Certification</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input value={achTitle} onChange={(e) => setAchTitle(e.target.value)} placeholder="Title" className="rounded-xl border px-3 py-2 text-sm bg-white" />
                      <input value={achIssuer} onChange={(e) => setAchIssuer(e.target.value)} placeholder="Issuer" className="rounded-xl border px-3 py-2 text-sm bg-white" />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!achTitle) return;
                        await visClient.addAchievement({ title: achTitle, issuer: achIssuer });
                        setAchTitle(''); setAchIssuer('');
                        await load();
                        toast.success('Achievement added');
                      }}
                      className="rounded-xl bg-teal-600 px-4 py-1.5 text-xs font-bold text-white"
                    >
                      Add Achievement
                    </button>
                  </div>

                  <div className="space-y-2 rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-mute">Add Social / Contact Link</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select value={socialPlatform} onChange={(e) => setSocialPlatform(e.target.value)} className="rounded-xl border px-3 py-2 text-sm bg-white">
                        <option value="github">GitHub</option>
                        <option value="linkedin">LinkedIn</option>
                        <option value="website">Personal Website</option>
                        <option value="blog">Blog</option>
                        <option value="x">X / Twitter</option>
                        <option value="youtube">YouTube</option>
                      </select>
                      <input value={socialUrl} onChange={(e) => setSocialUrl(e.target.value)} placeholder="https://..." className="rounded-xl border px-3 py-2 text-sm bg-white" />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!socialPlatform || !socialUrl) return;
                        try {
                          await visClient.addSocialLink({ platform: socialPlatform, url: socialUrl });
                          setSocialUrl('');
                          await load();
                          toast.success('Social link added');
                        } catch (err) {
                          toast.error(toUserMessage(err));
                        }
                      }}
                      className="rounded-xl bg-teal-600 px-4 py-1.5 text-xs font-bold text-white"
                    >
                      Add Link
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <h3 className="font-display text-lg font-extrabold text-ink">Step 7 — Theme, Sections & Publish</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {THEME_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setForm({ ...form, themeId: t.id })}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                      form.themeId === t.id ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-ink'
                    }`}
                  >
                    {t.label}
                    {form.themeId === t.id && <Check className="h-4 w-4 text-teal-600" />}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-mute">Section Order & Visibility</p>
                {form.sectionsOrder.map((sec, idx) => {
                  const isHidden = form.hiddenSections.includes(sec);
                  return (
                    <div key={sec} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">
                      <span className="capitalize">{sec}</span>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => moveSection(idx, -1)} className="rounded p-1 hover:bg-slate-100"><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => moveSection(idx, 1)} className="rounded p-1 hover:bg-slate-100"><ArrowDown className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => toggleHideSection(sec)} className="rounded p-1 hover:bg-slate-100">
                          {isHidden ? <EyeOff className="h-3.5 w-3.5 text-red-500" /> : <Eye className="h-3.5 w-3.5 text-teal-600" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {portfolio?.status === 'published' && (
                <Link
                  href={`/portfolio/${portfolio.username}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white"
                >
                  Open Live Public Portfolio (/portfolio/{portfolio.username}) <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Live Preview */}
        {showPreview && (
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-mute">Live Portfolio Preview ({form.themeId})</p>
            <div className="max-h-[760px] overflow-y-auto rounded-3xl shadow-md">
              <PortfolioRenderer portfolio={previewData} compact />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
