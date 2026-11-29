'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { CheckCircle2, GraduationCap, Sparkles } from 'lucide-react';
import { ClarityProvider } from '@/modules/clarity/ClarityProvider';
import { ProfileProvider, useProfile } from '@/modules/clarity/ProfileContext';
import { toUserMessage } from '@/services/clarity';

const STATUS_OPTIONS = [
  'School Student',
  'Graduate / Postgraduate',
  'Working Professional',
  'Founder',
  'Career Switcher',
];

const SKILL_OPTIONS = [
  { id: 'python', label: 'Python' },
  { id: 'sql', label: 'SQL & Databases' },
  { id: 'react-ts', label: 'React & TypeScript' },
  { id: 'api-design', label: 'REST & API Design' },
  { id: 'ml-fundamentals', label: 'Machine Learning' },
  { id: 'llm-engineering', label: 'LLM & RAG' },
  { id: 'system-design', label: 'System Design' },
  { id: 'product-strategy', label: 'Product Strategy' },
  { id: 'user-research', label: 'UX & User Research' },
  { id: 'communication', label: 'Communication' },
];

const INTEREST_OPTIONS = [
  { id: 'investigative', label: 'Research & Analysis' },
  { id: 'realistic', label: 'Building Systems' },
  { id: 'artistic', label: 'Design & Creativity' },
  { id: 'social', label: 'Mentoring & Collaboration' },
  { id: 'enterprising', label: 'Leadership & Strategy' },
  { id: 'conventional', label: 'Structured Operations' },
];

function OnboardingInner() {
  const router = useRouter();
  const { data: profile, updateProfile } = useProfile();

  const [currentStatus, setCurrentStatus] = useState(profile?.currentStatus ?? 'Graduate / Postgraduate');
  const [educationLevel, setEducationLevel] = useState(profile?.educationLevel ?? '');
  const [institution, setInstitution] = useState(profile?.institution ?? '');
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear ? String(profile.graduationYear) : '2026');
  const [targetRole, setTargetRole] = useState(profile?.targetRole ?? 'AI / LLM Engineer');
  const [location, setLocation] = useState(profile?.location ?? '');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(profile?.skills.map((s) => s.id) ?? ['python', 'sql']);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(profile?.interests ?? ['investigative', 'realistic']);
  const [guardianConsent, setGuardianConsent] = useState(profile?.guardianConsent ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSchoolStudent = currentStatus === 'School Student';

  const toggleItem = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (isSchoolStudent && !guardianConsent) {
      setError('Guardian consent is required for school-age learners.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        currentStatus,
        educationLevel: educationLevel.trim() || undefined,
        institution: institution.trim() || undefined,
        graduationYear: graduationYear ? Number(graduationYear) : undefined,
        targetRole: targetRole.trim() || undefined,
        location: location.trim() || undefined,
        guardianConsent,
        onboardingCompleted: true,
        skills: selectedSkills.map((id) => ({ id, level: 3, source: 'self_reported' })),
        interests: selectedInterests,
      });
      router.push('/clarity');
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-lavender-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl rounded-3xl border border-violet-200/80 bg-white/90 p-7 shadow-xl shadow-violet-500/10 backdrop-blur-md sm:p-9">
        <div className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800">
          <Sparkles className="h-3.5 w-3.5" aria-hidden /> Step 2 of 2 · Personalize Your Career Clarity Engine
        </div>
        <h1 className="mt-3 font-display text-2xl font-extrabold text-ink sm:text-3xl">
          Welcome{profile?.displayName ? `, ${profile.displayName}` : ''}! Let&apos;s set up your profile.
        </h1>
        <p className="mt-1 text-sm text-mute">
          This shared profile powers your assessments, career matches, skill gap report, and AI Career Copilot.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ob-status" className="block text-sm font-semibold text-ink">Current status</label>
              <select
                id="ob-status"
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-violet-500 focus:outline-none"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ob-target" className="block text-sm font-semibold text-ink">Target career role</label>
              <input
                id="ob-target"
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. AI / LLM Engineer"
                className="mt-1.5 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="ob-edu" className="block text-sm font-semibold text-ink">Education</label>
              <input
                id="ob-edu"
                type="text"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                placeholder="MCA / B.Tech / 12th"
                className="mt-1.5 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ob-inst" className="block text-sm font-semibold text-ink">Institution</label>
              <input
                id="ob-inst"
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="University / School"
                className="mt-1.5 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ob-year" className="block text-sm font-semibold text-ink">Graduation year</label>
              <input
                id="ob-year"
                type="number"
                min={1980}
                max={2035}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ob-loc" className="block text-sm font-semibold text-ink">Location (optional)</label>
            <input
              id="ob-loc"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Pune, India"
              className="mt-1.5 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <p className="text-sm font-semibold text-ink">Select your current skills</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SKILL_OPTIONS.map((sk) => {
                const active = selectedSkills.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => toggleItem(selectedSkills, setSelectedSkills, sk.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-violet-600 bg-violet-600 text-white'
                        : 'border-violet-200 bg-white text-ink hover:bg-lavender-50'
                    }`}
                  >
                    {sk.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-ink">Select your interests</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((it) => {
                const active = selectedInterests.includes(it.id);
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => toggleItem(selectedInterests, setSelectedInterests, it.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-violet-200 bg-white text-ink hover:bg-lavender-50'
                    }`}
                  >
                    {it.label}
                  </button>
                );
              })}
            </div>
          </div>

          {isSchoolStudent && (
            <label className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
              <input
                type="checkbox"
                checked={guardianConsent}
                onChange={(e) => setGuardianConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-amber-400 text-violet-600"
              />
              <span>
                <strong className="inline-flex items-center gap-1"><GraduationCap className="h-3.5 w-3.5" aria-hidden /> Guardian Consent (School-Age Learners):</strong>{' '}
                I confirm parent/guardian consent to use CareerTech AI OS for age-appropriate career exploration.
              </span>
            </label>
          )}

          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-violet-500/25 transition hover:opacity-95 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            {saving ? 'Saving your profile…' : 'Complete Setup & Enter Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <ClarityProvider>
      <ProfileProvider>
        <OnboardingInner />
      </ProfileProvider>
    </ClarityProvider>
  );
}
