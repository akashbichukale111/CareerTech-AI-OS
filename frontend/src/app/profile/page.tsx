'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Brain, CheckCircle2, Plus, ShieldCheck, Trash2, User } from 'lucide-react';
import { toast } from 'sonner';
import { ClarityProvider, useClarity } from '@/modules/clarity/ClarityProvider';
import { ProfileProvider, useProfile } from '@/modules/clarity/ProfileContext';
import { ClarityShell } from '@/modules/clarity/ClarityShell';
import { PageHeader, ErrorState, LoadingSkeleton } from '@/components/clarity/States';
import { Card } from '@/components/clarity/ui/Card';
import { ProgressBar } from '@/components/clarity/ui/ProgressBar';
import { toUserMessage } from '@/services/clarity';

const SKILL_CATALOG = [
  { id: 'python', name: 'Python Programming' },
  { id: 'sql', name: 'SQL & Relational Databases' },
  { id: 'ml-fundamentals', name: 'Machine Learning Fundamentals' },
  { id: 'llm-engineering', name: 'LLM & RAG Engineering' },
  { id: 'system-design', name: 'System Design & Architecture' },
  { id: 'api-design', name: 'REST & API Design' },
  { id: 'react-ts', name: 'React & TypeScript' },
  { id: 'cloud-infra', name: 'Cloud Infrastructure & Containers' },
  { id: 'product-strategy', name: 'Product Strategy & Discovery' },
  { id: 'user-research', name: 'User Research & UX Testing' },
  { id: 'communication', name: 'Technical Communication' },
];

const INTEREST_CATALOG = [
  { id: 'investigative', name: 'Investigative & Analytical' },
  { id: 'realistic', name: 'Realistic & Hands-on Building' },
  { id: 'artistic', name: 'Artistic & Design Thinking' },
  { id: 'social', name: 'Social & Mentoring' },
  { id: 'enterprising', name: 'Enterprising & Leadership' },
  { id: 'conventional', name: 'Conventional & Structured Systems' },
];

