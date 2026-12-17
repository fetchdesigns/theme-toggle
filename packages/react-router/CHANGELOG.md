# @fetchdesigns/theme-toggle-react-router

## 1.1.1

### Patch Changes

- 248e4a7: Fix an open redirect in `createThemeActionHandler`, harden `ThemeScript`

  **Open redirect.** The `redirectTo` field arrives from form data, and its
  value was passed straight to `redirect()` without validation. Any site could
  POST to a consuming app's theme route and send the visitor to an arbitrary
  domain:

  ```
  POST /theme   theme=dark&redirectTo=https://evil.example.com
  -> 303 Location: https://evil.example.com
  ```

  `redirectTo` is now accepted only as a same-origin absolute path. Absolute
  URLs, protocol-relative URLs (`//evil.com`), backslash variants, and control
  character smuggling (`/\n/evil.com`, which browsers collapse to
  `//evil.com`) all fall back to `defaultRedirect`. The theme cookie is still
  set when a redirect is rejected, so toggling keeps working.

  **ThemeScript.** `cookieName` was interpolated raw into an inline script
  body, so a crafted name could execute arbitrary script or corrupt the
  cookie-matching regex. It is now restricted to
  `[A-Za-z0-9_-]+` and JSON-encoded when emitted; an invalid name throws with
  a clear message rather than generating a broken script.

  Also:

  - Pins the `@fetchdesigns/theme-toggle-core` dependency to `workspace:^`
    (published as `^1.0.0`) instead of `*`, which would have let npm install
    any future major of core into existing installs.
  - Both packages now ship their `LICENSE` file in the published tarball.

- Updated dependencies [248e4a7]
  - @fetchdesigns/theme-toggle-core@1.0.1

## 1.1.0

### Minor Changes

- 9de3aa0: Add onThemeChange callback prop
