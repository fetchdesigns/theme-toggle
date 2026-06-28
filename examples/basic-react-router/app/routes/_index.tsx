import { useLoaderData } from 'react-router';
import { useEffect, useRef, useState } from 'react';
import { ThemeToggle, getThemeFromCookie } from '@fetchdesigns/theme-toggle-react-router';
import type { Theme } from '@fetchdesigns/theme-toggle-react-router';
import type { Route } from './+types/_index';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import readmeContent from '../../../../packages/react-router/README.md?raw';

export async function loader({ request }: Route.LoaderArgs) {
  const theme = await getThemeFromCookie(request);
  return { theme };
}

// Strip the package-name H1 from the README (used for nav parsing)
const docsForNav = readmeContent.replace(/^# [^\n]+\n+/, '');
// Also strip the Features section — we render our own styled version
const docsContent = docsForNav.replace(/## Features\n[\s\S]*?\n(?=## )/, '');

function slugify(raw: string): string {
  return raw
    .replace(/`([^`]+)`/g, '$1')  // strip backtick code spans, keep inner text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')  // < > / and everything non-alphanumeric → hyphen
    .replace(/(^-|-$)/g, '');
}

interface NavItem { id: string; label: string; level: number; }

function parseNav(md: string): NavItem[] {
  const items: NavItem[] = [];
  let inCode = false;
  for (const l of md.split('\n')) {
    if (/^`{3,}/.test(l)) { inCode = !inCode; continue; }
    if (inCode) continue;
    const m = l.match(/^(#{2,3}) (.+)$/);
    if (!m) continue;
    const clean = m[2].replace(/`([^`]+)`/g, '$1').trim();
    const id = slugify(m[2]);
    if (id && clean) items.push({ id, label: clean, level: m[1].length });
  }
  return items;
}

const navItems = parseNav(docsForNav);

function nodeText(n: React.ReactNode): string {
  if (!n) return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(nodeText).join('');
  if (typeof n === 'object' && 'props' in (n as object))
    return nodeText((n as { props?: { children?: React.ReactNode } }).props?.children);
  return '';
}

function stripCheckmark(n: React.ReactNode): React.ReactNode {
  if (typeof n === 'string') return n.replace(/^✅\s*/, '');
  if (Array.isArray(n)) {
    const [first, ...rest] = n as React.ReactNode[];
    return [stripCheckmark(first), ...rest];
  }
  if (React.isValidElement(n)) {
    const el = n as React.ReactElement<{ children?: React.ReactNode }>;
    return React.cloneElement(el, {}, stripCheckmark(el.props.children));
  }
  return n;
}

const CHECK_CIRCLE   = 'M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z';
const ICON_COPY      = ['M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.688a9.036 9.036 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75'];
const ICON_CHECK_SM  = 'M4.5 12.75l6 6 9-13.5';

function CodeBlock({ children }: { children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(nodeText(children)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <div className="code-block-wrap">
      <pre>{children}</pre>
      <button
        type="button"
        className={`code-copy-btn${copied ? ' code-copy-btn--copied' : ''}`}
        onClick={handleCopy}
        aria-label={copied ? 'Copied to clipboard' : 'Copy code to clipboard'}
      >
        <HeroIcon path={copied ? ICON_CHECK_SM : ICON_COPY} aria-hidden="true" />
        <span aria-live="polite" className="sr-only">
          {copied ? 'Copied to clipboard' : ''}
        </span>
      </button>
    </div>
  );
}

const mdComponents = {
  h1: () => null,
  h2: ({ children }: { children?: React.ReactNode }) => (
    <h2 id={slugify(nodeText(children))}>{children}</h2>
  ),
  h3: ({ children }: { children?: React.ReactNode }) => (
    <h3 id={slugify(nodeText(children))}>{children}</h3>
  ),
  pre: CodeBlock,
  li: ({ children }: { children?: React.ReactNode }) => {
    if (nodeText(children).trimStart().startsWith('✅')) {
      return (
        <li className="md-check-item">
          <HeroIcon path={CHECK_CIRCLE} className="md-check-icon" />
          <span>{stripCheckmark(children)}</span>
        </li>
      );
    }
    return <li>{children}</li>;
  },
};

// Syncs with the real header ThemeToggle via MutationObserver on data-theme

function DemoToggle({ currentTheme }: { currentTheme: Theme | null }) {
  const [synced, setSynced] = useState<Theme | null>(currentTheme);

  useEffect(() => {
    const sync = () => {
      const t = document.documentElement.getAttribute('data-theme') as Theme | null;
      setSynced(t ?? currentTheme);
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => obs.disconnect();
  }, [currentTheme]);

  return <ThemeToggle currentTheme={synced} />;
}

// ── Heroicons outline SVG renderer ────────────────────────────────────────
function HeroIcon({ path, className }: { path: string | string[]; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={className}
      aria-hidden="true"
    >
      {Array.isArray(path)
        ? path.map((d, i) => <path key={i} strokeLinecap="round" strokeLinejoin="round" d={d} />)
        : <path strokeLinecap="round" strokeLinejoin="round" d={path} />}
    </svg>
  );
}

const FEATURES: Array<{ label: string; icon: string | string[] }> = [
  {
    label: 'Light/Dark theme switching',
    // sun (outline)
    icon: 'M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z',
  },
  {
    label: 'System theme detection with fallback',
    // arrow-path (outline)
    icon: 'M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99',
  },
  {
    label: 'SSR-friendly: no flash of wrong theme',
    // rocket-launch (outline)
    icon: 'M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  },
  {
    label: 'Client-side optimistic updates',
    // bolt (outline)
    icon: 'm3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z',
  },
  {
    label: 'Accessible',
    // eye (outline — two paths)
    icon: [
      'M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z',
      'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    ],
  },
  {
    label: 'Progressive enhancement. Works without JavaScript.',
    // arrow-trending-up (outline)
    icon: 'M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941',
  },
  {
    label: 'Customizable icons and styling',
    // paint-brush (outline)
    icon: 'M9.53 16.122a3 3 0 0 0-5.78 1.128 2.25 2.25 0 0 1-2.4 2.245 4.5 4.5 0 0 0 8.4-2.245c0-.399-.078-.78-.22-1.128Zm0 0a15.998 15.998 0 0 0 3.388-1.62m-5.043-.025a15.994 15.994 0 0 1 1.622-3.395m3.42 3.42a15.995 15.995 0 0 0 4.764-4.648l3.876-5.814a1.151 1.151 0 0 0-1.597-1.597L14.146 6.32a15.996 15.996 0 0 0-4.649 4.763m3.42 3.42a6.776 6.776 0 0 0-3.42-3.42',
  },
  {
    label: 'Small bundle size',
    // cube (outline)
    icon: 'M21 7.5l-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9',
  },
];

function FeaturesSection() {
  return (
    <section>
      <h2 id="features">Features</h2>
      <ul className="features-grid" role="list">
        {FEATURES.map((f, i) => (
          <li key={i} className="feature-item">
            <HeroIcon path={f.icon} className={`feature-icon feature-icon--${i + 1}`} />
            <span>{f.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Home() {
  const { theme } = useLoaderData<typeof loader>();
  const [activeId, setActiveId] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const browserRef = useRef<HTMLDivElement>(null);

  // Syntax highlighting CSS — the correct stylesheet is server-rendered by root.tsx.
  // This effect only swaps it when the user toggles the theme client-side.
  useEffect(() => {
    const DARK  = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/a11y-dark.min.css';
    const LIGHT = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/a11y-light.min.css';
    const apply = () => {
      const attr = document.documentElement.getAttribute('data-theme');
      const isDark = attr === 'dark' || (!attr && window.matchMedia('(prefers-color-scheme: dark)').matches);
      const href = isDark ? DARK : LIGHT;
      const existing = document.querySelector<HTMLLinkElement>('link[data-highlight-theme]');
      if (existing?.href === href) return; // already correct — don't swap
      existing?.remove();
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.setAttribute('data-highlight-theme', '');
      document.head.appendChild(link);
    };
    apply();
    const obs = new MutationObserver(apply);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, [theme]);

  // Border beam — rainbow light travels around the browser edge
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wrap = browserRef.current;
    if (!wrap) return;

    const play = () => {
      wrap.classList.remove('browser-glow-active');
      void wrap.offsetWidth;
      wrap.classList.add('browser-glow-active');
      wrap.addEventListener(
        'animationend',
        () => wrap.classList.remove('browser-glow-active'),
        { once: true },
      );
    };

    const t = setTimeout(play, 500);
    wrap.addEventListener('mouseenter', play);
    return () => {
      clearTimeout(t);
      wrap.removeEventListener('mouseenter', play);
    };
  }, []);

  // Scrollspy
  useEffect(() => {
    const els = navItems
      .map(({ id }) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[];
    if (!els.length) return;

    const obs = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setActiveId(e.target.id);
            break;
          }
        }
      },
      { rootMargin: '-8% 0% -70% 0%' },
    );
    els.forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <main>
      {/* ── HERO ───────────────────────────────────────────── */}
      <section className="hero-section" aria-label="Demo">
        <div className="hero-inner">

          {/* Copy — DOM first for SEO/a11y, visually on the right via CSS order */}
          <div className="hero-copy">
            <p className="hero-eyebrow">React Router · npm package</p>
            <h1 className="hero-h1">
              <em className="accent-pe">Progressively enhanced,</em>
              <br />
              <em className="accent-a">accessible</em> theme toggle.
            </h1>
            <p className="hero-sub">
              SSR-safe. Works without JavaScript.
            </p>
            <pre className="hero-install">
              <code>
                <span className="hero-dollar">$</span>
                {' npm install @fetchdesigns/theme-toggle-react-router'}
              </code>
            </pre>
            <div className="hero-badges" aria-label="Package stats">
              <img src="https://img.shields.io/npm/v/@fetchdesigns/theme-toggle-react-router" alt="npm version" height="20" />
              <img src="https://img.shields.io/bundlephobia/minzip/@fetchdesigns/theme-toggle-react-router" alt="bundle size" height="20" />
              <img src="https://img.shields.io/npm/types/@fetchdesigns/theme-toggle-react-router" alt="TypeScript types" height="20" />
              <img src="https://img.shields.io/npm/l/@fetchdesigns/theme-toggle-react-router" alt="MIT License" height="20" />
            </div>
          </div>

          {/* Browser chrome */}
          <div className="hero-browser-wrap" ref={browserRef}>
            <p className="sr-only">
              Interactive demo: a simulated browser window showing the theme toggle in context. Use the toggle inside to switch between light and dark themes.
            </p>
            <div className="hero-browser" role="presentation">

              {/* macOS title bar */}
              <div className="hero-bar" aria-hidden="true">
                <div className="hero-dots">
                  <span className="hero-dot" style={{ background: '#ff5f57' }} />
                  <span className="hero-dot" style={{ background: '#ffbd2e' }} />
                  <span className="hero-dot" style={{ background: '#28ca41' }} />
                </div>
                <div className="hero-url">example.com</div>
              </div>

              {/* Simulated page */}
              <div className="hero-page">

                {/* Full-size header with the real ThemeToggle */}
                <header className="hero-fake-header">
                  <div className="hero-fake-logo" aria-hidden="true">
                    <div className="hero-fake-logo-circle" />
                    <span className="hero-skeleton-bar" style={{ width: '64px' }} />
                  </div>
                  <div className="hero-toggle-area hero-toggle-glow">
                    <DemoToggle currentTheme={theme} />
                  </div>
                </header>

                {/* Blurred page content */}
                <div className="hero-page-body" aria-hidden="true">
                  <div className="hero-content-row" style={{ width: '72%' }} />
                  <div className="hero-content-row" style={{ width: '52%' }} />
                  <div className="hero-content-grid">
                    <div className="hero-content-card" />
                    <div className="hero-content-card" />
                  </div>
                  <div className="hero-content-row" style={{ width: '65%' }} />
                </div>

                {/* Hint centered at the bottom, above the fade */}
                <span className="hero-toggle-hint" aria-hidden="true">
                  click the toggle to try it ↑
                </span>

                {/* Fade to black at the bottom */}
                <div className="hero-page-fade" aria-hidden="true" />
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── CONTENT (sidebar + docs) ────────────────────────── */}
      <div className="content-layout">

        {/* Mobile sidebar toggle */}
        <button
          className="sidebar-mobile-btn"
          onClick={() => setSidebarOpen(o => !o)}
          aria-expanded={sidebarOpen}
          aria-controls="sidebar-nav"
        >
          {sidebarOpen ? 'On this page ↑' : 'On this page ↓'}
        </button>

        {/* Sidebar */}
        <aside
          id="sidebar-nav"
          className={`sidebar${sidebarOpen ? ' sidebar--open' : ''}`}
        >
          <nav aria-label="Page sections">
            <ul className="sidebar-list">
              {navItems.map(item => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={[
                      'sidebar-link',
                      item.level === 3 ? 'sidebar-link--sub' : '',
                      activeId === item.id ? 'sidebar-link--active' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => {
                      setActiveId(item.id);
                      setSidebarOpen(false);
                    }}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        {/* Markdown docs */}
        <article className="docs-content">
          <FeaturesSection />
          <Markdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={mdComponents as Parameters<typeof Markdown>[0]['components']}
          >
            {docsContent}
          </Markdown>
        </article>

      </div>

      <footer className="site-footer">
        <div className="site-footer-inner">

          {/* Left: GitHub + npm */}
          <div className="site-footer-icons">
            <a
              href="https://github.com/fetchdesigns/theme-toggle"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub repository"
              className="site-footer-icon-link"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true" width="18" height="18">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
              </svg>
            </a>
            <a
              href="https://www.npmjs.com/package/@fetchdesigns/theme-toggle-react-router"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="npm package"
              className="site-footer-icon-link"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true" width="18" height="18">
                <path d="M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L12.04 19.17H5.113z" />
              </svg>
            </a>
          </div>

          {/* Center: copyright */}
          <p className="site-footer-copy">
            &copy; {new Date().getFullYear()}{' '}
            <a href="https://www.fetchdesigns.com" target="_blank" rel="noopener noreferrer">
              Fetch Designs
            </a>
            {' · '}
            <span>MIT License</span>
          </p>

          {/* Right: back to top */}
          <a
            href="#"
            className="site-footer-top"
            aria-label="Back to top of page"
            onClick={(e) => { e.preventDefault(); document.documentElement.scrollTop = 0; }}
          >
            ↑ Back to top
          </a>

        </div>
      </footer>
    </main>
  );
}
