'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createConfiguredClient, readConfig } from '@/services/clarity';
import type { ClarityProfile } from '@/types/clarity';
import './HomePage.css';

function LaurelSvg({ flipped = false }: { flipped?: boolean }) {
  const gradId = flipped ? 'g1' : 'g0';
  return (
    <svg
      className={flipped ? 'lau fl' : 'lau'}
      viewBox="0 0 28 44"
      width={24}
      height={42}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3c978" />
          <stop offset="1" stopColor="#c8862b" />
        </linearGradient>
      </defs>
      <g fill={`url(#${gradId})`} stroke="none">
        <path d="M19 43C7 35 5 17 14 3" fill="none" stroke="#d99a3d" strokeWidth="1.2" />
        <ellipse cx="14" cy="38" rx="2.1" ry="4.6" transform="rotate(-35 14 38)" />
        <ellipse cx="20" cy="38" rx="2.1" ry="4.6" transform="rotate(45 20 38)" />
        <ellipse cx="9" cy="32" rx="2.1" ry="4.6" transform="rotate(-50 9 32)" />
        <ellipse cx="15" cy="32" rx="2.1" ry="4.6" transform="rotate(30 15 32)" />
        <ellipse cx="6" cy="25" rx="2.1" ry="4.6" transform="rotate(-65 6 25)" />
        <ellipse cx="12" cy="25" rx="2.1" ry="4.6" transform="rotate(15 12 25)" />
        <ellipse cx="5" cy="18" rx="2.1" ry="4.6" transform="rotate(-80 5 18)" />
        <ellipse cx="11" cy="18" rx="2.1" ry="4.6" transform="rotate(0 11 18)" />
        <ellipse cx="7" cy="11" rx="2.1" ry="4.6" transform="rotate(-100 7 11)" />
        <ellipse cx="13" cy="11" rx="2.1" ry="4.6" transform="rotate(-20 13 11)" />
        <ellipse cx="11" cy="5" rx="2.1" ry="4.6" transform="rotate(-120 11 5)" />
        <ellipse cx="17" cy="5" rx="2.1" ry="4.6" transform="rotate(-40 17 5)" />
      </g>
    </svg>
  );
}