function ProfileEditor() {
  const { client } = useClarity();
  const { data: profile, loading, error, reload, updateProfile } = useProfile();
  const [memories, setMemories] = useState<{ id: string; category: string; key: string; value: string; source: string; pinned: boolean }[]>([]);
  const [memKey, setMemKey] = useState('');
  const [memVal, setMemVal] = useState('');
  const [memCat, setMemCat] = useState('preference');

  async function loadMemories() {
    try {
      const res = await client.getMemories();
      setMemories(res.memories);
    } catch { /* ignore */ }
  }

  useEffect(() => {
    void loadMemories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [displayName, setDisplayName] = useState('');
  const [headline, setHeadline] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [institution, setInstitution] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [currentStatus, setCurrentStatus] = useState('');
  const [currentRoleTitle, setCurrentRoleTitle] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [location, setLocation] = useState('');
  const [skillsMap, setSkillsMap] = useState<Record<string, number>>({});
  const [interests, setInterests] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName ?? '');
    setHeadline(profile.headline ?? '');
    setMobileNumber(profile.mobileNumber ?? '');
    setAvatarUrl(profile.avatarUrl ?? '');
    setDateOfBirth(profile.dateOfBirth ?? '');
    setEducationLevel(profile.educationLevel ?? '');
    setInstitution(profile.institution ?? '');
    setGraduationYear(profile.graduationYear ? String(profile.graduationYear) : '');
    setCurrentStatus(profile.currentStatus ?? '');
    setCurrentRoleTitle(profile.currentRole?.title ?? '');
    setTargetRole(profile.targetRole ?? '');
    setLocation(profile.location ?? '');
    const nextSkills: Record<string, number> = {};
    profile.skills.forEach((s) => { nextSkills[s.id] = s.level; });
    setSkillsMap(nextSkills);
    setInterests(profile.interests ?? []);
  }, [profile]);

  if (loading && !profile) return <LoadingSkeleton label="Loading profile" />;
  if (error && !profile) return <ErrorState message={error} onRetry={reload} />;
  if (!profile) return null;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (displayName.trim().length < 2) {
      toast.error('Full name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const skillsPayload = Object.entries(skillsMap)
        .filter(([, lvl]) => lvl > 0)
        .map(([id, level]) => ({ id, level, source: 'self_reported' }));

      await updateProfile({
        displayName: displayName.trim(),
        headline: headline.trim() || undefined,
        mobileNumber: mobileNumber.trim() || undefined,
        avatarUrl: avatarUrl.trim() || undefined,
        dateOfBirth: dateOfBirth.trim() || undefined,
        educationLevel: educationLevel.trim() || undefined,
        institution: institution.trim() || undefined,
        graduationYear: graduationYear ? Number(graduationYear) : undefined,
        currentStatus: currentStatus.trim() || undefined,
        currentRoleTitle: currentRoleTitle.trim() || undefined,
        targetRole: targetRole.trim() || undefined,
        location: location.trim() || undefined,
        skills: skillsPayload,
        interests,
      });
      toast.success('Profile updated across CareerTech AI OS.');
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Your Profile"
        description="One persistent user identity shared across assessments, career matches, skill gaps, roadmaps, and AI Copilot."
      />

      {profile.completion && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">Profile completion</p>
            <span className="text-sm font-bold text-violet-700">{profile.completion.percent}%</span>
          </div>
          <div className="mt-2">
            <ProgressBar value={profile.completion.percent} max={100} label="Profile completion" />
          </div>
        </Card>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-violet-900 font-display text-lg font-bold text-white">
              {displayName.trim().charAt(0).toUpperCase() || <User className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Identity &amp; Verified Contact</h2>
              <p className="text-xs text-mute">Changing your verified email requires a new OTP verification flow.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-name" className="block text-sm font-semibold text-ink">Full name</label>
              <input
                id="pf-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="pf-email" className="block text-sm font-semibold text-ink">Verified email</label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-sm text-emerald-900">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                <span className="truncate">{profile.verifiedEmail ?? 'Email verified'}</span>
              </div>
            </div>

            <div>
              <label htmlFor="pf-mobile" className="block text-sm font-semibold text-ink">Mobile number</label>
              <input
                id="pf-mobile"
                type="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="+91 9876543210"
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="pf-dob" className="block text-sm font-semibold text-ink">Date of birth (optional)</label>
              <input
                id="pf-dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pf-headline" className="block text-sm font-semibold text-ink">Career headline</label>
              <input
                id="pf-headline"
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="MCA Candidate exploring AI & Backend Engineering"
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pf-avatar" className="block text-sm font-semibold text-ink">Profile image URL (optional)</label>
              <input
                id="pf-avatar"
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">Education &amp; Career Goals</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-status" className="block text-sm font-semibold text-ink">Current status</label>
              <input
                id="pf-status"
                type="text"
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value)}
                placeholder="Graduate / Postgraduate"
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="pf-location" className="block text-sm font-semibold text-ink">Location (optional)</label>
              <input
                id="pf-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Pune, India"
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="pf-edu" className="block text-sm font-semibold text-ink">Education</label>
              <input
                id="pf-edu"
                type="text"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="pf-inst" className="block text-sm font-semibold text-ink">Institution</label>
              <input
                id="pf-inst"
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="pf-year" className="block text-sm font-semibold text-ink">Graduation year</label>
              <input
                id="pf-year"
                type="number"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="pf-cur-role" className="block text-sm font-semibold text-ink">Current role</label>
              <input
                id="pf-cur-role"
                type="text"
                value={currentRoleTitle}
                onChange={(e) => setCurrentRoleTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="pf-target-role" className="block text-sm font-semibold text-ink">Target role</label>
              <input
                id="pf-target-role"
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm text-ink"
              />
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">Technical Skills (0–5) &amp; Interests</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {SKILL_CATALOG.map((sk) => (
              <div key={sk.id} className="flex items-center justify-between gap-2 rounded-xl border border-violet-100 bg-lavender-50/50 px-3 py-2">
                <span className="text-xs font-semibold text-ink">{sk.name}</span>
                <select
                  aria-label={`${sk.name} level`}
                  value={skillsMap[sk.id] ?? 0}
                  onChange={(e) => setSkillsMap((prev) => ({ ...prev, [sk.id]: Number(e.target.value) }))}
                  className="rounded-lg border border-violet-200 bg-white px-2 py-1 text-xs font-semibold text-ink"
                >
                  <option value={0}>0 (None)</option>
                  <option value={1}>1 (Beginner)</option>
                  <option value={2}>2 (Basic)</option>
                  <option value={3}>3 (Intermediate)</option>
                  <option value={4}>4 (Advanced)</option>
                  <option value={5}>5 (Expert)</option>
                </select>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <p className="text-sm font-semibold text-ink">Career interests</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTEREST_CATALOG.map((it) => {
                const active = interests.includes(it.id);
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setInterests((prev) => (active ? prev.filter((x) => x !== it.id) : [...prev, it.id]))}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active ? 'border-violet-600 bg-violet-600 text-white' : 'border-violet-200 bg-white text-ink'
                    }`}
                  >
                    {it.name}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-violet-500/25 transition hover:opacity-95 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            {saving ? 'Saving changes…' : 'Save profile changes'}
          </button>
        </div>
      </form>

      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-violet-700" aria-hidden />
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Persistent Career Memory (M01 + M02)</h2>
            <p className="text-xs text-mute">
              Both AI Copilots automatically remember these preferences and drafts so you never have to repeat them.
            </p>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-4">
          <select value={memCat} onChange={(e) => setMemCat(e.target.value)} className="rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-ink">
            <option value="preference">Preference</option>
            <option value="goal">Career Goal</option>
            <option value="draft_style">Draft Style</option>
            <option value="note">Custom Note</option>
          </select>
          <input
            type="text"
            value={memKey}
            onChange={(e) => setMemKey(e.target.value)}
            placeholder="Label (e.g. Work Mode)"
            className="rounded-xl border border-violet-200 px-3 py-2 text-xs text-ink"
          />
          <input
            type="text"
            value={memVal}
            onChange={(e) => setMemVal(e.target.value)}
            placeholder="Value (e.g. Remote or Pune)"
            className="rounded-xl border border-violet-200 px-3 py-2 text-xs text-ink"
          />
          <button
            type="button"
            onClick={async () => {
              if (memKey.trim().length < 2 || !memVal.trim()) return toast.error('Enter both label and value.');
              await client.saveMemory({ category: memCat, key: memKey.trim(), value: memVal.trim(), pinned: true });
              setMemKey('');
              setMemVal('');
              toast.success('Saved to Career Memory.');
              await loadMemories();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-violet-700 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden /> Remember
          </button>
        </div>

        {memories.length === 0 ? (
          <p className="text-xs text-mute">No memories saved yet. Update your profile, create a resume, or add one above.</p>
        ) : (
          <ul className="space-y-2">
            {memories.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 rounded-xl border border-violet-100 bg-lavender-50/50 px-3.5 py-2.5 text-xs">
                <div>
                  <span className="mr-2 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-800">{m.category}</span>
                  <strong className="text-ink">{m.key}:</strong> <span className="text-ink">{m.value}</span>
                </div>
                <button
                  type="button"
                  aria-label={`Delete memory ${m.key}`}
                  onClick={async () => {
                    await client.deleteMemory(m.id);
                    toast.success('Memory removed.');
                    await loadMemories();
                  }}
                  className="rounded-lg p-1 text-mute hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ClarityProvider>
      <ProfileProvider>
        <ClarityShell>
          <ProfileEditor />
        </ClarityShell>
      </ProfileProvider>
    </ClarityProvider>
  );
}
