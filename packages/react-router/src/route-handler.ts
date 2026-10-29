import { redirect, type ActionFunctionArgs } from 'react-router';
import { createThemeCookie } from './server.js';
import type { Theme } from '@fetchdesigns/theme-toggle-core';

/**
 * Options for the theme action handler
 */
export interface ThemeActionOptions {
  /**
   * Cookie name to use for storing theme preference
   * @default 'theme'
   */
  cookieName?: string;

  /**
   * Default redirect path when redirectTo is not provided
   * @default '/'
   */
  defaultRedirect?: string;
}

/**
 * Resolve the submitted `redirectTo` to a safe, same-origin path.
 *
 * `redirectTo` arrives from form data, so it is attacker-controlled: without
 * this check the theme route is an open redirect that any site can aim at its
 * own domain. Only a single-slash absolute path is accepted; anything else
 * falls back to the configured default.
 *
 * @param value - Raw `redirectTo` value from the submitted form
 * @param fallback - Path to use when the value is missing or unsafe
 * @returns A same-origin path safe to pass to `redirect()`
 */
function resolveRedirect(value: FormDataEntryValue | null, fallback: string): string {
  if (typeof value !== 'string' || value === '') return fallback;

  // Strip control characters before validating: browsers drop them from URLs,
  // so "/\n/evil.com" would otherwise pass the check below and then resolve to
  // the protocol-relative "//evil.com". Backslashes normalise to slashes for
  // the same reason.
  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\\/g, '/');

  // Must be an absolute path ("/dashboard"), never an absolute URL
  // ("https://evil.com") or a protocol-relative URL ("//evil.com").
  if (!cleaned.startsWith('/') || cleaned.startsWith('//')) return fallback;

  return cleaned;
}

/**
 * Creates an action handler for the theme route
 *
 * @example
 * ```typescript
 * // app/routes/theme.tsx
 * import { createThemeActionHandler } from '@fetchdesigns/theme-toggle-react-router';
 * 
 * export const action = createThemeActionHandler();
 * ```
 * 
 * @example With options
 * ```typescript
 * export const action = createThemeActionHandler({
 *   cookieName: 'myTheme',
 *   defaultRedirect: '/home',
 * });
 * ```
 */
export function createThemeActionHandler(options?: ThemeActionOptions) {
  const cookieName = options?.cookieName ?? 'theme';
  const defaultRedirect = options?.defaultRedirect ?? '/';
  
  return async ({ request }: ActionFunctionArgs) => {
    const themeCookie = createThemeCookie(cookieName);
    const formData = await request.formData();
    const themeValue = formData.get('theme');
    const redirectTo = resolveRedirect(formData.get('redirectTo'), defaultRedirect);
    
    let theme: Theme;
    
    // Support "toggle" to enable no-JS progressive enhancement
    if (themeValue === 'toggle') {
      const currentTheme = await themeCookie.getTheme(request);
      // Toggle: null/light → dark, dark → light
      theme = currentTheme === 'dark' ? 'light' : 'dark';
    } else if (themeValue === 'light' || themeValue === 'dark') {
      theme = themeValue as Theme;
    } else {
      throw new Response('Invalid theme value', { status: 400 });
    }
    
    const cookieHeader = await themeCookie.setTheme(theme);
    
    // Redirect back to where they came from
    return redirect(redirectTo, {
      status: 303,
      headers: {
        'Set-Cookie': cookieHeader,
      },
    });
  };
}

