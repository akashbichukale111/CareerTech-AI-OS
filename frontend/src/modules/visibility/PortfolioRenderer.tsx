'use client';

import { ExternalLink, Github, Globe, Mail, MapPin, Award, Briefcase, GraduationCap, Sparkles } from 'lucide-react';

export interface PortfolioData {
  username: string;
  title?: string;
  fullName?: string;
  headline: string;
  professionalIdentity?: string;
  identityType?: string;
  customTitle?: string;
  location?: string;
  email?: string | null;
  showEmail?: boolean;
  aboutMe?: string;
  bio?: string;
  careerObjective?: string;
  currentRole?: string;
  interests?: string[];
  themeId: string;
  primaryColor?: string;
  typography?: string;
  fontFamily?: string;
  layoutMode?: string;
  sectionsOrder?: string[];
  sectionOrder?: string[];
  hiddenSections?: string[];
  status?: string;
  projects?: any[];
  skills?: any[];
  experiences?: any[];
  experience?: any[];
  educations?: any[];
  education?: any[];
  achievements?: any[];
  socialLinks?: any[];
}

interface ThemeStyle {
  wrapper: string;
  hero: string;
  card: string;
  badge: string;
  accentText: string;
  button: string;
}

const THEMES: Record<string, ThemeStyle> = {
  minimal: {
    wrapper: 'bg-white text-slate-900',
    hero: 'border-b border-slate-200 bg-slate-50/70',
    card: 'border border-slate-200 bg-white shadow-sm',
    badge: 'bg-slate-100 text-slate-700 border border-slate-200',
    accentText: 'text-teal-700',
    button: 'bg-slate-900 text-white hover:bg-slate-800',
  },
  'modern-dev': {
    wrapper: 'bg-slate-950 text-slate-100',
    hero: 'border-b border-teal-500/20 bg-gradient-to-br from-slate-900 via-slate-950 to-teal-950/40',
    card: 'border border-slate-800 bg-slate-900/80 shadow-lg',
    badge: 'bg-teal-500/15 text-teal-300 border border-teal-500/30',
    accentText: 'text-teal-400',
    button: 'bg-teal-500 text-slate-950 hover:bg-teal-400',
  },
  'ai-engineer': {
    wrapper: 'bg-gradient-to-b from-slate-950 via-indigo-950/90 to-slate-950 text-slate-100',
    hero: 'border-b border-cyan-500/25 bg-gradient-to-r from-teal-950/60 via-slate-900 to-cyan-950/50',
    card: 'border border-cyan-500/25 bg-slate-900/70 backdrop-blur-md',
    badge: 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/30',
    accentText: 'text-cyan-300',
    button: 'bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950 hover:opacity-90',
  },
  'data-scientist': {
    wrapper: 'bg-slate-50 text-slate-900',
    hero: 'border-b border-teal-200 bg-gradient-to-br from-teal-50 via-white to-emerald-50',
    card: 'border border-teal-200/80 bg-white shadow-sm',
    badge: 'bg-teal-50 text-teal-800 border border-teal-200',
    accentText: 'text-teal-700',
    button: 'bg-teal-600 text-white hover:bg-teal-700',
  },
  creative: {
    wrapper: 'bg-gradient-to-br from-teal-50 via-white to-amber-50/40 text-slate-900',
    hero: 'border-b border-teal-200 bg-gradient-to-r from-teal-600 to-emerald-500 text-white',
    card: 'border border-teal-100 bg-white/90 shadow-md',
    badge: 'bg-teal-100 text-teal-900 border border-teal-200',
    accentText: 'text-teal-600',
    button: 'bg-teal-600 text-white hover:bg-teal-700',
  },
  executive: {
    wrapper: 'bg-stone-50 text-stone-900',
    hero: 'border-b border-stone-300 bg-stone-900 text-stone-50',
    card: 'border border-stone-200 bg-white shadow-sm',
    badge: 'bg-stone-100 text-stone-800 border border-stone-300',
    accentText: 'text-teal-700',
    button: 'bg-teal-700 text-white hover:bg-teal-800',
  },
};

