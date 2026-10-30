import { describe, it, expect } from 'vitest';
import {
  createThemeCookie,
  defaultThemeCookie,
  getThemeFromCookie,
  THEME_COOKIE_NAME,
} from '../src/server.js';

/** Build a Request carrying the given Set-Cookie header back as a Cookie. */
function requestWithCookie(setCookieHeader: string) {
  return new Request('https://app.test/', {
    headers: { Cookie: setCookieHeader.split(';')[0] },
  });
}

describe('server utilities', () => {
  it('exports the default cookie name', () => {
    expect(THEME_COOKIE_NAME).toBe('theme');
  });

  describe('round trip', () => {
    it('reads back a theme it wrote', async () => {
      const cookie = createThemeCookie();

      for (const theme of ['light', 'dark'] as const) {
        const header = await cookie.setTheme(theme);
        await expect(cookie.getTheme(requestWithCookie(header))).resolves.toBe(theme);
      }
    });

    it('round trips under a custom cookie name', async () => {
      const cookie = createThemeCookie('my_theme');
      const header = await cookie.setTheme('dark');

      expect(header).toMatch(/^my_theme=/);
      await expect(cookie.getTheme(requestWithCookie(header))).resolves.toBe('dark');
    });

    it('does not read a cookie written under a different name', async () => {
      const header = await createThemeCookie('my_theme').setTheme('dark');

      await expect(
        createThemeCookie('other_theme').getTheme(requestWithCookie(header))
      ).resolves.toBeNull();
    });
  });

  describe('getTheme', () => {
    it('returns null when no Cookie header is present', async () => {
      await expect(
        createThemeCookie().getTheme(new Request('https://app.test/'))
      ).resolves.toBeNull();
    });

    it('returns null for an empty Cookie header', async () => {
      await expect(
        createThemeCookie().getTheme(
          new Request('https://app.test/', { headers: { Cookie: '' } })
        )
      ).resolves.toBeNull();
    });

    it('returns null for a cookie holding an unrecognised theme', async () => {
      // Written through the same cookie machinery, so the encoding is valid
      // and only the value is wrong.
      const header = await createThemeCookie().setTheme('neon' as 'dark');

      await expect(createThemeCookie().getTheme(requestWithCookie(header))).resolves.toBeNull();
    });

    it('returns null for a garbage cookie value', async () => {
      await expect(
        createThemeCookie().getTheme(
          new Request('https://app.test/', { headers: { Cookie: 'theme=%%%not-valid%%%' } })
        )
      ).resolves.toBeNull();
    });
  });

  describe('cookie attributes', () => {
    it('sets a one year Max-Age, root path, and SameSite=Lax', async () => {
      const header = await createThemeCookie().setTheme('dark');

      expect(header).toContain(`Max-Age=${365 * 24 * 60 * 60}`);
      expect(header).toContain('Path=/');
      expect(header).toContain('SameSite=Lax');
    });

    it('is readable by client script — HttpOnly would break ThemeScript', async () => {
      const header = await createThemeCookie().setTheme('dark');

      expect(header).not.toContain('HttpOnly');
    });
  });

  describe('clearTheme', () => {
    it('expires the cookie', async () => {
      const header = await createThemeCookie().clearTheme();

      expect(header).toContain('Max-Age=0');
    });
  });

  describe('deprecated default-cookie helpers', () => {
    it('getThemeFromCookie reads a cookie written by the default adapter', async () => {
      const header = await defaultThemeCookie.setTheme('dark');

      await expect(getThemeFromCookie(requestWithCookie(header))).resolves.toBe('dark');
    });

    it('getThemeFromCookie returns null when nothing is set', async () => {
      await expect(getThemeFromCookie(new Request('https://app.test/'))).resolves.toBeNull();
    });
  });
});
