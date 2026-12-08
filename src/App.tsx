import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useNativeStrip } from './useNativeStrip';
import {
  certificationCategoryOrder,
  certifications,
  email,
  projects,
  skillGroups,
  timeline,
  type Certification,
  type CertificationCategory,
  type Project,
  type ProjectCaseStudy,
  type ProjectStatus,
  type SkillItem,
  type TimelineBadge,
} from './data';
import { ErrorBoundary, NotFoundScreen, parseRoute } from './errors';
import type { RouteState } from './errors';
import { getRouteMeta } from './seo';
import {
  SiJavascript,
  SiTypescript,
  SiPython,
  SiHtml5,
  SiCss,
  SiReact,
  SiNextdotjs,
  SiTailwindcss,
  SiNodedotjs,
  SiExpress,
  SiLaravel,
  SiCodeigniter,
  SiJsonwebtokens,
  SiMysql,
  SiMariadb,
  SiSqlite,
  SiDocker,
  SiGit,
  SiGithub,
  SiRailway,
  SiVercel,
  SiLinux,
  SiOpenjdk,
  SiClaude,
  SiXampp,
  SiPhp,
  SiExpo,
  SiCplusplus,
  SiSharp,
  SiHostinger,
  SiCursor,
  SiOpencode,
} from 'react-icons/si';
import { FaWindows, FaDatabase, FaDesktop, FaKey, FaShieldAlt, FaNetworkWired, FaProjectDiagram, FaChartLine, FaChartArea, FaChartBar, FaChartPie, FaBrain } from 'react-icons/fa';

gsap.registerPlugin(ScrollTrigger);

type Theme = 'dark' | 'light';
type ThemeMode = 'system' | 'light' | 'dark';
type Toast = { id: number; message: string };
type PaletteCommand = { id: string; label: string; group: string; hint?: string; action: () => void };

const THEME_KEY = 'jedv-theme';
const THEME_COLORS: Record<Theme, string> = { dark: '#0A0A0A', light: '#f7f7f7' };

// Single theme hook: mode is system/light/dark (default system), resolved
// is the applied value. Only explicit light/dark persist; system removes
// the key. SSR-safe: no window access outside effects and guarded reads.
function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'system';
    try {
      const stored = window.localStorage.getItem(THEME_KEY);
      return stored === 'light' || stored === 'dark' ? stored : 'system';
    } catch {
      return 'system';
    }
  });
  const [systemDark, setSystemDark] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  ));
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  const resolved: Theme = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;
  useEffect(() => {
    const root = document.documentElement;
    // Swap with transitions suppressed so all surfaces (including those
    // with hover transitions, like project cards) flip in the same paint
    // instead of lagging behind. Removed after two frames; hover transitions
    // after that are unaffected.
    root.classList.add('theme-instant');
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[resolved]);
    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => root.classList.remove('theme-instant'));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [resolved]);
  const select = (next: ThemeMode) => {
    setMode(next);
    try {
      if (next === 'system') window.localStorage.removeItem(THEME_KEY);
      else window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private mode: keep the choice in memory for this session.
    }
  };
  return { mode, resolved, select };
}

// All scroll-tracked sections (nav highlights the nearest preceding nav item).
const sectionOrder = ['hero', 'about', 'skills', 'github', 'projects', 'experience', 'certifications', 'contact'];
const navSectionFor: Record<string, string> = {
  hero: 'about',
  about: 'about',
  skills: 'about',
  github: 'projects',
  projects: 'projects',
  experience: 'experience',
  certifications: 'certifications',
  contact: 'contact',
};

const navItems = [
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'contact', label: 'Contact' },
];

// Retain the current section within a 24px boundary band to avoid chatter.
function readActiveNav(current: string): string {
  const vh = window.innerHeight;
  if (window.scrollY + vh >= document.documentElement.scrollHeight - 2) return 'contact';
  const line = vh * 0.35;
  const ranges = new Map<string, { top: number; bottom: number }>();
  let candidate = 'hero';
  for (const id of sectionOrder) {
    const section = document.getElementById(id);
    if (!section) continue;
    const rect = section.getBoundingClientRect();
    const nav = id;
    const previous = ranges.get(nav);
    ranges.set(nav, { top: Math.min(previous?.top ?? rect.top, rect.top), bottom: Math.max(previous?.bottom ?? rect.bottom, rect.bottom) });
    if (rect.top <= line) candidate = nav;
  }
  const previous = ranges.get(current);
  if (candidate !== current && previous && previous.top - 24 <= line && previous.bottom + 24 >= line) return current;
  return candidate;
}

const CERT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatCertDate(date: string): string {
  const [year, month, day] = date.split('-');
  const label = `${CERT_MONTHS[Number(month) - 1]} ${year}`;
  return day ? `${Number(day)} ${label}` : label;
}

function categorySlug(category: string): string {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function ArrowUpRight() {
  return <span aria-hidden="true" className="arrow-icon">↗</span>;
}

function SocialIcon({ network }: { network: 'github' | 'facebook' | 'linkedin' }) {
  const paths = {
    github: 'M12 2.5a9.5 9.5 0 0 0-3 18.51c.48.09.66-.21.66-.46v-1.67c-2.68.58-3.25-1.13-3.25-1.13-.44-1.11-1.08-1.41-1.08-1.41-.88-.6.07-.59.07-.59.97.07 1.48 1 1.48 1 .86 1.48 2.25 1.05 2.8.8.09-.62.34-1.05.61-1.29-2.14-.24-4.39-1.07-4.39-4.77 0-1.05.37-1.9 1-2.57-.1-.24-.43-1.22.1-2.54 0 0 .82-.26 2.61.98a9.08 9.08 0 0 1 4.74 0c1.79-1.24 2.61-.98 2.61-.98.53 1.32.2 2.3.1 2.54.63.67 1 1.52 1 2.57 0 3.71-2.26 4.52-4.41 4.76.35.3.65.9.65 1.82v2.48c0 .25.17.55.66.46A9.5 9.5 0 0 0 12 2.5Z',
    facebook: 'M13.5 21v-8h2.75l.41-3h-3.16V8.08c0-.87.24-1.46 1.5-1.46h1.81V3.94c-.31-.04-1.38-.14-2.61-.14-2.58 0-4.35 1.58-4.35 4.48V10H7.08v3h2.77v8h3.65Z',
    linkedin: 'M5.1 7.24a2.12 2.12 0 1 0 0-4.24 2.12 2.12 0 0 0 0 4.24ZM3.3 20.99h3.6V9.25H3.3v11.74ZM9.17 9.25h3.45v1.6h.05c.48-.92 1.66-1.89 3.42-1.89 3.66 0 4.34 2.41 4.34 5.55v6.48h-3.6v-5.75c0-1.37-.03-3.13-1.91-3.13-1.91 0-2.2 1.49-2.2 3.02v5.86H9.17V9.25Z',
  };
  return <svg className="social-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[network]} /></svg>;
}

function FigmaIcon() {
  return <svg className="figma-icon" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M7 2h5v6H7a3 3 0 1 1 0-6Z" /><path d="M12 2h3a3 3 0 1 1 0 6h-3V2Z" /><path d="M7 8h5v6H7a3 3 0 1 1 0-6Z" /><path d="M12 8h3a3 3 0 1 1 0 6h-3V8Z" /><path d="M7 14h5v3a3 3 0 1 1-5-3Z" /></svg>;
}

function SkillIcon({ name }: { name: string }) {
  const n = name.toLowerCase();
  // Brand marks where they exist, monochrome; generic FA glyphs for
  // concepts/algorithms with no brand logo so no pill looks empty.
  const wrap = (icon: ReactNode) => <span className="skill-icon" aria-hidden="true">{icon}</span>;
  if (n.includes('javascript') && !n.includes('typescript')) return wrap(<SiJavascript />);
  if (n.includes('typescript')) return wrap(<SiTypescript />);
  if (n === 'java') return wrap(<SiOpenjdk />);
  if (n === 'c#' || n.includes('c#')) return wrap(<SiSharp />);
  if (n.includes('c++')) return wrap(<SiCplusplus />);
  if (n.includes('python')) return wrap(<SiPython />);
  if (n === 'php') return wrap(<SiPhp />);
  if (n.includes('html')) return wrap(<SiHtml5 />);
  if (n.includes('css') && n.includes('tailwind')) return wrap(<SiTailwindcss />);
  if (n.includes('css')) return wrap(<SiCss />);
  if (n.includes('sql') && !n.includes('mysql') && !n.includes('sqlite') && !n.includes('mariadb')) return wrap(<FaDatabase />);
  if (n.includes('react native')) return wrap(<SiExpo />);
  if (n.includes('react')) return wrap(<SiReact />);
  if (n.includes('next.js')) return wrap(<SiNextdotjs />);
  if (n.includes('java swing')) return wrap(<FaDesktop />);
  if (n.includes('express')) return wrap(<SiExpress />);
  if (n.includes('node')) return wrap(<SiNodedotjs />);
  if (n.includes('laravel')) return wrap(<SiLaravel />);
  if (n.includes('codeigniter')) return wrap(<SiCodeigniter />);
  if (n.includes('jwt')) return wrap(<SiJsonwebtokens />);
  if (n.includes('bcrypt')) return wrap(<FaKey />);
  if (n === 'mysql') return wrap(<SiMysql />);
  if (n.includes('mariadb')) return wrap(<SiMariadb />);
  if (n.includes('sqlite')) return wrap(<SiSqlite />);
  if (n.includes('aes') || n.includes('encryption')) return wrap(<FaShieldAlt />);
  if (n.includes('docker')) return wrap(<SiDocker />);
  if (n === 'git / github') return wrap(<SiGithub />);
  if (n.includes('github')) return wrap(<SiGithub />);
  if (n.includes('git')) return wrap(<SiGit />);
  if (n.includes('railway')) return wrap(<SiRailway />);
  if (n.includes('hostinger')) return wrap(<SiHostinger />);
  if (n.includes('vercel')) return wrap(<SiVercel />);
  if (n.includes('linux')) return wrap(<SiLinux />);
  if (n.includes('windows')) return wrap(<FaWindows />);
  if (n.includes('xampp') || n.includes('lampp')) return wrap(<SiXampp />);
  if (n.includes('figma')) return wrap(<FigmaIcon />);
  if (n.includes('network')) return wrap(<FaNetworkWired />);
  if (n.includes('data model')) return wrap(<FaProjectDiagram />);
  if (n.includes('power bi')) return wrap(<FaChartBar />);
  if (n.includes('tableau')) return wrap(<FaChartPie />);
  if (n.includes('forecast')) return wrap(<FaChartLine />);
  if (n.includes('sarima')) return wrap(<FaChartArea />);
  if (n.includes('xgboost')) return wrap(<FaBrain />);
  if (n.includes('claude')) return wrap(<SiClaude />);
  if (n.includes('opencode')) return wrap(<SiOpencode />);
  if (n.includes('cursor')) return wrap(<SiCursor />);
  // generic fallback - first letter in a tiny badge
  return wrap(<span style={{width:'100%',height:'100%',display:'grid',placeItems:'center',border:'1px solid currentColor',fontSize:'0.62em',fontWeight:800,lineHeight:1}}>{name.trim()[0]?.toUpperCase()}</span>);
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="section-label"><span className="label-dot" aria-hidden="true" />{children}</p>;
}

function StatusBadge({ status }: { status: ProjectStatus }) {
  return <span className={`status-badge status-${status.toLowerCase().replace(' ', '-')}`}><span className="status-dot" aria-hidden="true" />{status}</span>;
}

function ThemeGlyph({ kind }: { kind: ThemeMode }) {
  const props = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'square' as const, 'aria-hidden': true };
  if (kind === 'light') {
    return <svg {...props}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4" /></svg>;
  }
  if (kind === 'dark') {
    return <svg {...props}><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></svg>;
  }
  return <svg {...props}><rect x="2" y="3" width="20" height="13" /><path d="M8 21h8M12 17v4" /></svg>;
}