export function PortfolioRenderer({
  portfolio,
  onTrackEvent,
  compact = false,
}: {
  portfolio: PortfolioData;
  onTrackEvent?: (eventType: string, targetLabel?: string) => void;
  compact?: boolean;
}) {
  const theme = THEMES[portfolio.themeId] || THEMES['modern-dev'];
  const hidden = new Set(portfolio.hiddenSections || []);
  const rawOrder = portfolio.sectionsOrder?.length ? portfolio.sectionsOrder : portfolio.sectionOrder;
  const order = rawOrder?.length
    ? rawOrder
    : ['about', 'skills', 'projects', 'experience', 'education', 'achievements', 'contact'];
  const aboutText = portfolio.aboutMe || portfolio.bio || '';
  const displayName = portfolio.fullName || portfolio.title || portfolio.username;
  const identityLabel = portfolio.customTitle || portfolio.professionalIdentity || portfolio.identityType || 'Professional';
  const experiencesList = portfolio.experiences || portfolio.experience || [];
  const educationsList = portfolio.educations || portfolio.education || [];
  const isHeroInverted = portfolio.themeId === 'creative' || portfolio.themeId === 'executive';

  const track = (type: string, label?: string) => {
    if (onTrackEvent) onTrackEvent(type, label);
  };

  return (
    <div
      className={`min-h-full rounded-3xl overflow-hidden border border-black/10 ${theme.wrapper}`}
      style={{ fontFamily: portfolio.fontFamily || 'Plus Jakarta Sans, sans-serif' }}
    >
      {/* Hero */}
      <header className={`${theme.hero} ${compact ? 'px-6 py-8' : 'px-8 py-12 md:px-14 md:py-16'}`}>
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                isHeroInverted ? 'bg-white/15 text-white border border-white/25' : theme.badge
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {identityLabel}
            </span>
            {portfolio.location && (
              <span className={`inline-flex items-center gap-1 text-xs font-medium ${isHeroInverted ? 'text-white/80' : 'opacity-75'}`}>
                <MapPin className="h-3.5 w-3.5" />
                {portfolio.location}
              </span>
            )}
          </div>

          <h1 className={`mt-4 font-display font-extrabold tracking-tight ${compact ? 'text-2xl' : 'text-3xl md:text-5xl'}`}>
            {displayName}
          </h1>
          <p className={`mt-2 font-medium ${compact ? 'text-base' : 'text-lg md:text-xl'} ${isHeroInverted ? 'text-white/90' : theme.accentText}`}>
            {portfolio.headline || portfolio.currentRole || 'Building impactful digital solutions'}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {portfolio.showEmail && portfolio.email && (
              <a
                href={`mailto:${portfolio.email}`}
                onClick={() => track('contact_click', 'email')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${theme.button}`}
              >
                <Mail className="h-4 w-4" /> Contact Me
              </a>
            )}
            {(portfolio.socialLinks || []).map((s) => (
              <a
                key={s.id || s.url}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                onClick={() => track('social_click', s.platform)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  isHeroInverted ? 'bg-white/15 text-white hover:bg-white/25' : theme.badge
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                {s.platform}
              </a>
            ))}
          </div>
        </div>
      </header>

      {/* Body Sections */}
      <div className={`mx-auto max-w-5xl space-y-10 ${compact ? 'px-6 py-8' : 'px-8 py-12 md:px-14'}`}>
        {order.map((sec) => {
          if (hidden.has(sec)) return null;

          if (sec === 'about' && (aboutText || portfolio.careerObjective)) {
            return (
              <section key="about" className="space-y-3">
                <h2 className={`text-lg font-extrabold uppercase tracking-wide ${theme.accentText}`}>About</h2>
                <div className={`rounded-2xl p-6 ${theme.card}`}>
                  {aboutText && <p className="leading-relaxed opacity-90 whitespace-pre-line">{aboutText}</p>}
                  {portfolio.careerObjective && (
                    <p className="mt-3 text-sm opacity-75">
                      <strong>Focus:</strong> {portfolio.careerObjective}
                    </p>
                  )}
                </div>
              </section>
            );
          }

          if (sec === 'skills' && (portfolio.skills || []).length > 0) {
            return (
              <section key="skills" className="space-y-3">
                <h2 className={`text-lg font-extrabold uppercase tracking-wide ${theme.accentText}`}>Skills & Expertise</h2>
                <div className="flex flex-wrap gap-2">
                  {(portfolio.skills || []).map((sk: any) => (
                    <span key={sk.id || sk.name} className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${theme.badge}`}>
                      {sk.name} {sk.category ? `· ${sk.category}` : ''}
                    </span>
                  ))}
                </div>
              </section>
            );
          }

          if (sec === 'projects' && (portfolio.projects || []).length > 0) {
            return (
              <section key="projects" className="space-y-4">
                <h2 className={`text-lg font-extrabold uppercase tracking-wide ${theme.accentText}`}>Featured Projects</h2>
                <div className="grid gap-5 md:grid-cols-2">
                  {(portfolio.projects || []).map((proj: any) => {
                    const projTitle = proj.title || proj.name;
                    const projTech = proj.technologies || proj.techStack || [];
                    const projImpact = proj.results || proj.impact;
                    const projRole = proj.userRole || proj.role;
                    const projDemo = proj.demoUrl || proj.liveUrl;
                    const isFeat = proj.featured ?? proj.isFeatured;
                    return (
                    <article key={proj.id || projTitle} className={`flex flex-col justify-between rounded-2xl p-5 ${theme.card}`}>
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-lg font-bold">{projTitle}</h3>
                          {isFeat && (
                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.badge}`}>Featured</span>
                          )}
                        </div>
                        {projRole && <p className="mt-0.5 text-xs font-semibold opacity-70">{projRole}</p>}
                        <p className="mt-2 text-sm opacity-85 leading-relaxed">{proj.shortDescription}</p>
                        {projImpact && (
                          <p className={`mt-2 text-xs font-semibold ${theme.accentText}`}>Impact: {projImpact}</p>
                        )}
                        {projTech.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {projTech.map((t: string) => (
                              <span key={t} className={`rounded-lg px-2 py-0.5 text-[11px] font-medium ${theme.badge}`}>
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="mt-4 flex flex-wrap gap-3 pt-3 border-t border-current/10">
                        {proj.githubUrl && (
                          <a
                            href={proj.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => track('project_click', projTitle)}
                            className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.accentText} hover:underline`}
                          >
                            <Github className="h-3.5 w-3.5" /> Source Code
                          </a>
                        )}
                        {projDemo && (
                          <a
                            href={projDemo}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => track('project_click', projTitle)}
                            className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.accentText} hover:underline`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                          </a>
                        )}
                      </div>
                    </article>
                    );
                  })}
                </div>
              </section>
            );
          }

          if (sec === 'experience' && experiencesList.length > 0) {
            return (
              <section key="experience" className="space-y-3">
                <h2 className={`text-lg font-extrabold uppercase tracking-wide ${theme.accentText}`}>Experience</h2>
                <div className="space-y-3">
                  {experiencesList.map((exp: any) => (
                    <div key={exp.id || `${exp.organization || exp.company}-${exp.role}`} className={`rounded-2xl p-5 ${theme.card}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 font-bold">
                          <Briefcase className="h-4 w-4 opacity-70" /> {exp.role} · {exp.organization || exp.company}
                        </h3>
                        <span className="text-xs opacity-70">
                          {exp.duration || `${exp.startDate || ''} ${exp.endDate ? `– ${exp.endDate}` : ''}`}
                        </span>
                      </div>
                      {exp.description && <p className="mt-2 text-sm opacity-85">{exp.description}</p>}
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (sec === 'education' && educationsList.length > 0) {
            return (
              <section key="education" className="space-y-3">
                <h2 className={`text-lg font-extrabold uppercase tracking-wide ${theme.accentText}`}>Education</h2>
                <div className="space-y-3">
                  {educationsList.map((ed: any) => (
                    <div key={ed.id || ed.institution} className={`rounded-2xl p-5 ${theme.card}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 font-bold">
                          <GraduationCap className="h-4 w-4 opacity-70" /> {ed.degree} {ed.fieldOfStudy ? `in ${ed.fieldOfStudy}` : ''}
                        </h3>
                        <span className="text-xs opacity-70">{ed.year || ed.graduationYear}</span>
                      </div>
                      <p className="mt-1 text-sm opacity-80">{ed.institution}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (sec === 'achievements' && (portfolio.achievements || []).length > 0) {
            return (
              <section key="achievements" className="space-y-3">
                <h2 className={`text-lg font-extrabold uppercase tracking-wide ${theme.accentText}`}>Achievements & Certifications</h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {(portfolio.achievements || []).map((ach: any) => (
                    <div key={ach.id || ach.title} className={`rounded-2xl p-4 ${theme.card}`}>
                      <h3 className="flex items-center gap-2 font-bold text-sm">
                        <Award className={`h-4 w-4 ${theme.accentText}`} /> {ach.title}
                      </h3>
                      {(ach.issuer || ach.dateLabel) && (
                        <p className="mt-1 text-xs opacity-70">
                          {ach.issuer} {ach.dateLabel ? `· ${ach.dateLabel}` : ''}
                        </p>
                      )}
                      {ach.description && <p className="mt-1.5 text-xs opacity-85">{ach.description}</p>}
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          return null;
        })}
      </div>

      <footer className="border-t border-current/10 px-8 py-5 text-center text-xs opacity-60">
        Powered by CareerTech AI OS · Digital Visibility Engine
      </footer>
    </div>
  );
}