export function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<string>('home');
  const [authUser, setAuthUser] = useState<ClarityProfile | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const cfg = readConfig();
    if (cfg.mode !== 'live') return;
    try {
      const tok = window.localStorage.getItem('clarity.access_token');
      const cachedName = window.localStorage.getItem('clarity.display_name');
      if (tok && cachedName) {
        setAuthUser((prev) => prev ?? ({ displayName: cachedName } as ClarityProfile));
      }
    } catch { /* ignore */ }
    const client = createConfiguredClient({
      getAccessToken: () => (typeof window !== 'undefined' ? window.localStorage.getItem('clarity.access_token') : null),
    });
    client
      .getProfile()
      .then((p) => {
        setAuthUser(p);
        try {
          if (p?.displayName) window.localStorage.setItem('clarity.display_name', p.displayName);
        } catch { /* ignore */ }
      })
      .catch(() => {
        try {
          const tok = window.localStorage.getItem('clarity.access_token');
          if (!tok) setAuthUser(null);
        } catch {
          setAuthUser(null);
        }
      });
  }, []);

  async function handleSignOut() {
    const client = createConfiguredClient({
      getAccessToken: () => (typeof window !== 'undefined' ? window.localStorage.getItem('clarity.access_token') : null),
    });
    try { await client.logout(); } catch { /* ignore */ }
    try {
      window.localStorage.removeItem('clarity.access_token');
      window.localStorage.removeItem('clarity.display_name');
    } catch { /* ignore */ }
    setAuthUser(null);
    showToast('Signed out successfully');
  }

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2600);
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    root.querySelectorAll<HTMLElement>('.grid, .steps').forEach((g) => {
      Array.from(g.children).forEach((c, i) => {
        (c as HTMLElement).style.setProperty('--i', String(i));
      });
    });

    const items = Array.from(root.querySelectorAll<HTMLElement>('.rv, .steps'));
    let io: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('in');
              io?.unobserve(e.target);
            }
          });
        },
        { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
      );
      items.forEach((el) => io?.observe(el));
    } else {
      items.forEach((el) => el.classList.add('in'));
    }

    const sectionIds = ['home', 'engines', 'individuals', 'organizations', 'how-it-works', 'about'];
    let so: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      so = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting && e.target.id) setActiveNav(e.target.id);
          });
        },
        { rootMargin: '-45% 0px -50% 0px' },
      );
      sectionIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) so?.observe(el);
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest('header')) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onDocClick);

    return () => {
      io?.disconnect();
      so?.disconnect();
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onDocClick);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const handleBadgeMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(hover:hover)').matches || window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
    el.style.setProperty('--ry', `${(x - 0.5) * 14}deg`);
    el.style.setProperty('--rx', `${(0.5 - y) * 14}deg`);
  };

  const handleBadgeLeave = (e: React.PointerEvent<HTMLSpanElement>) => {
    e.currentTarget.style.setProperty('--rx', '0deg');
    e.currentTarget.style.setProperty('--ry', '0deg');
  };

  const handleHeroMove = (e: React.PointerEvent<HTMLElement>) => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(hover:hover)').matches || window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--gx', `${e.clientX - r.left}px`);
    el.style.setProperty('--gy', `${e.clientY - r.top}px`);
  };

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'engines', label: 'Our Engines' },
    { id: 'individuals', label: 'For Individuals' },
    { id: 'organizations', label: 'For Organizations' },
    { id: 'how-it-works', label: 'How It Works' },
    { id: 'about', label: 'About' },
  ];

  return (
    <div ref={rootRef} className="home-root js">
      <a className="skip" href="#main">
        Skip to content
      </a>

      <header>
        <div className="bar">
          <a className="logo" href="#home">
            <i>◆</i>
            CareerTech{' '}
            <small style={{ font: '600 11px var(--bd)', color: '#7c3aed' }}>AI OS</small>
          </a>
          <nav id="nav" aria-label="Main" className={menuOpen ? 'open' : undefined}>
            {navLinks.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={activeNav === item.id ? 'on' : undefined}
                aria-current={activeNav === item.id ? 'true' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
            {authUser ? (
              <>
                <Link className="btn ghost sm navcta" href="/profile" onClick={() => setMenuOpen(false)}>
                  {authUser.displayName}
                </Link>
                <Link className="btn sm navcta" href="/clarity" onClick={() => setMenuOpen(false)}>
                  Dashboard
                </Link>
                <button type="button" className="btn ghost sm navcta" onClick={() => { setMenuOpen(false); void handleSignOut(); }}>
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link className="btn ghost sm navcta" href="/signin" onClick={() => setMenuOpen(false)}>
                  Sign In
                </Link>
                <Link className="btn sm navcta" href="/signup" onClick={() => setMenuOpen(false)}>
                  Get Started Free
                </Link>
              </>
            )}
          </nav>
          <div className="bar-actions">
            {authUser ? (
              <>
                <Link className="user-pill barcta" href="/profile" title="View your profile">
                  <span className="user-av" aria-hidden="true">{authUser.displayName.charAt(0).toUpperCase()}</span>
                  <span className="user-nm">{authUser.displayName}</span>
                </Link>
                <Link className="btn sm barcta" href="/clarity">
                  Dashboard →
                </Link>
                <button type="button" className="btn ghost sm barcta" onClick={() => void handleSignOut()}>
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link className="btn ghost sm barcta" href="/signin">
                  Sign In
                </Link>
                <Link className="btn sm barcta" href="/signup">
                  Get Started Free
                </Link>
              </>
            )}
          </div>
          <button
            type="button"
            className="burger"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="nav"
            onClick={() => setMenuOpen((o) => !o)}
          >
            ☰
          </button>
        </div>
      </header>

      <main id="main">
        <section className="hero" id="home" onPointerMove={handleHeroMove}>
          <div className="hw">
            <div>
              <div className="bwrap">
                <LaurelSvg />
                <span
                  className="badge"
                  onPointerMove={handleBadgeMove}
                  onPointerLeave={handleBadgeLeave}
                >
                  <svg className="flg" viewBox="0 0 28 28" width={28} height={28} aria-hidden="true">
                    <defs>
                      <clipPath id="fc">
                        <circle cx="14" cy="14" r="13" />
                      </clipPath>
                    </defs>
                    <g clipPath="url(#fc)">
                      <rect width="28" height="10" fill="#ff9933" />
                      <rect y="9" width="28" height="10" fill="#fff" />
                      <rect y="18" width="28" height="10" fill="#138808" />
                      <circle cx="14" cy="14" r="3.2" fill="none" stroke="#1a237e" strokeWidth="1" />
                      <circle cx="14" cy="14" r="0.8" fill="#1a237e" />
                    </g>
                    <circle cx="14" cy="14" r="13" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1" />
                  </svg>
                  India’s Connected CareerTech Platform
                </span>
                <LaurelSvg flipped />
              </div>

              <h1>
                Your Complete Career<span>Operating System</span>
              </h1>
              <p className="lead">
                Discover, Build, Position and Showcase Your Career with One Connected AI-Powered Platform.
              </p>
              <div className="cta">
                {authUser ? (
                  <>
                    <Link className="btn" href="/clarity">
                      Open Career Clarity Dashboard
                    </Link>
                    <Link className="btn ghost" href="/profile">
                      Profile · {authUser.displayName}
                    </Link>
                  </>
                ) : (
                  <>
                    <Link className="btn" href="/signup">
                      Get Started Free
                    </Link>
                    <Link className="btn ghost" href="/signin">
                      Sign In with Email OTP
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="chips tg" aria-label="Tagline">
              <span>Discover</span>
              <span>Build</span>
              <span>Position</span>
              <span>Showcase</span>
              <span>Grow</span>
            </div>

            <div className="heroimg" style={{ gap: '10px' }}>
              <img
                src="/assets/hero-orbit.webp"
                width={1200}
                height={595}
                fetchPriority="high"
                alt="Career Clarity, Professional Positioning and Digital Visibility engines connected in one orbit"
              />
              <img
                src="/assets/empowering-every-career-journey.png"
                alt="Empowering Every Career Journey — School Students, Graduates, Professionals, CXOs & Leaders, Founders, Organizations"
                style={{ width: '100%', height: 'auto', marginTop: '34px', animationDelay: '0.6s' }}
              />
            </div>
          </div>
        </section>

        <section className="sec" id="about">
          <div className="head rv">
            <span className="kick">The Platform</span>
            <h2>One platform. Every stage of your career.</h2>
            <p>
              CareerTech AI OS connects discovery, professional positioning and digital visibility into a single journey.
            </p>
          </div>
          <div className="grid g4">
            <div className="card rv">
              <div className="ic">🧩</div>
              <h3>Three Connected Intelligence Engines</h3>
              <p>Clarity, positioning and visibility work together, so each step feeds the next.</p>
            </div>
            <div className="card rv">
              <div className="ic">🤝</div>
              <h3>B2C + B2B Ecosystem</h3>
              <p>One platform for individuals and for the organizations that support them.</p>
            </div>
            <div className="card rv">
              <div className="ic">🧠</div>
              <h3>AI-Powered Career Intelligence</h3>
              <p>AI is built at the core to guide career decisions, not just store documents.</p>
            </div>
            <div className="card rv">
              <div className="ic">🧭</div>
              <h3>Unified Career Journey</h3>
              <p>One connected journey from first exploration to long-term growth.</p>
            </div>
          </div>
        </section>

        <section className="sec" id="engines">
          <div className="head rv">
            <span className="kick">Our Engines</span>
            <h2>The Three Intelligence Engines</h2>
            <p>Three connected engines, each built for a stage of your career.</p>
          </div>
          <div className="grid g3">
            <article className="card ec rv" id="engine-clarity" style={{ '--c': '#9b6bff' } as React.CSSProperties}>
              <img
                src="/assets/engine-01-career-clarity.jpg"
                width={1400}
                height={658}
                loading="lazy"
                alt="Career Clarity Engine illustration"
              />
              <div className="bd">
                <h3>01 · Career Clarity Engine</h3>
                <p>Discover the right career, understand your strengths and get a personalized roadmap.</p>
                <ul className="ft">
                  <li>Assessment</li>
                  <li>Career Discovery</li>
                  <li>Career Matching</li>
                  <li>Career Roadmap</li>
                </ul>
                <Link className="btn" href="/clarity">
                  Explore Engine
                </Link>
              </div>
            </article>

            <article className="card ec rv" id="engine-positioning" style={{ '--c': '#ff8a1f' } as React.CSSProperties}>
              <img
                src="/assets/engine-02-professional-positioning.jpg"
                width={1400}
                height={658}
                loading="lazy"
                alt="Professional Positioning Engine illustration"
              />
              <div className="bd">
                <h3>02 · Professional Positioning Engine</h3>
                <p>Build a job-ready professional identity that gets you noticed.</p>
                <ul className="ft">
                  <li>AI Resume Builder</li>
                  <li>ATS Analysis</li>
                  <li>LinkedIn Optimization</li>
                  <li>Interview Preparation</li>
                </ul>
                <Link className="btn" href="/positioning">
                  Explore Engine
                </Link>
              </div>
            </article>

            <article className="card ec rv" id="engine-visibility" style={{ '--c': '#2de2c8' } as React.CSSProperties}>
              <img
                src="/assets/engine-03-digital-visibility.jpg"
                width={1400}
                height={658}
                loading="lazy"
                alt="Digital Visibility Engine illustration"
              />
              <div className="bd">
                <h3>03 · Digital Visibility Engine</h3>
                <p>Showcase your skills, projects and achievements with a stunning digital identity.</p>
                <ul className="ft">
                  <li>Portfolio Builder</li>
                  <li>Personal Website</li>
                  <li>Project Showcase</li>
                  <li>Personal Branding</li>
                </ul>
                <Link className="btn" href="/visibility">
                  Explore Engine
                </Link>
              </div>
            </article>
          </div>
        </section>

        <section className="sec" id="programs">
          <div className="head rv">
            <span className="kick">Career Programs</span>
            <h2>Programs for Every Stage &amp; Organization</h2>
            <p>Tailored B2C career journeys and B2B institutional solutions powered by CareerTech AI OS.</p>
          </div>
          <div className="grid g3">
            <article className="card ec rv" style={{ '--c': '#8a3ffc', display: 'flex', flexDirection: 'column' } as React.CSSProperties}>
              <img
                src="/assets/program-01-school.png"
                alt="School Career Programs"
                loading="lazy"
                style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
              />
              <div className="bd" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <h3>School Career Programs</h3>
                <p>Structured career discovery and academic stream guidance for school learners.</p>
                <ul className="ft" style={{ flex: 1 }}>
                  <li>Potential Discovery</li>
                  <li>Stream Selection</li>
                  <li>Degree Guidance</li>
                  <li>Career Exploration</li>
                </ul>
                <Link className="btn" href="/programs/school-career">
                  Explore Program
                </Link>
              </div>
            </article>

            <article className="card ec rv" style={{ '--c': '#8a3ffc', display: 'flex', flexDirection: 'column' } as React.CSSProperties}>
              <img
                src="/assets/program-02-graduate.png"
                alt="Graduate Career Launch"
                loading="lazy"
                style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
              />
              <div className="bd" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <h3>Graduate Career Launch</h3>
                <p>Bridge the campus-to-corporate gap with readiness checks and job preparation.</p>
                <ul className="ft" style={{ flex: 1 }}>
                  <li>Career Readiness</li>
                  <li>Employability Assessment</li>
                  <li>Job Preparation</li>
                  <li>Career Launch Roadmap</li>
                </ul>
                <Link className="btn" href="/programs/graduate-career-launch">
                  Explore Program
                </Link>
              </div>
            </article>

            <article className="card ec rv" style={{ '--c': '#8a3ffc', display: 'flex', flexDirection: 'column' } as React.CSSProperties}>
              <img
                src="/assets/program-03-professional-founder.png"
                alt="Professional & Founder Growth"
                loading="lazy"
                style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
              />
              <div className="bd" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <h3>Professional &amp; Founder Growth</h3>
                <p>Strategic career transitions, leadership positioning, and founder clarity.</p>
                <ul className="ft" style={{ flex: 1 }}>
                  <li>Career Transition</li>
                  <li>Leadership Development</li>
                  <li>Professional Growth</li>
                  <li>Founder Clarity</li>
                </ul>
                <Link className="btn" href="/programs/professional-founder-growth">
                  Explore Program
                </Link>
              </div>
            </article>

            <article className="card ec rv" style={{ '--c': '#2563eb', display: 'flex', flexDirection: 'column' } as React.CSSProperties}>
              <img
                src="/assets/program-04-educational-institutions.png"
                alt="Educational Institutions"
                loading="lazy"
                style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
              />
              <div className="bd" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <h3>Educational Institutions</h3>
                <p>Campus-wide assessments, placement readiness, and student outcome analytics.</p>
                <ul className="ft" style={{ flex: 1 }}>
                  <li>Student Assessments</li>
                  <li>Career Development</li>
                  <li>Employability Programs</li>
                  <li>Institutional Analytics</li>
                </ul>
                <button
                  type="button"
                  className="btn"
                  onClick={() => showToast('Educational Institutions Program — Coming Soon')}
                >
                  Explore Program · Coming Soon
                </button>
              </div>
            </article>

            <article className="card ec rv" style={{ '--c': '#ea580c', display: 'flex', flexDirection: 'column' } as React.CSSProperties}>
              <img
                src="/assets/program-05-enterprise-workforce.png"
                alt="Enterprise Workforce"
                loading="lazy"
                style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
              />
              <div className="bd" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <h3>Enterprise Workforce</h3>
                <p>Map workforce skills, power internal mobility, and guide reskilling initiatives.</p>
                <ul className="ft" style={{ flex: 1 }}>
                  <li>Workforce Skill Mapping</li>
                  <li>Employee Development</li>
                  <li>Internal Career Mobility</li>
                  <li>Reskilling &amp; Outplacement</li>
                </ul>
                <button
                  type="button"
                  className="btn"
                  onClick={() => showToast('Enterprise Workforce Program — Coming Soon')}
                >
                  Explore Program · Coming Soon
                </button>
              </div>
            </article>

            <article className="card ec rv" style={{ '--c': '#0d9488', display: 'flex', flexDirection: 'column' } as React.CSSProperties}>
              <img
                src="/assets/program-06-incubator.png"
                alt="Incubator Programs"
                loading="lazy"
                style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
              />
              <div className="bd" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <h3>Incubator Programs</h3>
                <p>Equip early-stage founders with capability mapping, mentorship, and growth plans.</p>
                <ul className="ft" style={{ flex: 1 }}>
                  <li>Founder Assessment</li>
                  <li>Startup Capability Mapping</li>
                  <li>Mentorship Programs</li>
                  <li>Growth Roadmap</li>
                </ul>
                <button
                  type="button"
                  className="btn"
                  onClick={() => showToast('Incubator Programs — Coming Soon')}
                >
                  Explore Program · Coming Soon
                </button>
              </div>
            </article>
          </div>
        </section>

        <section className="sec">
          <div className="grid g2">
            <article className="card aud rv" id="individuals">
              <span className="kick">B2C · Individuals</span>
              <h2>For Individuals</h2>
              <p>A guided path for people at every career stage.</p>
              <ul className="al">
                <li>
                  <b>School Students</b>
                  <br />
                  Explore streams and careers early, with clear guidance.
                </li>
                <li>
                  <b>Graduates and Postgraduates</b>
                  <br />
                  Turn a degree into a focused path, from first role to specialization.
                </li>
                <li>
                  <b>Working Professionals and CXOs</b>
                  <br />
                  Reposition, reskill and strengthen your professional presence.
                </li>
                <li>
                  <b>Founders</b>
                  <br />
                  Build a credible personal brand alongside your venture.
                </li>
              </ul>
            </article>

            <article className="card aud b2b rv" id="organizations">
              <span className="kick">B2B · Organizations</span>
              <h2>For Organizations</h2>
              <p>Tools for the institutions and teams that grow careers.</p>
              <ul className="al">
                <li>
                  <b>Educational Institutions</b>
                  <br />
                  Help students move from discovery to placement readiness on one connected platform.
                </li>
                <li>
                  <b>Enterprises</b>
                  <br />
                  Support talent development, internal mobility and employer visibility.
                </li>
                <li>
                  <b>Incubators</b>
                  <br />
                  Give founders a consistent professional identity and online presence.
                </li>
              </ul>
            </article>
          </div>
        </section>

        <section className="sec" id="how-it-works">
          <div className="head rv">
            <span className="kick">How It Works</span>
            <h2>Discover → Build → Position → Showcase → Grow</h2>
            <p>One connected career journey, in simple steps.</p>
          </div>
          <ol className="steps">
            <li className="st rv">
              <i>1</i>
              <h3>Discover</h3>
              <p>Understand your strengths, interests and options.</p>
            </li>
            <li className="st rv">
              <i>2</i>
              <h3>Build</h3>
              <p>Create a strong resume and professional profile.</p>
            </li>
            <li className="st rv">
              <i>3</i>
              <h3>Position</h3>
              <p>Align your story with the roles you want, ATS and LinkedIn included.</p>
            </li>
            <li className="st rv">
              <i>4</i>
              <h3>Showcase</h3>
              <p>Present your projects and brand through a portfolio and website.</p>
            </li>
            <li className="st rv">
              <i>5</i>
              <h3>Grow</h3>
              <p>Keep refining as your goals and the market change.</p>
            </li>
          </ol>
        </section>

        <section className="sec" id="ai">
          <div className="aip">
            <div className="head rv">
              <span className="kick">AI Intelligence Ecosystem</span>
              <h2>AI Capabilities</h2>
              <p>Module 01 Career Clarity capabilities are live; Positioning &amp; Visibility modules are planned next.</p>
            </div>
            <div className="grid g3">
              <div className="ac rv">
                <span className="tag live">Live · Module 01</span>
                <h3>Career Intelligence</h3>
                <p>Insights that connect your skills, assessments, goals and opportunities.</p>
              </div>
              <div className="ac rv">
                <span className="tag live">Live · Module 01</span>
                <h3>Explainable Career Matching</h3>
                <p>Transparent, evidence-backed career and learning recommendations tailored to your profile.</p>
              </div>
              <div className="ac rv">
                <span className="tag">In development · Module 02</span>
                <h3>NLP-powered Resume Analysis</h3>
                <p>Resume feedback and ATS-readiness checks.</p>
              </div>
              <div className="ac rv">
                <span className="tag live">Live · Module 01</span>
                <h3>AI Career Copilot</h3>
                <p>A grounded guide that turns your goal into a plan using Career Knowledge RAG.</p>
              </div>
              <div className="ac rv">
                <span className="tag live">Live · Module 01</span>
                <h3>Specialized AI Agents</h3>
                <p>Five LangGraph agents for discovery, assessment support, matching, skill gaps and roadmaps.</p>
              </div>
              <div className="ac rv">
                <span className="tag live">Live · Module 01</span>
                <h3>Personalized Career Roadmaps</h3>
                <p>Step-by-step plans with milestones and projects that adapt as you progress.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="sec" id="cta">
          <div className="cta2 rv">
            <h2>Your Next Career Chapter Starts Here.</h2>
            <p>Module 01 (Career Clarity Engine) is live. Explore your assessments, matches and roadmap now.</p>
            <Link className="btn w" href="/clarity">
              Launch Career Clarity Engine
            </Link>
          </div>
        </section>
      </main>

      <footer>
        <div className="fg">
          <div>
            <a className="logo" href="#home">
              <i>◆</i>CareerTech AI OS
            </a>
            <p>One connected, AI-powered platform to discover, build, position and showcase your career.</p>
            <p className="sm">
              Contact: <span>contact@careertech.ai</span>
            </p>
          </div>
          <div>
            <h4>Navigate</h4>
            <ul>
              <li><a href="#home">Home</a></li>
              <li><a href="#engines">Our Engines</a></li>
              <li><a href="#individuals">For Individuals</a></li>
              <li><a href="#organizations">For Organizations</a></li>
              <li><a href="#how-it-works">How It Works</a></li>
              <li><a href="#about">About</a></li>
            </ul>
          </div>
          <div>
            <h4>Engines</h4>
            <ul>
              <li><Link href="/clarity">Career Clarity (Live)</Link></li>
              <li><Link href="/positioning">Professional Positioning (Live)</Link></li>
              <li><Link href="/visibility">Digital Visibility (Live)</Link></li>
            </ul>
          </div>
          <div>
            <h4>Audiences</h4>
            <ul>
              <li><a href="#individuals">B2C · Individuals</a></li>
              <li><a href="#organizations">B2B · Organizations</a></li>
              <li>
                <a
                  href="#privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    showToast('Privacy Policy — Coming Soon');
                  }}
                >
                  Privacy Policy
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="fb">
          <span>© 2026 CareerTech AI OS. All rights reserved.</span>
          <span>Module 01 · Career Clarity Engine</span>
        </div>
      </footer>

      <div id="toast" role="status" className={toastMsg ? 'show' : undefined}>
        {toastMsg ?? ''}
      </div>
    </div>
  );
}
