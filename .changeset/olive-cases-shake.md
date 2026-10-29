---
'@fetchdesigns/theme-toggle-react-router': patch
---

Fix an open redirect in `createThemeActionHandler`

The `redirectTo` field arrives from form data, and its value was passed
straight to `redirect()` without validation. Any site could POST to a
consuming app's theme route and send the visitor to an arbitrary domain:

```
POST /theme   theme=dark&redirectTo=https://evil.example.com
-> 303 Location: https://evil.example.com
```

`redirectTo` is now accepted only as a same-origin absolute path. Absolute
URLs, protocol-relative URLs (`//evil.com`), backslash variants, and control
character smuggling (`/\n/evil.com`, which browsers collapse to
`//evil.com`) all fall back to `defaultRedirect`. The theme cookie is still
set when a redirect is rejected, so toggling keeps working.

Also pins the `@fetchdesigns/theme-toggle-core` dependency to `workspace:^`
(published as `^1.0.0`) instead of `*`, which would have let npm install any
future major of core into existing installs.
