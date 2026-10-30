import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { ThemeScript } from '../src/components/ThemeScript.js';
import { createThemeCookie } from '../src/server.js';

/**
 * Render ThemeScript and return the inline script source it emitted.
 */
function scriptSource(props?: { cookieName?: string }) {
  const { container } = render(<ThemeScript {...props} />);
  const el = container.querySelector('script');
  if (!el) throw new Error('ThemeScript rendered no <script> element');
  return el.innerHTML;
}

/**
 * Run the emitted script against a given document.cookie value and report the
 * data-theme it would apply. This exercises the real script body rather than a
 * reimplementation of it.
 */
function applyWith(source: string, cookie: string, prefersDark: boolean) {
  const root = { attrs: {} as Record<string, string> };
  const fakeDocument = {
    cookie,
    documentElement: {
      setAttribute: (k: string, v: string) => {
        root.attrs[k] = v;
      },
    },
  };
  const fakeWindow = { matchMedia: () => ({ matches: prefersDark }) };

  // eslint-disable-next-line no-new-func
  new Function('document', 'window', 'atob', source)(
    fakeDocument,
    fakeWindow,
    (b64: string) => Buffer.from(b64, 'base64').toString('binary')
  );

  return root.attrs['data-theme'] ?? null;
}

describe('ThemeScript', () => {
  describe('rendering', () => {
    it('renders an inline script with no src', () => {
      const { container } = render(<ThemeScript />);
      const el = container.querySelector('script')!;

      expect(el).toBeTruthy();
      expect(el.getAttribute('src')).toBeNull();
    });

    it('is synchronous — never defer or async, or it cannot beat the paint', () => {
      const { container } = render(<ThemeScript />);
      const el = container.querySelector('script')!;

      expect(el.hasAttribute('defer')).toBe(false);
      expect(el.hasAttribute('async')).toBe(false);
    });

    it('reads the default cookie name', () => {
      expect(scriptSource()).toContain('"theme"');
    });

    it('reads a custom cookie name', () => {
      expect(scriptSource({ cookieName: 'my_theme-2' })).toContain('"my_theme-2"');
    });
  });

  describe('cookieName validation', () => {
    // Each of these would break out of the string literal, close the script
    // tag, or corrupt the cookie-matching regex if interpolated raw.
    const hostileNames = [
      ["string break", "'); evil(); ('"],
      ['script tag close', '</script><script>evil()</script>'],
      ['regex metacharacters', 'theme|.*'],
      ['backslash escape', 'theme\\'],
      ['double quote', 'the"me'],
      ['newline', 'theme\nevil()'],
      ['empty string', ''],
      ['whitespace', 'my theme'],
    ] as const;

    it.each(hostileNames)('rejects %s', (_label, name) => {
      expect(() => scriptSource({ cookieName: name })).toThrow(/invalid cookieName/i);
    });

    it('never emits an unescaped script-closing tag', () => {
      // Guard the output itself, not just the input filter.
      expect(scriptSource({ cookieName: 'theme' })).not.toContain('</script');
    });
  });

  describe('behaviour of the emitted script', () => {
    it('applies the stored theme from a React Router cookie', async () => {
      const header = await createThemeCookie().setTheme('dark');
      const cookie = header.split(';')[0];

      // System says light; the cookie must win.
      expect(applyWith(scriptSource(), cookie, false)).toBe('dark');
    });

    it('prefers the cookie over the system preference in both directions', async () => {
      const header = await createThemeCookie().setTheme('light');
      const cookie = header.split(';')[0];

      expect(applyWith(scriptSource(), cookie, true)).toBe('light');
    });

    it('falls back to the system preference when no cookie is set', () => {
      expect(applyWith(scriptSource(), '', true)).toBe('dark');
      expect(applyWith(scriptSource(), '', false)).toBe('light');
    });

    it('falls back to the system preference when the cookie is malformed', () => {
      expect(applyWith(scriptSource(), 'theme=not-base64-json', true)).toBe('dark');
    });

    it('ignores a cookie holding an unrecognised theme', async () => {
      // Valid base64 JSON, invalid theme — must not be written to data-theme.
      const encoded = Buffer.from(JSON.stringify('neon'), 'binary').toString('base64');

      expect(applyWith(scriptSource(), `theme=${encoded}`, false)).toBeNull();
    });

    it('reads the custom cookie name and ignores the default one', async () => {
      const header = await createThemeCookie('my_theme').setTheme('dark');
      const custom = header.split(';')[0];

      expect(applyWith(scriptSource({ cookieName: 'my_theme' }), custom, false)).toBe('dark');
      // The default-named script must not pick up the custom cookie.
      expect(applyWith(scriptSource(), custom, false)).toBe('light');
    });
  });
});
