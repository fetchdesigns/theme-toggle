import { describe, it, expect } from 'vitest';
import { createThemeActionHandler } from '../src/route-handler.js';
import { createThemeCookie } from '../src/server.js';

/**
 * Build the ActionFunctionArgs shape the handler reads from.
 * Only `request` is used, so params/context are stubbed.
 */
function actionArgs(formData: FormData, cookieHeader?: string) {
  const headers = new Headers();
  if (cookieHeader) headers.set('Cookie', cookieHeader);

  return {
    request: new Request('https://victim.app/theme', {
      method: 'POST',
      body: formData,
      headers,
    }),
    params: {},
    context: {},
  } as never;
}

function form(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

describe('createThemeActionHandler', () => {
  describe('theme value handling', () => {
    it('sets an explicit light theme', async () => {
      const action = createThemeActionHandler();
      const res = await action(actionArgs(form({ theme: 'light' })));

      expect(res.status).toBe(303);
      expect(res.headers.get('Set-Cookie')).toContain('theme=');
      await expect(
        createThemeCookie().getTheme(
          new Request('https://victim.app/', {
            headers: { Cookie: res.headers.get('Set-Cookie')!.split(';')[0] },
          })
        )
      ).resolves.toBe('light');
    });

    it('sets an explicit dark theme', async () => {
      const action = createThemeActionHandler();
      const res = await action(actionArgs(form({ theme: 'dark' })));

      await expect(
        createThemeCookie().getTheme(
          new Request('https://victim.app/', {
            headers: { Cookie: res.headers.get('Set-Cookie')!.split(';')[0] },
          })
        )
      ).resolves.toBe('dark');
    });

    it('flips dark to light when theme is "toggle"', async () => {
      const existing = await createThemeCookie().setTheme('dark');
      const action = createThemeActionHandler();
      const res = await action(actionArgs(form({ theme: 'toggle' }), existing.split(';')[0]));

      await expect(
        createThemeCookie().getTheme(
          new Request('https://victim.app/', {
            headers: { Cookie: res.headers.get('Set-Cookie')!.split(';')[0] },
          })
        )
      ).resolves.toBe('light');
    });

    it('defaults to dark when "toggle" is sent with no existing cookie', async () => {
      const action = createThemeActionHandler();
      const res = await action(actionArgs(form({ theme: 'toggle' })));

      await expect(
        createThemeCookie().getTheme(
          new Request('https://victim.app/', {
            headers: { Cookie: res.headers.get('Set-Cookie')!.split(';')[0] },
          })
        )
      ).resolves.toBe('dark');
    });

    it('rejects an unrecognised theme value with a 400', async () => {
      const action = createThemeActionHandler();
      await expect(action(actionArgs(form({ theme: 'neon' })))).rejects.toMatchObject({
        status: 400,
      });
    });

    it('rejects a missing theme value with a 400', async () => {
      const action = createThemeActionHandler();
      await expect(action(actionArgs(form({})))).rejects.toMatchObject({ status: 400 });
    });
  });

  describe('redirect safety', () => {
    it('honours a same-origin absolute path', async () => {
      const action = createThemeActionHandler();
      const res = await action(actionArgs(form({ theme: 'dark', redirectTo: '/dashboard?a=1' })));

      expect(res.headers.get('Location')).toBe('/dashboard?a=1');
    });

    it('falls back to "/" when redirectTo is absent', async () => {
      const action = createThemeActionHandler();
      const res = await action(actionArgs(form({ theme: 'dark' })));

      expect(res.headers.get('Location')).toBe('/');
    });

    it('honours a custom defaultRedirect', async () => {
      const action = createThemeActionHandler({ defaultRedirect: '/home' });
      const res = await action(actionArgs(form({ theme: 'dark' })));

      expect(res.headers.get('Location')).toBe('/home');
    });

    // Each of these would send the visitor off-site if passed through verbatim.
    const openRedirectPayloads: Array<[string, string]> = [
      ['absolute https URL', 'https://evil.example.com/phish'],
      ['absolute http URL', 'http://evil.example.com/phish'],
      ['protocol-relative URL', '//evil.example.com'],
      ['backslash protocol-relative', '\\\\evil.example.com'],
      ['mixed slash/backslash', '/\\evil.example.com'],
      ['control char smuggling', '/\n/evil.example.com'],
      ['tab smuggling', '/\t/evil.example.com'],
      ['javascript scheme', 'javascript:alert(1)'],
      ['data scheme', 'data:text/html,<script>alert(1)</script>'],
      ['absolute URL with credentials', 'https://user:pass@evil.example.com'],
      ['bare host', 'evil.example.com'],
    ];

    it.each(openRedirectPayloads)('refuses to redirect off-site: %s', async (_label, payload) => {
      const action = createThemeActionHandler();
      const res = await action(actionArgs(form({ theme: 'dark', redirectTo: payload })));

      const location = res.headers.get('Location')!;
      expect(location).toBe('/');
      expect(location).not.toContain('evil.example.com');
    });

    it('still sets the cookie when an unsafe redirect is rejected', async () => {
      const action = createThemeActionHandler();
      const res = await action(
        actionArgs(form({ theme: 'dark', redirectTo: 'https://evil.example.com' }))
      );

      expect(res.headers.get('Set-Cookie')).toContain('theme=');
      expect(res.headers.get('Location')).toBe('/');
    });
  });

  describe('cookie name option', () => {
    it('writes to a custom cookie name', async () => {
      const action = createThemeActionHandler({ cookieName: 'myTheme' });
      const res = await action(actionArgs(form({ theme: 'dark' })));

      expect(res.headers.get('Set-Cookie')).toMatch(/^myTheme=/);
    });
  });
});