function App({ initialPath }: { initialPath?: string } = {}) {
  const { mode: themeMode, select: selectThemeMode } = useTheme();
  const [activeSection, setActiveSection] = useState('hero');
  const activeSectionRef = useRef('hero');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [selectedCommand, setSelectedCommand] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [reducedMotion, setReducedMotion] = useState(false);
  // STEP 1 (UI layer): static-host route. No router in this app — the path is
  // read once (SSR-safe) and re-read on popstate. Unknown paths → 404 screen.
  const [route, setRoute] = useState<RouteState>(() => parseRoute(initialPath));
  const paletteInputRef = useRef<HTMLInputElement>(null);
  const resumeDownloadRef = useRef<HTMLAnchorElement>(null);
  const homePositionRef = useRef<{ y: number; index?: number } | null>(null);
  const pendingPositionRef = useRef<{ y: number; index?: number } | null>(null);
  const projectsTriggerRef = useRef<ScrollTrigger | null>(null);
  const projectDeckIndexRef = useRef(0);
  const projectDeckSettleRef = useRef<(() => void) | null>(null);
  const projectsFrameRef = useRef<HTMLDivElement>(null);
  const projectListRef = useRef<HTMLDivElement>(null);
  const [activeProject, setActiveProject] = useState(0);
  const toastId = useRef(0);
  // Active theme-switch view transition, if any. A new toggle skips it
  // first so rapid clicks never stack and the switching attribute below
  // cannot get stuck.
  const transitionRef = useRef<ViewTransition | null>(null);
  const isHome = route.kind === 'home' || route.kind === 'section';
  const projectStrip = useNativeStrip('.project-card', isHome);
  const caseStudyProject = route.kind === 'project'
    ? projects.find((project) => project.id === route.slug) ?? null
    : null;
  const missingPath = route.kind === 'missing'
    ? route.path
    : route.kind === 'project' && !caseStudyProject
      ? `/projects/${route.slug}`
      : null;
  const caseStudyProjects = projects.filter(
    (project): project is Project & { caseStudy: ProjectCaseStudy } => Boolean(project.caseStudy),
  );
  const nextCaseStudy = caseStudyProject
    ? caseStudyProjects[(caseStudyProjects.findIndex((project) => project.id === caseStudyProject.id) + 1) % caseStudyProjects.length]
    : null;
  // Scroll-spy click lock: set on nav/rail/palette jumps, cleared on
  // scrollend or a timeout fallback, so the spy cannot override the click
  // while the smooth scroll is still traveling.
  const spyLockRef = useRef(false);
  const spyTimerRef = useRef(0);
  const lockSpy = (navId: string, duration = 800) => {
    activeSectionRef.current = navId;
    setActiveSection(navId);
    spyLockRef.current = true;
    window.clearTimeout(spyTimerRef.current);
    spyTimerRef.current = window.setTimeout(() => { spyLockRef.current = false; }, duration);
  };

  const notify = (message: string) => {
    const id = toastId.current + 1;
    toastId.current = id;
    setToasts((current) => [...current, { id, message }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3200);
  };

  const scrollToSection = (id: string, _label: string, projectIndex = 0) => {
    const el = document.getElementById(id);
    if (!el) {
      // From a case-study page the home sections are not mounted yet. Route
      // home first, then retry after the home DOM exists. Checking #hero (not
      // closure state) avoids a stale-route recursion loop.
      if (!document.getElementById('hero')) {
        window.history.pushState({}, '', '/');
        setRoute({ kind: 'home' });

        setPaletteOpen(false);
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => scrollToSection(id, _label, projectIndex));
        });
      } else {

        setPaletteOpen(false);
      }
      return;
    }
    let scrollTarget: number | null = null;
    if (id === 'projects') {
      const trigger = projectsTriggerRef.current;
      if (trigger && projects.length > 1) {
        const progress = projectIndex / (projects.length - 1);
        scrollTarget = trigger.start + progress * (trigger.end - trigger.start);
      } else projectStrip.goTo(projectIndex, 'instant');
    }
    lockSpy(id, 650);
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    const header = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 69;
    window.scrollTo({ top: scrollTarget ?? el.getBoundingClientRect().top + window.scrollY - header - 16, behavior: reducedMotion ? 'instant' : 'smooth' });
    setPaletteOpen(false);
  };

  const applyTheme = (next: ThemeMode, anchor?: HTMLElement | 'center' | null) => {
    if (next === themeMode) {
      notify(`Already in ${next}`);
      return;
    }
    const run = () => {
      selectThemeMode(next);
      notify(`Theme: ${next}`);
    };
    // Explicit toggle clicks only: OS-driven system changes and first
    // load flow through the theme effect instead and stay instant.
    if (
      typeof document === 'undefined' ||
      typeof document.startViewTransition !== 'function' ||
      reducedMotion
    ) {
      run();
      return;
    }
    const root = document.documentElement;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    let from: string;
    if (anchor instanceof HTMLElement) {
      const rect = anchor.getBoundingClientRect();
      from = `inset(${Math.max(0, rect.top)}px ${Math.max(0, viewportWidth - rect.right)}px ${Math.max(0, viewportHeight - rect.bottom)}px ${Math.max(0, rect.left)}px)`;
    } else {
      from = `inset(${viewportHeight / 2}px ${viewportWidth / 2}px ${viewportHeight / 2}px ${viewportWidth / 2}px)`;
    }
    try {
      transitionRef.current?.skipTransition();
    } catch {
      // A finished transition has nothing to skip.
    }
    root.setAttribute('data-theme-switching', '');
    root.style.setProperty('--theme-wipe-from', from);
    let transition: ViewTransition;
    try {
      transition = document.startViewTransition(() => {
        flushSync(() => selectThemeMode(next));
      });
    } catch {
      root.removeAttribute('data-theme-switching');
      run();
      return;
    }
    transitionRef.current = transition;
    notify(`Theme: ${next}`);
    const settle = () => {
      if (transitionRef.current === transition) {
        transitionRef.current = null;
        root.removeAttribute('data-theme-switching');
        const applied = root.dataset.theme === 'light' ? 'light' : 'dark';
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[applied]);
      }
    };
    transition.finished.then(settle, settle);
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const helper = document.createElement('textarea');
      helper.value = email;
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      document.execCommand('copy');
      helper.remove();
    }
    notify('Email copied');
  };

  const openCaseStudy = (project: Project) => {
    // Cancel any native navigation still in flight before replacing its DOM.
    window.scrollTo({ top: window.scrollY, behavior: 'instant' });
    if (isHome) {
      homePositionRef.current = { y: window.scrollY, index: projectStrip.active };
      window.history.replaceState({ ...window.history.state, portfolioPosition: homePositionRef.current }, '', window.location.href);
    }
    pendingPositionRef.current = { y: 0 };
    window.history.pushState({}, '', `/projects/${project.id}`);
    setRoute({ kind: 'project', slug: project.id });

    setPaletteOpen(false);
  };

  // The visible résumé controls are real anchors. This helper only lets the
  // command palette trigger the same anchor, so the download path stays one
  // semantic element instead of a second JS-created link.
  const downloadResume = () => {
    resumeDownloadRef.current?.click();
    notify('Résumé download started');
  };

  const previewResume = () => {
    window.open('/resume/Joed_De_Villa_Resume.pdf', '_blank', 'noopener,noreferrer');
    notify('Opening résumé preview');
  };

  const openProject = (project: Project) => {
    scrollToSection('projects', 'Projects', projects.indexOf(project));
  };

  const goToProject = (index: number) => {
    const trigger = projectsTriggerRef.current;
    if (trigger && projects.length > 1) {
      const progress = Math.max(0, Math.min(projects.length - 1, index)) / (projects.length - 1);
      window.scrollTo({ top: trigger.start + progress * (trigger.end - trigger.start), behavior: reducedMotion ? 'instant' : 'smooth' });
      return;
    }
    projectStrip.goTo(index);
  };

  // Pin and stack the project cards for pointer driven desktop layouts. Touch
  // devices keep native horizontal scrolling, including unfolded foldables.
  useLayoutEffect(() => {
    if (!isHome) return undefined;
    const frame = projectsFrameRef.current;
    const list = projectListRef.current;
    if (!frame || !list) return undefined;
    const cards = Array.from(list.querySelectorAll<HTMLElement>('.project-card'));
    const media = gsap.matchMedia();
    media.add('(min-width: 701px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const contents = cards.map((card) => card.querySelector<HTMLElement>('.project-card-content')).filter((item): item is HTMLElement => Boolean(item));
      if (cards.length < 2) {
        gsap.set(cards, { clearProps: 'all' });
        gsap.set(contents, { clearProps: 'all' });
        return undefined;
      }
      const getProjectDistance = () => (cards.length - 1) * Math.max(list.clientHeight * 1.15, 500);
      const canonicalCardState = (cardIndex: number, activeIndex: number) => {
        if (cardIndex === activeIndex) return { autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: 0, zIndex: 30 };
        if (cardIndex < activeIndex) return { autoAlpha: 1, x: -34, y: -16, scale: 0.93, rotation: -2.5, zIndex: 0 };
        const depth = cardIndex - activeIndex;
        return { autoAlpha: 1, x: 0, y: depth === 1 ? 12 : 24, scale: depth === 1 ? 0.965 : depth === 2 ? 0.935 : 0.94, rotation: 0, zIndex: depth === 1 ? 20 : depth === 2 ? 10 : 0 };
      };
      const setActiveCard = (activeIndex: number, duration: number) => {
        projectDeckIndexRef.current = activeIndex;
        setActiveProject(activeIndex);
        cards.forEach((card, cardIndex) => {
          gsap.to(card, { ...canonicalCardState(cardIndex, activeIndex), duration, ease: 'power2.out', overwrite: true });
          const content = contents[cardIndex];
          if (content) gsap.to(content, { autoAlpha: cardIndex === activeIndex ? 1 : 0, duration, ease: 'power2.out', overwrite: true });
        });
      };
      const indexFromProgress = (progress: number) => Math.max(0, Math.min(cards.length - 1, Math.round(progress * (cards.length - 1))));
      gsap.set(cards, { autoAlpha: 1, x: 0, y: 0, scale: 0.94, rotation: 0, zIndex: 0 });
      gsap.set(contents, { autoAlpha: 0 });
      setActiveCard(0, 0);
      projectDeckSettleRef.current = () => setActiveCard(indexFromProgress(projectsTriggerRef.current?.progress ?? 0), 0);
      const projectTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: frame,
          start: 'top top',
          end: () => `+=${getProjectDistance()}`,
          pin: true,
          pinSpacing: true,
          scrub: 0.35,
          snap: { snapTo: 1 / Math.max(cards.length - 1, 1), duration: { min: 0.12, max: 0.2 }, delay: 0.08, ease: 'power2.out', directional: false, onComplete: () => projectDeckSettleRef.current?.() },
          onUpdate: (self) => {
            const next = indexFromProgress(self.progress);
            if (next !== projectDeckIndexRef.current) setActiveCard(next, 0.35);
          },
          onScrubComplete: () => projectDeckSettleRef.current?.(),
          onRefresh: () => projectDeckSettleRef.current?.(),
          invalidateOnRefresh: true,
          anticipatePin: 1,
          refreshPriority: 2,
          id: 'projects-reveal',
        },
      });
      projectsTriggerRef.current = projectTimeline.scrollTrigger ?? null;
      ScrollTrigger.refresh();
      return () => {
        if (projectsTriggerRef.current?.vars.id === 'projects-reveal') projectsTriggerRef.current = null;
        projectDeckSettleRef.current = null;
        projectDeckIndexRef.current = 0;
        gsap.set(cards, { clearProps: 'all' });
        gsap.set(contents, { clearProps: 'all' });
      };
    });
    return () => media.revert();
  }, [isHome, projects.length]);

  useEffect(() => {
    const onDeckKeys = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (target?.isContentEditable || document.querySelector('.command-palette, .inspection-dialog')) return;
      const trigger = projectsTriggerRef.current;
      if (!trigger || window.scrollY < trigger.start - 2 || window.scrollY > trigger.end + 2) return;
      const count = projectListRef.current?.querySelectorAll('.project-card').length ?? 0;
      if (count < 2) return;
      const current = Math.round(trigger.progress * (count - 1));
      const next = Math.max(0, Math.min(count - 1, current + (event.key === 'ArrowDown' ? 1 : -1)));
      if (next === current) return;
      event.preventDefault();
      window.scrollTo({ top: trigger.start + (next / (count - 1)) * (trigger.end - trigger.start), behavior: 'auto' });
    };
    window.addEventListener('keydown', onDeckKeys);
    return () => window.removeEventListener('keydown', onDeckKeys);
  }, []);

  // STEP 2: keep --header-h in sync with the real sticky header height.
  // 69px CSS fallback covers pre-JS / no-header cases. Refresh pins once
  // fonts land so heading metrics can't shift the pin under the header.
  useEffect(() => {
    const syncHeaderHeight = () => {
      const height = Math.ceil(document.querySelector('.site-header')?.getBoundingClientRect().height ?? 69);
      document.documentElement.style.setProperty('--header-h', `${height}px`);
    };
    syncHeaderHeight();
    window.addEventListener('resize', syncHeaderHeight);
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) {
        syncHeaderHeight();
      }
    }).catch(() => undefined);
    return () => {
      cancelled = true;
      window.removeEventListener('resize', syncHeaderHeight);
    };
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(mediaQuery.matches);
    updateMotion();
    mediaQuery.addEventListener('change', updateMotion);
    return () => mediaQuery.removeEventListener('change', updateMotion);
  }, []);

  // Hero intro — runs once on mount, no delay. Case-study pages skip it.
  useEffect(() => {
    if (!isHome) return undefined;
    if (reducedMotion) {
      gsap.set(['.hero-kicker', '.hero-index', '#hero-title', '.hero-role', '.hero-intro', '.hero-credential', '.hero-actions .button', '.hero-portrait', '.hero-footer'], { clearProps: 'all' });
      return undefined;
    }
    const ctx = gsap.context(() => {
      // ensure starting state is hidden (in case CSS left it visible)
      gsap.set(['.hero-kicker', '.hero-index', '#hero-title', '.hero-role', '.hero-intro', '.hero-credential', '.hero-actions .button', '.hero-portrait', '.hero-footer'], { autoAlpha: 1 });
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.hero-kicker', { y: 14, autoAlpha: 0, duration: 0.45 }, 0)
        .from('.hero-index', { y: 14, autoAlpha: 0, duration: 0.45 }, 0.07)
        .from('#hero-title', { y: 32, autoAlpha: 0, duration: 0.7 }, 0.1)
        .from('.hero-role', { y: 12, autoAlpha: 0, duration: 0.45 }, 0.28)
        .from('.hero-intro', { y: 14, autoAlpha: 0, duration: 0.5 }, 0.34)
        .from('.hero-credential', { y: 10, autoAlpha: 0, duration: 0.4 }, 0.4)
        .from('.hero-actions .button', { y: 12, autoAlpha: 0, duration: 0.4, stagger: 0.07 }, 0.42)
        .from('.hero-portrait', { y: 22, autoAlpha: 0, scale: 0.97, duration: 0.6 }, 0.22)
        .from('.hero-footer', { autoAlpha: 0, duration: 0.35 }, 0.55);
    });
    return () => ctx.revert();
  }, [reducedMotion, isHome]);

  useEffect(() => {
    if (!isHome) return undefined;
    let raf = 0;
    const updateActiveSection = () => {
      raf = 0;
      if (spyLockRef.current) return;
      const next = readActiveNav(activeSectionRef.current);
      if (next !== activeSectionRef.current) {
        activeSectionRef.current = next;
        setActiveSection(next);
      }
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateActiveSection);
    };
    const onScrollEnd = () => {
      spyLockRef.current = false;
      window.clearTimeout(spyTimerRef.current);
      updateActiveSection();
    };
    updateActiveSection();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', onScrollEnd);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', onScrollEnd);
      window.cancelAnimationFrame(raf);
      window.clearTimeout(spyTimerRef.current);
    };
  }, [isHome]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(true);
      }
      if (event.key === 'Escape') {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  useEffect(() => {
    if (paletteOpen) {
      const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setPaletteQuery('');
      setSelectedCommand(0);
      const focusTimer = window.setTimeout(() => paletteInputRef.current?.focus(), 40);
      const trapFocus = (event: KeyboardEvent) => {
        if (event.key !== 'Tab') return;
        const controls = Array.from(document.querySelectorAll<HTMLElement>('.command-palette button, .command-palette input'));
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      };
      window.addEventListener('keydown', trapFocus);
      // STEP 2: lock body scroll while the palette is open (restored on close).
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
        window.clearTimeout(focusTimer);
        window.removeEventListener('keydown', trapFocus);
        if (previousFocus?.isConnected && !previousFocus.closest('[inert]')) previousFocus.focus({ preventScroll: true });
        else document.querySelector<HTMLElement>('.command-trigger')?.focus({ preventScroll: true });
      };
    }
    return undefined;
  }, [paletteOpen]);

  // STEP 1 (UI layer): route helpers. Scroll nav never touches history, so
  // these only run for deep links, back/forward, and the 404 screen.
  const goHome = () => {
    window.history.pushState({}, '', '/');
    setRoute({ kind: 'home' });
    activeSectionRef.current = 'hero';
    setActiveSection('hero');

    setPaletteOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const goToSlug = (slug: string, label: string) => {
    window.history.pushState({}, '', `/${slug}`);
    setRoute({ kind: 'section', id: slug, label });

    setPaletteOpen(false);
  };

  const openPaletteFrom404 = () => {
    window.history.pushState({}, '', '/');
    setRoute({ kind: 'home' });
    window.scrollTo({ top: 0, behavior: 'auto' });
    setPaletteOpen(true);
  };

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      window.scrollTo({ top: window.scrollY, behavior: 'instant' });
      pendingPositionRef.current = event.state?.portfolioPosition ?? { y: 0 };
      setRoute(parseRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Deep link: jump straight to the section (pins exist after mount).
  useEffect(() => {
    if (route.kind === 'section') {
      scrollToSection(route.id, route.label);
    }
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (route.kind === 'project') {
      activeSectionRef.current = 'projects';
      setActiveSection('projects');
    }
  }, [route]);

  // Keep the document head in sync on client-side navigation. The build
  // prerenders the same metadata for each case-study URL (see scripts/prerender.mjs),
  // so crawlers and the hydrated client agree.
  useEffect(() => {
    if (missingPath) {
      document.title = '404 // ROUTE NOT FOUND: JEDV';
      return;
    }
    const meta = getRouteMeta(route.kind === 'project' ? `/projects/${route.slug}` : '/');
    document.title = meta.title;
    const setMeta = (selector: string, value: string) => {
      document.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', value);
    };
    setMeta('meta[name="description"]', meta.description);
    setMeta('meta[property="og:title"]', meta.ogTitle);
    setMeta('meta[property="og:description"]', meta.ogDescription);
    setMeta('meta[property="og:url"]', meta.canonical);
    setMeta('meta[property="og:type"]', meta.ogType);
    setMeta('meta[name="twitter:title"]', meta.ogTitle);
    setMeta('meta[name="twitter:description"]', meta.ogDescription);
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = meta.canonical;
    const existing = document.querySelector<HTMLScriptElement>('script[data-route-jsonld]');
    if (meta.jsonLd) {
      const script = existing ?? document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.routeJsonld = 'true';
      script.textContent = JSON.stringify(meta.jsonLd);
      if (!existing) document.head.appendChild(script);
    } else if (existing) {
      existing.remove();
    }
  }, [route, missingPath]);

  // STEP 1 (UI layer): global handlers surface a toast instead of failing
  // silently. Step 2 rewires these to the useToast() manager.
  useEffect(() => {
    const pushFault = (message: string) => {
      const id = toastId.current + 1;
      toastId.current = id;
      setToasts((current) => [...current, { id, message }]);
      window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3200);
    };
    const onError = (event: ErrorEvent) => {
      pushFault(`ERR // ${event.message || 'unexpected fault'}`);
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason instanceof Error ? event.reason.message : String(event.reason ?? 'unhandled rejection');
      pushFault(`ERR // ${reason}`);
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  // Restore page and local strip positions independently after route changes.
  useLayoutEffect(() => {
    const position = pendingPositionRef.current;
    if (!position) return undefined;
    pendingPositionRef.current = null;
    const frame = window.requestAnimationFrame(() => {
      if (isHome && position.index !== undefined) projectStrip.goTo(position.index, 'instant');
      window.scrollTo({ top: position.y, behavior: 'instant' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [route, isHome]);

  useEffect(() => {
    if (!isHome || reducedMotion || !('IntersectionObserver' in window)) return undefined;
    const main = document.querySelector('main');
    const context = gsap.context(() => {}, main ?? undefined);
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        context.add(() => gsap.fromTo(entry.target, { opacity: 0.8 }, { opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'opacity', overwrite: true }));
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1 });
    main?.querySelectorAll('.section-heading-row').forEach((heading) => observer.observe(heading));
    return () => { observer.disconnect(); context.revert(); };
  }, [isHome, reducedMotion]);

  const commands: PaletteCommand[] = [
    ...navItems.map((item) => ({ id: `jump-${item.id}`, label: item.label, group: 'Jump to', hint: `/${item.id}`, action: () => scrollToSection(item.id, item.label) })),
    { id: 'jump-skills', label: 'Skills', group: 'Jump to', hint: '/skills', action: () => scrollToSection('skills', 'Skills') },
    { id: 'theme-system', label: 'Theme: System', group: 'Actions', hint: 'theme', action: () => applyTheme('system', 'center') },
    { id: 'theme-light', label: 'Theme: Light', group: 'Actions', hint: 'theme', action: () => applyTheme('light', 'center') },
    { id: 'theme-dark', label: 'Theme: Dark', group: 'Actions', hint: 'theme', action: () => applyTheme('dark', 'center') },
    { id: 'copy-email', label: 'Copy email address', group: 'Actions', hint: 'copy', action: copyEmail },
    { id: 'preview-resume', label: 'Preview résumé', group: 'Actions', hint: 'open', action: previewResume },
    { id: 'download-resume', label: 'Download résumé', group: 'Actions', hint: 'save', action: downloadResume },
    ...projects.map((project) => ({ id: `project-${project.id}`, label: project.title, group: 'Projects', hint: project.status, action: () => openProject(project) })),
    ...caseStudyProjects.map((project) => ({ id: `case-${project.id}`, label: `Case study: ${project.title}`, group: 'Case studies', hint: 'read', action: () => openCaseStudy(project) })),
  ];

  const matchingCommands = commands
    .filter((command) => `${command.label} ${command.group} ${command.hint ?? ''}`.toLowerCase().includes(paletteQuery.toLowerCase()))
    .map((command) => ({ ...command, action: () => { setPaletteOpen(false); command.action(); } }));

  const handlePaletteKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedCommand((current) => Math.min(current + 1, Math.max(matchingCommands.length - 1, 0)));
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedCommand((current) => Math.max(current - 1, 0));
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      matchingCommands[selectedCommand]?.action();
    }
  };

  return (
    <div className="site-shell">
      <div className="noise-layer" aria-hidden="true" />
      <Header scrollToSection={scrollToSection} themeMode={themeMode} onTheme={applyTheme} onCommands={() => setPaletteOpen(true)} />
      {isHome && <FloatingDock activeSection={navSectionFor[activeSection] ?? activeSection} scrollToSection={scrollToSection} />}
      {isHome && <SectionIndicator activeSection={activeSection} scrollToSection={scrollToSection} />}
      <a ref={resumeDownloadRef} className="sr-only" href="/resume/Joed_De_Villa_Resume.pdf" download="Joed_De_Villa_Resume.pdf" type="application/pdf" tabIndex={-1} aria-hidden="true">Download résumé</a>

      {missingPath ? (
      <main aria-label="Not found">
        <NotFoundScreen path={missingPath} onHome={goHome} onNavigate={goToSlug} onPalette={openPaletteFrom404} />
      </main>
      ) : caseStudyProject ? (
      <CaseStudyPage project={caseStudyProject} nextProject={nextCaseStudy} onHome={goHome} onBack={() => scrollToSection('projects', 'Projects', homePositionRef.current?.index ?? 0)} onOpen={openCaseStudy} />
      ) : (
      <main>
        <ErrorBoundary name="Hero" variant="section">
        <section className="hero-section" id="hero" aria-labelledby="hero-title">
          <div className="hero-grid" aria-hidden="true" />
          <div className="container hero-content">
            <div className="hero-copy reveal-on-load">
              <div className="hero-kicker"><span>Open to data engineering, backend &amp; IT roles</span></div>
              <p className="hero-index">7 / SYSTEMS SHIPPED <span>·</span> 5 / CLIENTS SERVED</p>
              <p className="hero-focus">DATA ENGINEERING <span>·</span> BACKEND <span>·</span> IT</p>
              <h1 id="hero-title">John Eduard<br /><em>De Villa</em></h1>
              <div className="hero-role"><span>Full-stack Developer · Data engineering, backend &amp; IT</span><span className="hero-location">Nasugbu, Batangas, Philippines</span></div>
              <p className="hero-intro">7 systems shipped for 5 clients. HILOM EHR encrypts 28 tables with AES-256-GCM for a live medical center. From auth workflows to offline poultry sensors, I own the stack solo, end-to-end, while finishing my BSIT. Open to data engineering, backend, and IT roles.</p>
              <a className="hero-credential" href="#certifications" onClick={(event) => { event.preventDefault(); scrollToSection('certifications', 'Certifications'); }}>
                <span className="hero-credential-dot" aria-hidden="true" />
                <strong>PhilNITS IT Passport Examination (IP)</strong>{' '}
                <span>Passed · October 2026</span>
              </a>
              <HeroPortrait variant="inline" />
              <div className="hero-actions">
                <button className="button button-primary" onClick={() => scrollToSection('projects', 'Projects')}>See production work <ArrowUpRight /></button>
                <a className="button" href="/resume/Joed_De_Villa_Resume.pdf" target="_blank" rel="noreferrer">Résumé <span className="button-meta">PDF</span> <ArrowUpRight /><span className="sr-only"> (opens in a new tab)</span></a>
              </div>
            </div>
            <HeroPortrait variant="side" />
          </div>
          <div className="hero-footer container" aria-hidden="true"><span>INTRODUCTION</span><span>SCROLL TO INSPECT <span className="scroll-cue">↓</span></span></div>
        </section>
        </ErrorBoundary>

        <ErrorBoundary name="About" variant="section">
        <section className="about-section" id="about" aria-labelledby="about-title">
          <div className="container">
            <div className="section-heading-row">
              <div><h2 id="about-title">What I do &amp;<br /><em>how I work</em></h2></div>
            </div>
            <div className="about-layout">
              <div className="about-statement"><p>I build data-heavy systems people depend on. HILOM handles patient records. LayRate counts eggs without internet. I design the schema, write the auth, wire the sensor, and answer for it. I do this solo while finishing my BSIT. Focused on data engineering, backend, and IT roles.</p></div>
              <div className="about-approach"><p>I scope, schema-design, build, and ship myself. To move fast without cutting corners I run an AI-assisted loop: <strong>Opencode</strong> for codebase analysis, <strong>Claude Code</strong> for implementation, <strong>Cursor</strong> for review. I verify everything manually. Same hands wire the hardware: Linux Hyprland/Omarchy, Raspberry Pi 5 + Arduino (DHT22, IR break-beam) for the farm.</p></div>
              <StatusPanel />
            </div>
          </div>
        </section>
        </ErrorBoundary>

        <ErrorBoundary name="Skills" variant="section">
        <section className="stack-section" id="skills" aria-labelledby="skills-title">
          <div className="container">
            <div className="section-heading-row">
              <div><h2 id="skills-title">Stack<br /><em>inventory</em></h2></div>
            </div>
            <div className="skills-grid">{skillGroups.map((group) => <SkillGroup key={group.label} label={group.label} items={group.items} />)}</div>
          </div>
        </section>
        </ErrorBoundary>

        <ErrorBoundary name="GitHub activity" variant="section">
        <GitHubActivity />
        </ErrorBoundary>

        <ErrorBoundary name="Projects" variant="section">
        <section className="ink-section projects-section" id="projects" aria-labelledby="projects-title">
            <div ref={projectsFrameRef} className="container projects-frame">
              <div className="projects-intro">
              <div className="section-heading-row projects-heading"><div><h2 id="projects-title">Production systems<br /><em>I’ve built</em></h2></div><div className="heading-side"><SectionLabel>Featured Projects</SectionLabel><p className="section-subheading">Evidence over adjectives.<br />Open a case file.</p></div></div>
              </div>
              <div className="strip-toolbar">
                <p className="strip-hint">Browse projects <span aria-hidden="true">↔</span></p>
                <StripControls label="projects" strip={projectStrip} count={projects.length} />
              </div>
              <div className="project-list project-strip" ref={(node) => { projectStrip.ref.current = node; projectListRef.current = node; }} tabIndex={0} role="region" aria-roledescription="carousel" aria-label="Production systems" onKeyDown={projectStrip.onKeyDown}>
                {projects.map((project) => <ProjectCard key={project.id} project={project} openCaseStudy={openCaseStudy} />)}
              </div>
              <div className="project-pagination" role="group" aria-label="Choose a project">
                {projects.map((project, index) => <button type="button" key={project.id} aria-label={`Project ${index + 1}: ${project.title}`} aria-current={(projectsTriggerRef.current ? activeProject : projectStrip.active) === index ? 'true' : undefined} onClick={() => goToProject(index)} />)}
              </div>
              <p className="sr-only" role="status">{projectStrip.announcement}</p>
</div>
        </section>
        </ErrorBoundary>

        <ErrorBoundary name="Experience" variant="section">
        <TimelineSection scrollToSection={scrollToSection} />
        </ErrorBoundary>

        <ErrorBoundary name="Certifications" variant="section">
        <CertificationsSection />
        </ErrorBoundary>

        <ErrorBoundary name="Contact" variant="section">
        <section className="contact-section" id="contact" aria-labelledby="contact-title">
          <div className="container contact-layout">
            <div><h2 id="contact-title">Let’s talk about<br /><em>your system</em></h2></div>
            <div className="contact-copy">
              <p>If you have a data-heavy system, backend service, or IT problem that needs shipping, email me with what it has to do and when it has to work.</p>
              <button className="email-button" onClick={copyEmail} aria-label={`Copy email address: mailto:// ${email}`}><span className="email-prefix">mailto://</span>{email}<ArrowUpRight /></button>
              <div className="contact-meta">
                <span>Nasugbu, Batangas, Philippines</span>
                <div className="social-row" role="group" aria-label="Social links">
                  <a className="social-link" href="https://github.com/23-74173-cpu" target="_blank" rel="noreferrer"><SocialIcon network="github" />GitHub</a>
                  <a className="social-link" href="https://web.facebook.com/joed.devilla/" target="_blank" rel="noreferrer"><SocialIcon network="facebook" />Facebook</a>
                  <a className="social-link" href="https://www.linkedin.com/in/john-eduard-de-villa-78689935a/" target="_blank" rel="noreferrer"><SocialIcon network="linkedin" />LinkedIn</a>
                </div>
              </div>
              <div className="resume-actions">
                <a className="resume-button" href="/resume/Joed_De_Villa_Resume.pdf" download="Joed_De_Villa_Resume.pdf" type="application/pdf" onClick={() => notify('Résumé download started')}>
                  Download Résumé <span className="resume-meta">PDF · 139 KB · 1 page</span> <ArrowUpRight />
                </a>
                <a className="resume-preview" href="/resume/Joed_De_Villa_Resume.pdf" target="_blank" rel="noreferrer" aria-label="Preview résumé (PDF, opens in a new tab)">
                  Preview <ArrowUpRight />
                </a>
              </div>
            </div>
          </div>
        </section>
        </ErrorBoundary>
      </main>
      )}

      <footer className="site-footer"><div className="container footer-content"><span>© 2026 John Eduard De Villa</span><span className="footer-built">Built with React <span className="footer-separator">·</span> Vite <span className="footer-separator">·</span> Tailwind</span><span className="footer-mark" aria-hidden="true">JEDV<span className="wordmark-cursor">_</span></span></div></footer>

      <div className="toast-region" aria-live="polite" aria-atomic="true">{toasts.map((toast) => <div className="toast" key={toast.id}><span className="toast-mark">✓</span>{toast.message}</div>)}</div>

      {paletteOpen && <CommandPalette inputRef={paletteInputRef} query={paletteQuery} setQuery={setPaletteQuery} selectedCommand={selectedCommand} setSelectedCommand={setSelectedCommand} commands={matchingCommands} onKeyDown={handlePaletteKeyDown} close={() => setPaletteOpen(false)} />}
    </div>
  );
}

function StripControls({ label, strip, count }: { label: string; strip: ReturnType<typeof useNativeStrip>; count: number }) {
  return (
    <div className="strip-controls" role="group" aria-label={`Browse ${label}`}>
      <span className="strip-counter" aria-hidden="true">{String(strip.active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
      <button type="button" aria-label={`Previous ${label}`} aria-disabled={!strip.canPrevious} onClick={strip.canPrevious ? strip.previous : undefined}><span aria-hidden="true">←</span></button>
      <button type="button" aria-label={`Next ${label}`} aria-disabled={!strip.canNext} onClick={strip.canNext ? strip.next : undefined}><span aria-hidden="true">→</span></button>
    </div>
  );
}

function SectionIndicator({ activeSection, scrollToSection }: { activeSection: string; scrollToSection: (id: string, label: string) => void }) {
  const [nativeTracking, setNativeTracking] = useState(false);
  useEffect(() => setNativeTracking(CSS.supports('scroll-target-group: auto')), []);
  useEffect(() => {
    if (!nativeTracking) return undefined;
    let frame = 0;
    let timer = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const current = document.querySelector('.section-rail a:target-current');
        document.querySelectorAll('.section-rail a').forEach((link) => {
          if (link === current) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    };
    const onScroll = () => { clearTimeout(timer); timer = window.setTimeout(sync, 120); };
    sync();
    const event = 'onscrollend' in window ? 'scrollend' : 'scroll';
    const listener = event === 'scrollend' ? sync : onScroll;
    window.addEventListener(event, listener, { passive: true });
    return () => { window.removeEventListener(event, listener); cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [nativeTracking]);
  const labels = ['Home', 'About', 'Stack', 'GitHub activity', 'Projects', 'Timeline', 'Certifications', 'Contact'];
  return (
    <nav className="section-rail" aria-label="Page sections">
      {sectionOrder.map((id, index) => (
        <a key={id} href={`#${id}`} className="rail-tick" aria-label={labels[index]} aria-current={activeSection === id ? 'location' : undefined} onClick={(event) => { event.preventDefault(); scrollToSection(id, labels[index]); }}>
          <span className="tick-bar" aria-hidden="true" /><span className="rail-label" aria-hidden="true">{labels[index]}</span>
        </a>
      ))}
    </nav>
  );
}

function ThemeCycle({ mode, onSelect }: { mode: ThemeMode; onSelect: (mode: ThemeMode, el: HTMLElement | null) => void }) {
  const order: ThemeMode[] = ['system', 'light', 'dark'];
  const labels: Record<ThemeMode, string> = { system: 'System theme', light: 'Light theme', dark: 'Dark theme' };
  const next = order[(order.indexOf(mode) + 1) % order.length];
  return (
    <button
      type="button"
      className="theme-cycle"
      onClick={(event) => onSelect(next, event.currentTarget)}
      aria-label={`Theme: ${labels[mode]}. Switch to ${labels[next]}.`}
      title={`Theme: ${labels[mode]}`}
    >
      <ThemeGlyph kind={mode} />
    </button>
  );
}

function Header({ scrollToSection, themeMode, onTheme, onCommands }: { scrollToSection: (id: string, label: string) => void; themeMode: ThemeMode; onTheme: (mode: ThemeMode, anchor?: HTMLElement | 'center' | null) => void; onCommands: () => void }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <button className="wordmark" onClick={() => scrollToSection('hero', 'Home')} aria-label="JEDV — go to top">JEDV<span className="wordmark-cursor" aria-hidden="true">_</span></button>
        <div className="header-actions">
          <ThemeCycle mode={themeMode} onSelect={(mode, el) => onTheme(mode, el)} />
          <button className="command-trigger" type="button" onClick={onCommands} aria-label="Open command palette (Ctrl+K or Command+K)" title="Commands · Ctrl+K / ⌘K">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 6 6 6-6 6M13 18h7" /></svg>
            <kbd aria-hidden="true">⌘K</kbd>
          </button>
        </div>
      </div>
    </header>
  );
}

const DOCK_ICONS: Record<string, (props: { size?: number; strokeWidth?: number }) => ReactNode> = {
  about: (props) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </svg>
  ),
  projects: (props) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
      <path d="M3 7V5a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1" />
      <path d="M9 13h6M9 17h4" />
    </svg>
  ),
  experience: (props) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  ),
  certifications: (props) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="9" r="6" />
      <path d="M8.21 13.89L7 22l5-3 5 3-1.21-8.11" />
    </svg>
  ),
  contact: (props) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M22 7l-10 6L2 7" />
    </svg>
  ),
};

const DockItem = ({ id, label, active, onClick }: { id: string; label: string; active: boolean; onClick: () => void }) => {
  const Icon = DOCK_ICONS[id];
  return (
    <button type="button" className={`dock-item ${active ? 'is-active' : ''}`} id={`dock-${id}`} aria-label={label} aria-current={active ? 'location' : undefined} onClick={onClick}>
      <span className="dock-item-glyph" aria-hidden="true"><Icon size={20} strokeWidth={1.5} /></span>
      <span className="dock-tooltip" aria-hidden="true">{label}</span>
    </button>
  );
};

function FloatingDock({ activeSection, scrollToSection }: { activeSection: string; scrollToSection: (id: string, label: string) => void }) {
  const dockSections = [
    { id: 'about', label: 'About' },
    { id: 'projects', label: 'Projects' },
    { id: 'experience', label: 'Experience' },
    { id: 'certifications', label: 'Certifications' },
    { id: 'contact', label: 'Contact' },
  ];
  const surfaceRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const indicatorReady = useRef(false);
  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    const indicator = indicatorRef.current;
    if (!surface || !indicator) return undefined;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const position = () => {
      const button = surface.querySelector<HTMLButtonElement>('.dock-item.is-active');
      if (!button) return;
      // Layout offsets ignore glyph hover transforms. The shell never animates.
      const x = button.offsetLeft;
      const reduce = motionQuery.matches;
      gsap.to(indicator, { x, autoAlpha: 1, duration: indicatorReady.current && !reduce ? 0.3 : 0, ease: 'power3.out', overwrite: true });
      indicatorReady.current = true;
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(surface);
    motionQuery.addEventListener('change', position);
    return () => {
      observer.disconnect();
      motionQuery.removeEventListener('change', position);
      gsap.killTweensOf(indicator);
    };
  }, [activeSection]);

  return (
    <nav className="floating-dock" aria-label="Main navigation">
      <div className="dock-surface" ref={surfaceRef}>
        <span className="dock-indicator" ref={indicatorRef} aria-hidden="true" />
        {dockSections.map((item) => (
          <DockItem
            key={item.id}
            id={item.id}
            label={item.label}
            active={activeSection === item.id}
            onClick={() => scrollToSection(item.id, item.label)}
          />
        ))}
      </div>
    </nav>
  );
}

function HeroPortrait({ variant }: { variant: 'side' | 'inline' }) {
  // The halftone portrait is the photo — no crossfade, no loader. The hero
  // intro tween (y + fade on .hero-portrait) is the entrance reveal.
  return (
    <figure className={`hero-portrait hero-portrait--${variant}`} aria-label="Portrait of John Eduard De Villa">
      <div className="hero-portrait-top"><span>JEDV / PORTRAIT</span><span>SOLO</span></div>
      <div className="hero-portrait-frame" onContextMenu={(event) => event.preventDefault()}>
        <picture className="hero-portrait-img">
          <source srcSet="/PixProfilePic.avif" type="image/avif" />
          <source srcSet="/PixProfilePic.webp" type="image/webp" />
          <img
            src="/PixProfilePic.png"
            alt="Halftone black-and-white portrait of John Eduard De Villa"
            width={840}
            height={1118}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            draggable={false}
            className="no-copy-img"
          />
        </picture>
        <span className="hero-portrait-veil" aria-hidden="true" />
      </div>
    </figure>
  );
}

function GitHubActivity() {
  const [chartFailed, setChartFailed] = useState(false);
  const [chartHintVisible, setChartHintVisible] = useState(true);
  const chartScrollRef = useRef<HTMLDivElement>(null);
  const chartAutoPositionRef = useRef(false);
  const chartAutoPositionTimerRef = useRef<number | null>(null);
  const scrollChartToNewest = () => {
    const scroller = chartScrollRef.current;
    if (!scroller) return;
    chartAutoPositionRef.current = true;
    scroller.scrollLeft = scroller.scrollWidth;
    if (chartAutoPositionTimerRef.current !== null) window.clearTimeout(chartAutoPositionTimerRef.current);
    chartAutoPositionTimerRef.current = window.setTimeout(() => {
      chartAutoPositionRef.current = false;
      chartAutoPositionTimerRef.current = null;
    }, 120);
  };
  // Contribution cells embedded at build time (see scripts/prerender.mjs):
  // [column, row, level 0-4, date, count]. Null on SSR or when the build
  // fetch failed, in which case the live fetch or upstream image is used.
  const chartData = useMemo(() => {
    if (typeof document === 'undefined') return null;
    try {
      const node = document.getElementById('gh-data');
      if (!node || !node.textContent) return null;
      const parsed = JSON.parse(node.textContent) as {
        total: number; start: string; end: string; cells: Array<[number, number, number, string, number]>;
      };
      if (!Array.isArray(parsed.cells) || parsed.cells.length === 0) return null;
      return parsed;
    } catch {
      return null;
    }
  }, []);
  // Live data keeps the grid fresh daily and works where the build embed
  // is absent (notably `vite dev`, whose index.html has no gh-data tag).
  // Levels come straight from GitHub's own 0-4 scale.
  const [liveData, setLiveData] = useState<typeof chartData>(null);
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);
    fetch('https://github-contributions-api.jogruber.de/v4/23-74173-cpu?y=last', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`contributions HTTP ${response.status}`);
        return response.json() as Promise<{
          total: { lastYear: number };
          contributions: Array<{ date: string; count: number; level: number }>;
        }>;
      })
      .then((payload) => {
        if (cancelled || !Array.isArray(payload.contributions) || payload.contributions.length === 0) return;
        const day = 86400000;
        const first = Date.parse(`${payload.contributions[0].date}T00:00:00Z`);
        const firstSunday = first - new Date(first).getUTCDay() * day;
        const cells = payload.contributions.map((entry) => {
          const time = Date.parse(`${entry.date}T00:00:00Z`);
          const col = Math.round((time - firstSunday) / day / 7);
          const row = new Date(time).getUTCDay();
          const level = Math.min(4, Math.max(0, Math.round(entry.level)));
          const count = Number.isFinite(entry.count) ? entry.count : 0;
          return [col, row, level, entry.date, count] as [number, number, number, string, number];
        });
        const dates = payload.contributions.map((entry) => entry.date).sort();
        setLiveData({
          total: payload.total?.lastYear ?? cells.reduce((sum, cell) => sum + cell[4], 0),
          start: dates[0],
          end: dates[dates.length - 1],
          cells,
        });
      })
      .catch(() => {
        // Fall through to embedded data or the upstream image.
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);
  const effectiveData = liveData ?? chartData;
  // GitHub pitch: 10px squares, 3px gaps, square corners. Month labels sit
  // in the top strip, weekday labels in the left gutter.
  const chartLayout = useMemo(() => {
    if (!effectiveData) return null;
    const step = 13;
    const size = 10;
    const x0 = 32;
    const y0 = 24;
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const maxCol = effectiveData.cells.reduce((max, cell) => Math.max(max, cell[0]), 0);
    const colMonth = new Map<number, number>();
    effectiveData.cells.forEach(([col, , , date]) => {
      if (!colMonth.has(col)) colMonth.set(col, Number(date.slice(5, 7)) - 1);
    });
    const months: Array<{ col: number; text: string }> = [];
    let lastMonth = -1;
    let lastCol = -99;
    for (let col = 0; col <= maxCol; col += 1) {
      const month = colMonth.get(col);
      if (month === undefined) continue;
      if (month !== lastMonth && col - lastCol >= 3) {
        months.push({ col, text: monthNames[month] });
        lastMonth = month;
        lastCol = col;
      }
    }
    return {
      step, size, x0, y0,
      width: x0 + maxCol * step + size + 14,
      height: y0 + 6 * step + size + 8,
      months,
      weekdays: [
        { row: 1, text: 'Mon' },
        { row: 3, text: 'Wed' },
        { row: 5, text: 'Fri' },
      ],
    };
  }, [effectiveData]);
  useEffect(() => {
    const scroller = chartScrollRef.current;
    if (!scroller) return undefined;
    scrollChartToNewest();
    const observer = new ResizeObserver(scrollChartToNewest);
    observer.observe(scroller);
    return () => {
      observer.disconnect();
      if (chartAutoPositionTimerRef.current !== null) window.clearTimeout(chartAutoPositionTimerRef.current);
    };
  }, [effectiveData, chartFailed]);
  const formatCellDate = (date: string) => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const parts = date.split('-');
    return `${monthNames[Number(parts[1]) - 1]} ${Number(parts[2])}`;
  };
  const formatCellCount = (count: number) => (
    count <= 0 ? 'No contributions' : count === 1 ? '1 contribution' : `${count} contributions`
  );
  return (
      <section className="github-section" id="github" aria-labelledby="github-title">
      <div className="container">
        <div className="section-heading-row">
          <div><h2 id="github-title">Commit<br /><em>activity</em></h2></div>
        </div>
        <div className="github-grid-wrap">
          <div className="github-chart-frame">
            <div className="github-chart-header">
              <span className="palette-lights" aria-hidden="true"><i /><i /><i /></span>
              <span>23-74173-cpu / contributions</span>
              <a href="https://github.com/23-74173-cpu" target="_blank" rel="noreferrer">View profile ↗</a>
            </div>
            <div
              className="github-chart-link"
              ref={chartScrollRef}
              role="region"
              aria-label="GitHub contribution chart, newest weeks shown first"
              onScroll={() => { if (!chartAutoPositionRef.current) setChartHintVisible(false); }}
              onTouchStart={() => setChartHintVisible(false)}
            >
              <div className="github-chart-fade" aria-hidden="true" style={{ display: 'none' }} />
              {effectiveData && chartLayout && !chartFailed && (
                <div className="github-weekday-rail" aria-hidden="true" style={{ display: 'none' }}>
                  {chartLayout.weekdays.map((day) => (
                    <span key={day.text} style={{ top: `${chartLayout.y0 + day.row * chartLayout.step + chartLayout.size / 2 - 8}px` }}>{day.text}</span>
                  ))}
                </div>
              )}
              <span className={`github-chart-scroll-hint${chartHintVisible && !chartFailed ? ' is-visible' : ''}`} aria-hidden="true" style={{ display: 'none' }}><span>← SCROLL</span></span>
              {chartFailed ? (
                <div className="github-chart-fallback" role="status">
                  <span>Contribution chart unavailable offline.</span>
                  <a href="https://github.com/23-74173-cpu" target="_blank" rel="noreferrer">View profile ↗</a>
                </div>
              ) : effectiveData && chartLayout ? (
                <a href="https://github.com/23-74173-cpu" target="_blank" rel="noreferrer">
                  {/* Width and height attrs reserve the exact ratio before
                      paint, so pin starts below this section never shift. */}
                  <svg
                    className="github-chart-svg no-copy-img"
                    viewBox={`0 0 ${chartLayout.width} ${chartLayout.height}`}
                    width={chartLayout.width}
                    height={chartLayout.height}
                    role="img"
                    aria-label={`View GitHub profile: ${effectiveData.total} contributions from ${effectiveData.start} to ${effectiveData.end}`}
                  >
                    {chartLayout.months.map((month) => (
                      <text
                        key={`m${month.col}`}
                        className="gh-axis"
                        x={chartLayout.x0 + month.col * chartLayout.step}
                        y="13"
                      >
                        {month.text}
                      </text>
                    ))}
                    {chartLayout.weekdays.map((day) => (
                      <text
                        key={day.text}
                        className="gh-axis gh-weekday-axis"
                        x={chartLayout.x0 - 6}
                        y={chartLayout.y0 + day.row * chartLayout.step + chartLayout.size / 2}
                        textAnchor="end"
                        dominantBaseline="central"
                      >
                        {day.text}
                      </text>
                    ))}
                    {effectiveData.cells.map(([col, row, level, date, count]) => (
                      <rect
                        key={date}
                        className="gh-cell"
                        data-level={Math.min(4, Math.max(0, level))}
                        x={chartLayout.x0 + col * chartLayout.step}
                        y={chartLayout.y0 + row * chartLayout.step}
                        width={chartLayout.size}
                        height={chartLayout.size}
                      >
                        <title>{`${formatCellCount(count)} on ${formatCellDate(date)}`}</title>
                      </rect>
                    ))}
                  </svg>
                </a>
              ) : (
                <a href="https://github.com/23-74173-cpu" target="_blank" rel="noreferrer" aria-label="View GitHub profile">
                  <img
                    src="https://ghchart.rshah.org/23-74173-cpu"
                    alt="GitHub contributions chart for 23-74173-cpu"
                    loading="lazy"
                    decoding="async"
                    // Must match the upstream asset's true ratio (measured
                    // 663x104): the browser reserves height from these before
                    // the lazy image arrives, so a wrong ratio shifts every
                    // pin start below this section. Re-measure if upstream
                    // changes the canvas; the debounced refresh in the scroll
                    // effect absorbs any residual drift.
                    width="663"
                    height="104"
                    className="github-chart-img no-copy-img"
                    draggable={false}
                    onLoad={scrollChartToNewest}
                    onError={() => setChartFailed(true)}
                  />
                </a>
              )}
            </div>
            {effectiveData && chartLayout && !chartFailed && (
              <div className="github-legend" aria-hidden="true">
                <span>Less</span>
                {[0, 1, 2, 3, 4].map((level) => (
                  <i key={level} className="gh-swatch" data-level={level} />
                ))}
                <span>More</span>
              </div>
            )}
          </div>
          <div className="github-meta">
            <span>github.com/23-74173-cpu</span>
            <span className="github-meta-dot" aria-hidden="true" />
            <span>updated daily via ghchart</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatusPanel() {
  return <div className="status-panel"><dl><div><dt>Education</dt><dd>4th-year BSIT, Business Analytics<br />Batangas State University, ARASOF Nasugbu</dd></div><div><dt>Focus</dt><dd>Data engineering · Backend · IT</dd></div><div><dt>Location</dt><dd>Nasugbu, Batangas, Philippines</dd></div><div><dt>Workflow</dt><dd>Solo, end-to-end, AI-assisted</dd></div></dl></div>;
}

function SkillGroup({ label, items }: { label: string; items: SkillItem[] }) {
  return <div className="skill-group"><h3>{label}</h3><div className="pill-list">{items.map((item) => {
    const style = item.brand
      ? ({ '--brand': item.brand, ...(item.brandDark ? { '--brand-dark': item.brandDark } : {}) } as CSSProperties)
      : undefined;
    return <span className={item.brand ? 'skill-pill' : 'skill-pill no-brand'} key={item.name} style={style}><SkillIcon name={item.name} />{item.name}</span>;
  })}</div></div>;
}

function ProjectVisual({ visual, index }: { visual: Project['visual']; index: string }) {
  const diagram = visual ?? { label: 'SYSTEM FLOW', nodes: ['INPUT', 'PROCESS', 'OUTPUT'] as [string, string, string] };
  return (
    <div className="project-visual" data-visual={diagram.label} aria-hidden="true">
      <div className="project-visual-head"><span>{diagram.label}</span><span>MAP / {index}</span></div>
      <svg viewBox="0 0 520 320" preserveAspectRatio="xMidYMid meet">
        <path className="visual-flow" d="M164 160h26m-7-7 7 7-7 7m146-7h26m-7-7 7 7-7 7" />
        <path className="visual-axis" d="M24 66h472M24 254h472" />
        {diagram.nodes.map((node, nodeIndex) => {
          const x = 24 + nodeIndex * 166;
          return (
            <g className="visual-node" key={`${node}-${nodeIndex}`}>
              <rect x={x} y="124" width="140" height="72" />
              <circle cx={x + 16} cy="143" r="3" />
              <text className="visual-node-index" x={x + 28} y="146">STAGE 0{nodeIndex + 1}</text>
              <text className="visual-node-label" x={x + 12} y="174">{node}</text>
            </g>
          );
        })}
        <path className="visual-tick" d="M24 54v24m472-24v24M24 242v24m472-24v24" />
      </svg>
      <div className="project-visual-foot"><span>CONNECTED SYSTEMS</span><span>3 NODES</span></div>
    </div>
  );
}

function ProjectCard({ project, openCaseStudy }: { project: Project; openCaseStudy: (project: Project) => void }) {
  const taglineText = project.tagline ?? project.summary;
  const tagline = taglineText.length <= 140
    ? taglineText
    : `${taglineText.slice(0, 137).replace(/\s+\S*$/, '')}…`;
  const metrics = project.metrics ?? [];
  return (
    <article className={`project-card project-${project.status.toLowerCase().replace(' ', '-')}`} id={project.id} role="group" aria-roledescription="slide" aria-label={`${project.number} of ${projects.length}: ${project.title}`} tabIndex={0}>
      <div className="project-card-content">
        <ProjectVisual visual={project.visual} index={project.number} />
        <div className="project-card-main">
          <div className="project-card-head">
            <span className="project-number">PROJECT {project.number} / 11</span>
            <StatusBadge status={project.status} />
          </div>
          <h3>{project.title}</h3>
          <p className="project-tagline">{tagline}</p>
          {metrics.length > 0 && (
            <div className="project-metrics" role="group" aria-label={`${project.title} metrics`}>
              {metrics.map((metric, metricIndex) => (
                <div className="project-metric" key={`${metric.label}-${metricIndex}`}>
                  {metric.value && <span className="project-metric-value">{metric.value}</span>}
                  <span className="project-metric-label">{metric.label}</span>
                </div>
              ))}
            </div>
          )}
          {project.stack.length > 0 && (
            <div className="project-tech-tags" role="group" aria-label={`${project.title} technology stack`}>
              {project.stack.map((item) => <span key={item}>{item}</span>)}
            </div>
          )}
        </div>
        <a className="project-case-link" href={`/projects/${project.id}`} onClick={(event) => { event.preventDefault(); openCaseStudy(project); }}>
          <span className="project-footer-meta">{project.role} <span aria-hidden="true">·</span> {project.year}</span>
          <span className="project-footer-label">Open case file</span>
          <ArrowUpRight />
        </a>
      </div>
    </article>
  );
}

// Timeline reads newest → oldest, left to right. Sorted here by the explicit
// `date` field — never a blind reversal — and only for this section. The
// pinned project deck and every other consumer keep their own order.
const timelineOrdered = [...timeline].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
const timelineYearGroups = timelineOrdered.reduce<Array<{ year: string; entries: typeof timelineOrdered }>>((groups, entry) => {
  const group = groups.find((item) => item.year === entry.year);
  if (group) group.entries.push(entry);
  else groups.push({ year: entry.year, entries: [entry] });
  return groups;
}, []);

function highlightTimelineNumbers(text: string): ReactNode {
  const pattern = /(?:<\s*)?\d[\d,]*(?:\.\d+)?(?:\s*(?:\+|%|[a-z]+(?:-[a-z]+)?))?/gi;
  const matches = [...text.matchAll(pattern)];
  if (!matches.length) return text;
  const parts: ReactNode[] = [];
  let cursor = 0;
  matches.forEach((match, index) => {
    const start = match.index ?? cursor;
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(<strong className="timeline-number-highlight" key={`number-${index}`}>{match[0]}</strong>);
    cursor = start + match[0].length;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}

const timelineTypeLabels: Record<TimelineBadge, string> = {
  Experience: 'WORK',
  Certification: 'CERT',
  Education: 'EDU',
  Achievement: 'AWARD',
};

function TimelineSection({ scrollToSection }: { scrollToSection: (id: string, label: string) => void }) {
  const strip = useNativeStrip('.timeline-entry');
  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const legend: TimelineBadge[] = ['Experience', 'Education', 'Certification', 'Achievement'];
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!section || !viewport || !track) return undefined;

    const media = gsap.matchMedia();
    media.add('(min-width: 701px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const entries = Array.from(track.querySelectorAll<HTMLElement>('.timeline-entry'));
      if (entries.length < 2) return undefined;
      viewport.scrollLeft = 0;
      gsap.set(track, { x: 0 });
      const getLastEntryCenter = () => entries[entries.length - 1].offsetLeft + entries[entries.length - 1].offsetWidth / 2;
      const getTimelineDistance = () => Math.max(getLastEntryCenter() - viewport.clientWidth / 2, 0);
      let anchors: number[] = [];
      let barWidth = 0;
      let lastActive = -1;
      const measure = () => {
        const end = track.querySelector<HTMLElement>('.timeline-end');
        const bar = track.querySelector<HTMLElement>('.timeline-progress');
        const width = track.scrollWidth;
        if (!bar || width <= 0) { anchors = []; barWidth = 0; return; }
        anchors = [...entries.map((entry) => entry.offsetLeft), end?.offsetLeft ?? width];
        barWidth = bar.clientWidth || width;
      };
      const fillX = (progress: number) => {
        const p = Math.min(1, Math.max(0, progress));
        const segments = anchors.length - 1;
        const t = Math.min(segments, Math.max(0, p * segments));
        const i = Math.min(segments - 1, Math.floor(t));
        return anchors[i] + (anchors[i + 1] - anchors[i]) * (t - i);
      };
      const paint = (progress: number) => {
        const bar = track.querySelector<HTMLElement>('.timeline-progress');
        if (!bar) return;
        if (!anchors.length || barWidth <= 0) { bar.style.transform = `scaleX(${progress})`; return; }
        const x = Math.min(anchors.at(-1)!, Math.max(anchors[0], fillX(progress)));
        bar.style.transform = `scaleX(${Math.min(1, Math.max(0, x / barWidth))})`;
      };
      const updateEntries = (progress: number) => {
        const x = anchors.length ? fillX(progress) : progress * track.scrollWidth;
        let active = 0;
        entries.forEach((entry, index) => { if (anchors.length ? anchors[index] <= x + 0.5 : index <= progress * entries.length) active = index; });
        if (active === lastActive) return;
        lastActive = active;
        entries.forEach((entry, index) => { entry.dataset.state = index < active ? 'reached' : index === active ? 'current' : 'upcoming'; });
        const counter = section.querySelector<HTMLElement>('[data-timeline-counter]');
        if (counter) counter.textContent = `${String(active + 1).padStart(2, '0')} / ${String(entries.length).padStart(2, '0')}`;
      };
      measure();
      paint(0);
      updateEntries(0);
      let tween: gsap.core.Tween | null = null;
      if (getTimelineDistance() > 0) {
        tween = gsap.to(track, {
          x: () => -getTimelineDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${getTimelineDistance()}`,
            pin: true,
            pinSpacing: true,
            scrub: true,
            onUpdate: (self) => { paint(self.progress); updateEntries(self.progress); },
            onToggle: (self) => document.body.classList.toggle('timeline-pin-active', self.isActive),
            onRefresh: (self) => { measure(); paint(self.progress); lastActive = -1; updateEntries(self.progress); },
            invalidateOnRefresh: true,
            anticipatePin: 1,
            refreshPriority: 1,
            id: 'timeline-horizontal',
          },
        });
      }
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener('resize', refresh);
      let disposed = false;
      document.fonts?.ready.then(() => { if (!disposed) refresh(); }).catch(() => undefined);
      let settleTimer = 0;
      const scheduleRefresh = () => {
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => { if (!disposed) refresh(); }, 120);
      };
      window.addEventListener('load', scheduleRefresh);
      const lateImages = Array.from(document.querySelectorAll<HTMLImageElement>('img.github-chart-img'));
      lateImages.filter((img) => !img.complete).forEach((img) => {
        img.addEventListener('load', scheduleRefresh);
        img.addEventListener('error', scheduleRefresh);
      });
      ScrollTrigger.refresh();
      const refreshFrame = window.requestAnimationFrame(refresh);
      return () => {
        disposed = true;
        window.removeEventListener('resize', refresh);
        window.removeEventListener('load', scheduleRefresh);
        lateImages.forEach((img) => { img.removeEventListener('load', scheduleRefresh); img.removeEventListener('error', scheduleRefresh); });
        window.clearTimeout(settleTimer);
        window.cancelAnimationFrame(refreshFrame);
        document.body.classList.remove('timeline-pin-active');
        tween?.scrollTrigger?.kill();
        tween?.kill();
        gsap.set(track, { clearProps: 'transform' });
      };
    });
    return () => media.revert();
  }, []);
  return (
    <section ref={sectionRef} className="timeline-section" id="experience" aria-labelledby="experience-title">
      <div className="container">
        <div className="section-heading-row">
          <h2 id="experience-title">Timeline</h2>
          <div className="heading-side"><SectionLabel>Experience &amp; credentials</SectionLabel><p className="section-subheading timeline-hint">Newest first <span aria-hidden="true">·</span> Scroll <span aria-hidden="true">→</span></p></div>
        </div>
        <div className="timeline-mobile-legend" aria-label="Timeline entry types" style={{ display: 'none' }}>
          <span><b aria-hidden="true">■</b> Work</span>
          <span><b aria-hidden="true">□</b> Cert</span>
          <span><b aria-hidden="true">◆</b> Edu</span>
          <span><b aria-hidden="true">●</b> Award</span>
        </div>
        <div className="timeline-toolbar">
          <div className="timeline-badges" role="group" aria-label="Timeline categories">{legend.map((badge) => <span key={badge} className={`timeline-legend badge-${badge.toLowerCase()}`}>{badge}</span>)}</div>
          <StripControls label="timeline entries" strip={strip} count={timelineOrdered.length} />
        </div>
        <div className="timeline-mobile-list" aria-label="Timeline grouped by year" style={{ display: 'none' }}>
          {timelineYearGroups.map((group) => (
            <section className="timeline-year-group" key={group.year} aria-labelledby={`timeline-mobile-year-${group.year}`}>
              <h3 className="timeline-mobile-year" id={`timeline-mobile-year-${group.year}`}>
                <span>{group.year}</span><span className="timeline-year-count">· {String(group.entries.length).padStart(2, '0')}</span>
              </h3>
              <div className="timeline-mobile-entries">
                {group.entries.map((entry) => (
                  <article className={`timeline-mobile-entry type-${entry.badge.toLowerCase()}`} key={`${entry.date}-${entry.title}`}>
                    <p className="timeline-mobile-meta"><span>{timelineTypeLabels[entry.badge]}</span><span aria-hidden="true">·</span>{entry.role}<span aria-hidden="true">·</span>{entry.organization}</p>
                    <h4>{entry.title}</h4>
                    <p className="timeline-mobile-description">{highlightTimelineNumbers(entry.description)}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
        <div className="timeline-viewport" ref={(node) => { strip.ref.current = node; viewportRef.current = node; }} dir="ltr" tabIndex={0} role="region" aria-label="Timeline entries, newest first" onKeyDown={(event) => { if (!window.matchMedia('(min-width: 701px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) strip.onKeyDown(event); }}>
          <div className="timeline-track" ref={trackRef}>
            <div className="timeline-progress" aria-hidden="true" />
            <div className="timeline-start" aria-hidden="true"><span className="timeline-start-square" /><span className="timeline-start-label">NOW</span></div>
            {timelineOrdered.map((entry, index) => (
              <article className="timeline-entry" data-state={index === strip.active ? 'current' : index < strip.active ? 'reached' : 'upcoming'} key={`${entry.date}-${entry.title}`}>
                <div className="timeline-entry-head">
                  <div className="timeline-year">{entry.year}</div>
                  <span className={`timeline-badge badge-${entry.badge.toLowerCase()}`}>{entry.badge}</span>
                </div>
                <div className="timeline-entry-body">
                  <h3>{entry.title}</h3>
                  <p className="timeline-role">{entry.role} <span>·</span> {entry.organization}</p>
                  <p>{entry.description}</p>
                </div>
              </article>
            ))}
            <div className="timeline-end" aria-hidden="true"><span className="timeline-end-square" /><span className="timeline-end-label">{timelineOrdered[timelineOrdered.length - 1]?.year}</span></div>
          </div>
        </div>
        <p className="sr-only" role="status">{strip.announcement}</p>
        <div className="timeline-footer"><button className="timeline-cta" onClick={() => scrollToSection('contact', 'Contact')}>Start a conversation <ArrowUpRight /></button><span className="timeline-counter" data-timeline-counter aria-hidden="true">01 / {String(timelineOrdered.length).padStart(2, '0')}</span></div>
      </div>
    </section>
  );
}

const certificationGroups = certificationCategoryOrder
  .map((category: CertificationCategory) => ({
    category,
    items: certifications
      .filter((cert) => cert.category === category)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
  }))
  .filter((group) => group.items.length > 0);

const CREDENTIAL_PILE_SEED = 534;
type CredentialPileLayout = { x: number; y: number; width: number; rotation: number; z: number };

function createSeededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    let next = value += 0x6D2B79F5;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function createCredentialPileLayout(aspects: number[], width: number, height: number): CredentialPileLayout[] {
  const count = aspects.length;
  if (!count) return [];
  const random = createSeededRandom(CREDENTIAL_PILE_SEED);
  const columns = Math.min(count, Math.max(2, Math.floor(Math.sqrt(count * 1.4 * (width / Math.max(height, 1))))));
  const rows = Math.ceil(count / columns);
  const slots = Array.from({ length: count }, (_, index) => ({ column: index % columns, row: Math.floor(index / columns) }));
  for (let index = slots.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [slots[index], slots[other]] = [slots[other], slots[index]];
  }
  const zOrder = Array.from({ length: count }, (_, index) => index);
  const zRandom = createSeededRandom(CREDENTIAL_PILE_SEED ^ 0x9E3779B9);
  for (let index = zOrder.length - 1; index > 0; index -= 1) {
    const other = Math.floor(zRandom() * (index + 1));
    [zOrder[index], zOrder[other]] = [zOrder[other], zOrder[index]];
  }
  return slots.map((slot, index) => {
    const cardWidth = 46.5 * (0.97 + 0.06 * random());
    const rotation = (random() < 0.5 ? -1 : 1) * (2 + 12 * random());
    const xStep = 100 / columns;
    const yStep = 100 / rows;
    let x = (slot.column + 0.5) * xStep + (random() - 0.5) * 0.8 * xStep;
    let y = (slot.row + 0.5) * yStep + (random() - 0.5) * 0.8 * yStep;
    const aspect = aspects[index];
    const cardHeight = cardWidth * (width / Math.max(height, 1)) / aspect;
    const angle = rotation * Math.PI / 180;
    const halfX = (cardWidth * Math.abs(Math.cos(angle)) + cardHeight * Math.abs(Math.sin(angle))) / 2;
    const halfY = (cardWidth * Math.abs(Math.sin(angle)) + cardHeight * Math.abs(Math.cos(angle))) / 2;
    x = Math.max(halfX - 2, Math.min(100 - halfX + 2, x));
    y = Math.max(halfY - 2, Math.min(100 - halfY + 2, y));
    return { x, y, width: cardWidth, rotation, z: zOrder[index] + 1 };
  });
}

function CertificationsSection() {
  const [modalCert, setModalCert] = useState<Certification | null>(null);
  const [selectedCertId, setSelectedCertId] = useState(() => certifications.find((cert) => cert.image)?.id ?? certifications[0]?.id ?? '');
  const credentialButtonsRef = useRef(new Map<string, HTMLButtonElement>());
  const pileButtonsRef = useRef(new Map<string, HTMLButtonElement>());
  const listPanelRef = useRef<HTMLDivElement>(null);
  const deskStageRef = useRef<HTMLDivElement>(null);
  const [deskStageSize, setDeskStageSize] = useState({ width: 0, height: 0 });
  const modalTriggerRef = useRef<HTMLButtonElement | null>(null);
  const swipeStartRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressPileClickRef = useRef(false);
  const credentialsInOrder = certificationGroups.flatMap((group) => group.items);
  const filteredGroups = certificationGroups;
  const filteredCredentials = credentialsInOrder;
  const filteredImageCredentials = filteredCredentials.filter((cert) => cert.image);
  const pileLayout = useMemo(() => createCredentialPileLayout(filteredImageCredentials.map((cert) => cert.issuer === 'Microsoft' ? 1650 / 1275 : 1938 / 1313), deskStageSize.width, deskStageSize.height), [filteredImageCredentials.length, filteredImageCredentials.map((cert) => cert.issuer).join('|'), deskStageSize.height, deskStageSize.width]);
  const selectedCert = filteredCredentials.find((cert) => cert.id === selectedCertId) ?? filteredCredentials[0];
  const selectedIndex = selectedCert ? filteredCredentials.findIndex((cert) => cert.id === selectedCert.id) : 0;
  const isModalOpen = modalCert !== null;

  useLayoutEffect(() => {
    const stage = deskStageRef.current;
    if (!stage) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setDeskStageSize((current) => current.width === width && current.height === height ? current : { width, height });
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isModalOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prevOverflow; };
  }, [isModalOpen]);

  const selectCert = (cert: Certification) => {
    setSelectedCertId(cert.id);
  };
  const chooseRelative = (cert: Certification, direction: -1 | 1) => {
    if (!filteredCredentials.length) return;
    const index = filteredCredentials.findIndex((item) => item.id === cert.id);
    const nextIndex = (index + direction + filteredCredentials.length) % filteredCredentials.length;
    selectCert(filteredCredentials[nextIndex]);
  };
  const revealRowInList = (cert: Certification) => {
    const panel = listPanelRef.current;
    const row = credentialButtonsRef.current.get(cert.id);
    if (!panel || !row) return;
    const overflowY = window.getComputedStyle(panel).overflowY;
    if ((overflowY !== 'auto' && overflowY !== 'scroll') || panel.scrollHeight <= panel.clientHeight) return;
    const panelRect = panel.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    if (rowRect.top < panelRect.top) panel.scrollTop -= panelRect.top - rowRect.top;
    else if (rowRect.bottom > panelRect.bottom) panel.scrollTop += rowRect.bottom - panelRect.bottom;
  };
  const focusCredentialRow = (cert: Certification) => {
    credentialButtonsRef.current.get(cert.id)?.focus({ preventScroll: true });
    revealRowInList(cert);
  };
  const handleCredentialKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, cert: Certification) => {
    if (event.altKey || event.ctrlKey || event.metaKey || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    const index = filteredCredentials.findIndex((item) => item.id === cert.id);
    const next = filteredCredentials[index + (event.key === 'ArrowDown' ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    selectCert(next);
    focusCredentialRow(next);
  };
  const handleCredentialRegionKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    const target = event.target;
    if (!(target instanceof HTMLElement) || target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const direction: -1 | 1 = event.key === 'ArrowRight' ? 1 : -1;
    const row = target.closest<HTMLButtonElement>('.credential-row-button');
    const current = row
      ? filteredCredentials.find((cert) => credentialButtonsRef.current.get(cert.id) === row)
      : selectedCert;
    if (!current) return;
    event.preventDefault();
    const index = filteredCredentials.findIndex((cert) => cert.id === current.id);
    const next = filteredCredentials[(index + direction + filteredCredentials.length) % filteredCredentials.length];
    selectCert(next);
    if (row) focusCredentialRow(next);
    else if (target.closest('.credentials-desk')) pileButtonsRef.current.get(next.id)?.focus({ preventScroll: true });
  };
  const openFullSize = (event: ReactMouseEvent<HTMLButtonElement>, cert: Certification) => {
    modalTriggerRef.current = event.currentTarget;
    setModalCert(cert);
  };
  const closeFullSize = () => {
    setModalCert(null);
    requestAnimationFrame(() => modalTriggerRef.current?.focus({ preventScroll: true }));
  };
  const navigateViewer = (direction: -1 | 1) => {
    if (!modalCert || !filteredCredentials.length) return;
    const index = filteredCredentials.findIndex((cert) => cert.id === modalCert.id);
    const next = filteredCredentials[(index + direction + filteredCredentials.length) % filteredCredentials.length];
    setModalCert(next);
    setSelectedCertId(next.id);
  };
  const handleDeskPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') swipeStartRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const handleDeskPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy) * 1.25) return;
    if (!selectedCert) return;
    suppressPileClickRef.current = true;
    window.setTimeout(() => { suppressPileClickRef.current = false; }, 400);
    chooseRelative(selectedCert, dx < 0 ? 1 : -1);
  };

  return (
    <>
      <section className="ink-section certifications-section" id="certifications" aria-labelledby="certifications-title">
        <div className="container">
          <div className="section-heading-row">
            <h2 id="certifications-title">Industry<br /><em>credentials</em></h2>
            <div className="heading-side">
              <SectionLabel>Credentials</SectionLabel>
            </div>
          </div>
          <div className="credentials-index" onKeyDown={handleCredentialRegionKeyDown}>
            <div className="credentials-desk" role="group" aria-label="Certificate preview desk">
              <div
                className="credentials-desk-stage"
                id="credentials-desk"
                ref={deskStageRef}
                onPointerDown={handleDeskPointerDown}
                onPointerUp={handleDeskPointerUp}
                onPointerCancel={() => { swipeStartRef.current = null; }}
              >
                {filteredImageCredentials.map((cert, index) => {
                  const active = selectedCert?.id === cert.id;
                  const layout = pileLayout[index] ?? { x: 50, y: 50, width: 46.5, rotation: 2, z: index + 1 };
                  const imageDimensions = cert.issuer === 'Microsoft' ? { width: 1650, height: 1275 } : { width: 1938, height: 1313 };
                  const activeScale = Math.min(0.88 / (layout.width / 100), 0.88 / (layout.width * (deskStageSize.width / Math.max(deskStageSize.height, 1)) / (imageDimensions.width / imageDimensions.height) / 100));
                  return (
                    <button
                      type="button"
                      key={cert.id}
                      ref={(element) => { if (element) pileButtonsRef.current.set(cert.id, element); else pileButtonsRef.current.delete(cert.id); }}
                      className={`credential-pile-card${active ? ' is-active' : ''}`}
                      style={{
                        left: active ? '50%' : `${layout.x}%`, top: active ? '50%' : `${layout.y}%`, width: `${layout.width}%`,
                        zIndex: active ? filteredImageCredentials.length + 1 : layout.z,
                        aspectRatio: `${imageDimensions.width} / ${imageDimensions.height}`,
                        '--pile-rotation': `${layout.rotation}deg`, '--active-scale': activeScale,
                      } as CSSProperties}
                      aria-pressed={active}
                      aria-label={active ? `Selected ${cert.title} certificate` : `Select ${cert.title} certificate for preview`}
                      onClick={() => {
                        if (suppressPileClickRef.current) { suppressPileClickRef.current = false; return; }
                        selectCert(cert);
                      }}
                    >
                      <img src={cert.image} alt={`${cert.title} certificate`} width={imageDimensions.width} height={imageDimensions.height} loading="lazy" decoding="async" draggable={false} />
                    </button>
                  );
                })}
                {!selectedCert?.image && <div className="credential-pending-placeholder" role="status">IT PASSPORT · PASSED · CERTIFICATE PENDING</div>}
              </div>
              <div className="credentials-desk-bar">
                <p className="credentials-desk-caption">{selectedCert?.title} <span aria-hidden="true">·</span> {selectedCert?.issuer} <span aria-hidden="true">·</span> {selectedCert && formatCertDate(selectedCert.date)}{selectedCert?.credentialId ? ` · ID ${selectedCert.credentialId}` : ''}</p>
                <button
                  type="button"
                  className={`credentials-full-size${selectedCert?.image ? '' : ' is-pending'}`}
                  onClick={(event) => { if (selectedCert?.image) openFullSize(event, selectedCert); }}
                  aria-haspopup={selectedCert?.image ? 'dialog' : undefined}
                  aria-label={selectedCert?.image ? 'Open full size' : 'Certificate pending'}
                  aria-disabled={!selectedCert?.image}
                  title={selectedCert?.image ? 'Open full size' : undefined}
                >
                  {selectedCert?.image ? <svg className="credential-expand-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M8 3H3v5m0-5 7 7m6-7h5v5m0-5-7 7m7 8v5h-5m5 0-7-7m-6 7H3v-5m0 5 7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" /></svg> : 'Certificate pending'}
                </button>
                <span className="credential-counter" aria-live="polite">{String(selectedIndex + 1).padStart(2, '0')} / {String(filteredCredentials.length).padStart(2, '0')}</span>
              </div>
            </div>
            <div className="credential-list-panel" role="group" aria-label="Credentials list" ref={listPanelRef}>
              {filteredGroups.map((group) => (
                <section className="credential-group" key={group.category} aria-labelledby={`credential-group-${categorySlug(group.category)}`}>
                  <div className="credential-group-head">
                    <h3 id={`credential-group-${categorySlug(group.category)}`}>{group.category}</h3>
                    <span className="credential-group-count">{String(group.items.length).padStart(2, '0')}</span>
                  </div>
                  <ul className="credential-list">
                    {group.items.map((cert) => {
                      const active = selectedCert?.id === cert.id;
                      return (
                        <li className="credential-row" key={cert.id}>
                          <button
                            ref={(element) => { if (element) credentialButtonsRef.current.set(cert.id, element); else credentialButtonsRef.current.delete(cert.id); }}
                            type="button"
                            className={`credential-row-button${active ? ' is-active' : ''}`}
                            aria-pressed={active}
                            aria-controls="credentials-desk"
                            onClick={() => selectCert(cert)}
                            onKeyDown={(event) => handleCredentialKeyDown(event, cert)}
                          >
                            <span className="credential-row-number">{String(filteredCredentials.findIndex((item) => item.id === cert.id) + 1).padStart(2, '0')}</span>
                            <span className="credential-row-copy">
                              <span className="credential-row-title">{cert.title}</span>
                              <span className="credential-row-meta"><span className="credential-issuer">{cert.issuer}</span><time dateTime={cert.date}>{formatCertDate(cert.date)}</time>{cert.credentialId && <span className="credential-id">ID {cert.credentialId}</span>}{cert.comingSoon && <span className="credential-row-pending">{cert.status} · Pending</span>}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>
      {modalCert && <CertModal cert={modalCert} certificates={filteredCredentials} onNavigate={(direction) => navigateViewer(direction)} close={closeFullSize} />}
    </>
  );
}

function CertModal({ cert, certificates: viewerCertificates, onNavigate, close }: { cert: Certification; certificates: Certification[]; onNavigate: (direction: -1 | 1) => void; close: () => void }) {
  const titleId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);
  useEffect(() => { setFailed(false); }, [cert.id]);
  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      onNavigate(event.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])');
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="dialog-backdrop cert-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }} onWheel={(event) => event.stopPropagation()}>
      <section ref={dialogRef} className="dialog cert-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={handleDialogKeyDown}>
        <div className="dialog-chrome">
          <span className="palette-lights" aria-hidden="true"><i /><i /><i /></span>
          <span>CREDENTIAL / {cert.issuer}</span>
          <button ref={closeButtonRef} className="dialog-close" onClick={close}><span aria-hidden="true">×</span><span className="sr-only">Close certificate dialog</span></button>
        </div>
        <div className="dialog-content cert-content">
          <h2 id={titleId}>{cert.title}</h2>
          <dl className="cert-meta">
            <div><dt>Issuer</dt><dd>{cert.issuer}</dd></div>
            <div><dt>Date</dt><dd>{formatCertDate(cert.date)}</dd></div>
            {cert.credentialId && <div><dt>Credential ID</dt><dd>{cert.credentialId}</dd></div>}
            {cert.status && <div><dt>Status</dt><dd>{cert.status}</dd></div>}
          </dl>
          {!cert.image ? (
            <p className="cert-placeholder">{cert.comingSoon ? 'Certificate Pending' : 'No preview available.'}</p>
          ) : failed ? (
            <p className="cert-placeholder">Certificate preview unavailable.</p>
          ) : (
            <img className="cert-image no-copy-img" src={cert.image} alt={`${cert.title} certificate`} loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} />
          )}
          <div className="cert-actions">
            <span className="credential-counter">{String(viewerCertificates.findIndex((item) => item.id === cert.id) + 1).padStart(2, '0')} / {String(viewerCertificates.length).padStart(2, '0')}</span>
            <button className="dialog-action" onClick={close}>Close credential <span aria-hidden="true">↗</span></button>
          </div>
        </div>
      </section>
    </div>
  );
}

function CaseStudyPage({ project, nextProject, onHome, onBack, onOpen }: { project: Project & { caseStudy?: ProjectCaseStudy }; nextProject: Project | null; onHome: () => void; onBack: () => void; onOpen: (project: Project) => void }) {
  const titleId = useId();
  const study = project.caseStudy;
  const hasStudy = !!study;
  return (
    <main className="case-study" aria-labelledby={titleId}>
      <div className="container">
        <nav className="case-breadcrumb" aria-label="Breadcrumb">
          <a href="/" onClick={(event) => { event.preventDefault(); onHome(); }}>JEDV<span aria-hidden="true">_</span></a>
          <span aria-hidden="true">/</span>
          <a href="/#projects" onClick={(event) => { event.preventDefault(); onBack(); }}>Projects</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{project.title}</span>
        </nav>
        <article>
          <header className="case-header">
            <div className="case-kicker"><StatusBadge status={project.status} /><span>{project.year}</span><span>{project.role}</span></div>
            <h1 id={titleId}>{project.title}</h1>
            <p className="case-deck">{project.subtitle}</p>
            <dl className="case-meta">
              <div><dt>Role</dt><dd>{project.role}</dd></div>
              <div><dt>Year</dt><dd>{project.year}</dd></div>
              <div><dt>Stack</dt><dd>{project.stack.join(' / ')}</dd></div>
              <div><dt>Outcome</dt><dd>{project.outcome}</dd></div>
            </dl>
          </header>
          {hasStudy ? (
            <div className="case-body">
              <section className="case-section"><h2>Context</h2><p>{study.context}</p></section>
              <section className="case-section"><h2>Constraints</h2><ul>{study.constraints.map((item) => <li key={item}>{item}</li>)}</ul></section>
              <section className="case-section"><h2>Approach</h2><ul>{study.approach.map((item) => <li key={item}>{item}</li>)}</ul></section>
              <section className="case-section"><h2>Decisions</h2><ul>{study.decisions.map((item) => <li key={item}>{item}</li>)}</ul></section>
              <section className="case-section"><h2>Outcome</h2><p>{project.outcome}</p></section>
              <section className="case-section"><h2>Evidence</h2><p>{study.evidence}</p></section>
            </div>
          ) : (
            <div className="case-body case-body-summary">
              <section className="case-section"><h2>Overview</h2>{project.details.length > 0 ? project.details.map((d, i) => <p key={i}>{d}</p>) : <p>{project.outcome}</p>}</section>
            </div>
          )}
          <footer className="case-footer">
            <a href="/#projects" onClick={(event) => { event.preventDefault(); onBack(); }}>← All projects</a>
            {nextProject && <a href={`/projects/${nextProject.id}`} onClick={(event) => { event.preventDefault(); onOpen(nextProject); }}>Next: {nextProject.title} <span aria-hidden="true">→</span></a>}
          </footer>
        </article>
      </div>
    </main>
  );
}

function CommandPalette({ inputRef, query, setQuery, selectedCommand, setSelectedCommand, commands, onKeyDown, close }: { inputRef: React.RefObject<HTMLInputElement | null>; query: string; setQuery: (value: string) => void; selectedCommand: number; setSelectedCommand: (value: number) => void; commands: PaletteCommand[]; onKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => void; close: () => void }) {
  const labelId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [fadeTop, setFadeTop] = useState(false);
  const [fadeBottom, setFadeBottom] = useState(false);

  // STEP 2: edge fades appear only when more content exists in that direction.
  const updateFades = () => {
    const el = listRef.current;
    if (!el) return;
    const canScroll = el.scrollHeight - el.clientHeight > 2;
    setFadeTop(canScroll && el.scrollTop > 2);
    setFadeBottom(canScroll && el.scrollTop + el.clientHeight < el.scrollHeight - 2);
  };

  useEffect(() => {
    updateFades();
  }, [commands.length, query]);

  // STEP 2: keyboard nav keeps the active row visible (nearest = no page jump).
  useEffect(() => {
    listRef.current
      ?.querySelectorAll('.command-row')[selectedCommand]
      ?.scrollIntoView({ block: 'nearest' });
  }, [selectedCommand, commands.length]);

  return <div className="palette-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}><section className="command-palette" role="dialog" aria-modal="true" aria-labelledby={labelId}><div className="palette-chrome"><span className="palette-lights" aria-hidden="true"><i /><i /><i /></span><span id={labelId}>JEDV COMMAND PALETTE</span><button className="palette-close" onClick={close}>Esc<span className="sr-only"> — close command palette</span></button></div><div className="palette-input-row"><span aria-hidden="true" className="palette-prompt">›</span><input ref={inputRef} value={query} onChange={(event) => { setQuery(event.target.value); setSelectedCommand(0); }} onKeyDown={onKeyDown} placeholder="Type a command or search…" aria-label="Search commands" role="combobox" aria-controls="command-list" aria-autocomplete="list" aria-expanded="true" /><kbd>ESC</kbd></div><div ref={listRef} onScroll={updateFades} className={`command-list${fadeTop ? ' can-fade-top' : ''}${fadeBottom ? ' can-fade-bottom' : ''}`} id="command-list" role="listbox" aria-label="Commands">{commands.length === 0 ? <p className="empty-command">No matching command. Try a section, project, or action.</p> : commands.map((command, index) => <button className={`command-row ${selectedCommand === index ? 'is-selected' : ''}`} key={command.id} role="option" aria-selected={selectedCommand === index} onMouseEnter={() => setSelectedCommand(index)} onClick={command.action}><span className="command-icon" aria-hidden="true">{command.group === 'Projects' ? '▣' : command.group === 'Actions' ? '↯' : '→'}</span><span className="command-label"><strong>{command.label}</strong><small>{command.group}</small></span><span className="command-hint">{command.hint}</span></button>)}</div><div className="palette-footer"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> select</span><span><kbd>esc</kbd> close</span></div></section></div>;
}

export default App;
