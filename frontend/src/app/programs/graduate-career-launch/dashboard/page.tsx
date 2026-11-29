'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Briefcase, CheckCircle2, FileText, Globe, Rocket, Target } from 'lucide-react';
import { gradClient } from '@/modules/graduate_launch/client';
import { toUserMessage } from '@/services/clarity';

export default function GraduateDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [qual, setQual] = useState('Undergraduate');
  const [degree, setDegree] = useState('B.Tech / BE');
  const [spec, setSpec] = useState('Computer Science');
  const [inst, setInst] = useState('');
  const [year, setYear] = useState(2026);
  const [status, setStatus] = useState('Final-year student');
  const [role, setRole] = useState('Software Developer');
  const [locations, setLocations] = useState('Pune, Bengaluru');
  const [workMode, setWorkMode] = useState('Hybrid');
  const [techSkills, setTechSkills] = useState('Python, SQL, Git');
  const [softSkills, setSoftSkills] = useState('Communication, Problem Solving');
  const [projectsCount, setProjectsCount] = useState('');

  const load = async () => {
    try {
      const res = await gradClient.getDashboard();
      setData(res);
      if (res.graduate) {
        setQual(res.graduate.qualificationLevel || 'Undergraduate');
        setDegree(res.graduate.degree || 'B.Tech / BE');
        setSpec(res.graduate.specialization || '');
        setInst(res.graduate.institution || '');
        setYear(res.graduate.graduationYear || 2026);
        setStatus(res.graduate.academicStatus || 'Final-year student');
        setRole(res.graduate.targetRole || 'Software Developer');
        setLocations((res.graduate.preferredLocations || []).join(', '));
        setWorkMode(res.graduate.workMode || 'Hybrid');
        setTechSkills((res.graduate.technicalSkills || []).join(', '));
        setSoftSkills((res.graduate.softSkills || []).join(', '));
        setProjectsCount((res.graduate.academicProjects || []).map((p: any) => p.title).join(', '));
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

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await gradClient.saveProfile({
        qualificationLevel: qual,
        degree,
        specialization: spec,
        institution: inst,
        graduationYear: Number(year),
        academicStatus: status,
        targetRole: role,
        preferredLocations: locations.split(',').map((s) => s.trim()).filter(Boolean),
        workMode,
        technicalSkills: techSkills.split(',').map((s) => s.trim()).filter(Boolean),
        softSkills: softSkills.split(',').map((s) => s.trim()).filter(Boolean),
        academicProjects: projectsCount
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((title) => ({ title })),
      });
      toast.success('Graduate Career Launch profile saved!');
      await load();
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-56 animate-pulse rounded-3xl bg-white" />;

  const eng = data?.enginesSummary || {};
  const latest = data?.latestAssessment;

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-r from-violet-700 to-orange-500 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange-100">Graduate Employability Hub</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
              Welcome, {data?.user?.displayName || 'Graduate'}!
            </h2>
            <p className="mt-1 text-sm text-violet-100">
              Target Role: <strong>{data?.graduate?.targetRole || data?.user?.targetRole || 'Not set yet'}</strong>
            </p>
          </div>
          <Link href="/programs/graduate-career-launch/readiness" className="rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-violet-900">
            Run Readiness Assessment →
          </Link>
        </div>
      </section>

      {/* Orchestrated Engine Stats */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-violet-900/10 bg-white p-5">
          <p className="text-xs font-bold uppercase text-mute">Readiness Indicator</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-violet-700">
            {latest ? `${latest.overallScore}%` : 'Not Run'}
          </p>
          <p className="mt-1 text-[11px] text-mute">Guidance indicator only</p>
        </div>
        <Link href="/positioning/resumes" className="rounded-2xl border border-violet-900/10 bg-white p-5 hover:border-orange-400">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-mute"><FileText className="h-3.5 w-3.5 text-orange-600" /> Resumes &amp; ATS (M02)</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-ink">{eng.resumesCount ?? 0}</p>
          <p className="mt-1 text-[11px] text-mute">{eng.atsReportsCount ?? 0} ATS reports</p>
        </Link>
        <Link href="/positioning/jobs" className="rounded-2xl border border-violet-900/10 bg-white p-5 hover:border-orange-400">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-mute"><Briefcase className="h-3.5 w-3.5 text-orange-600" /> Interviews &amp; Apps (M02)</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-ink">{eng.applicationsCount ?? 0}</p>
          <p className="mt-1 text-[11px] text-mute">{eng.interviewsCount ?? 0} mock interviews</p>
        </Link>
        <Link href="/visibility/builder" className="rounded-2xl border border-violet-900/10 bg-white p-5 hover:border-teal-400">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-mute"><Globe className="h-3.5 w-3.5 text-teal-600" /> Portfolio (M03)</p>
          <p className="mt-2 font-display text-2xl font-extrabold capitalize text-teal-700">{eng.portfolioStatus || 'not_created'}</p>
          <p className="mt-1 text-[11px] text-mute">{eng.portfolioProjectsCount ?? 0} projects showcased</p>
        </Link>
      </section>

      {/* Adaptive Onboarding Form */}
      <form onSubmit={handleSave} className="rounded-3xl border border-violet-900/10 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Rocket className="h-5 w-5 text-orange-600" />
          <h3 className="font-display text-lg font-extrabold text-ink">Graduate Onboarding &amp; Target Role</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-xs font-bold text-mute">
            Qualification
            <select value={qual} onChange={(e) => setQual(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink">
              <option>Undergraduate</option>
              <option>Postgraduate</option>
            </select>
          </label>
          <label className="text-xs font-bold text-mute">
            Degree
            <input required value={degree} onChange={(e) => setDegree(e.target.value)} placeholder="BCA / B.Tech / MCA / MBA" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs font-bold text-mute">
            Specialization
            <input value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="CS / AI / Finance" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-xs font-bold text-mute">
            College / University
            <input value={inst} onChange={(e) => setInst(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs font-bold text-mute">
            Graduation Year
            <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs font-bold text-mute">
            Current Status
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink">
              <option>Final-year student</option>
              <option>Recently graduated</option>
              <option>Fresher</option>
              <option>With internship experience</option>
              <option>Returning to employment</option>
            </select>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-xs font-bold text-mute">
            Target Role
            <select value={role} onChange={(e) => setRole(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink">
              <option>Software Developer</option>
              <option>Python Developer</option>
              <option>AI / ML Engineer</option>
              <option>Data Analyst</option>
              <option>Business Analyst</option>
              <option>Product Management</option>
              <option>UX / UI Design</option>
            </select>
          </label>
          <label className="text-xs font-bold text-mute">
            Preferred Locations
            <input value={locations} onChange={(e) => setLocations(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs font-bold text-mute">
            Work Mode
            <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink">
              <option>Hybrid</option>
              <option>Onsite</option>
              <option>Remote</option>
            </select>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-bold text-mute">
            Technical Skills (comma separated)
            <input value={techSkills} onChange={(e) => setTechSkills(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs font-bold text-mute">
            Academic Projects (comma separated titles)
            <input value={projectsCount} onChange={(e) => setProjectsCount(e.target.value)} placeholder="Portfolio App, REST API" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm text-ink" />
          </label>
        </div>

        <button type="submit" disabled={saving} className="rounded-xl bg-gradient-to-r from-violet-700 to-orange-500 px-6 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-60">
          {saving ? 'Saving...' : 'Save Graduate Profile'}
        </button>
      </form>
    </div>
  );
}
