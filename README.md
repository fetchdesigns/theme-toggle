# Theme Toggle by Fetch Designs

A theme toggle that is both accessible and progressively enhanced to work with and without JavaScript. React Router is currently supported.

## Packages

- **[@fetchdesigns/theme-toggle-core](./packages/core)** - Framework-agnostic theme management core
- **[@fetchdesigns/theme-toggle-react-router](./packages/react-router)** - React Router integration

## Examples

See working examples in the [examples/](./examples) directory:

- **[React Router Example](./examples/basic-react-router)** - Minimal setup demonstrating core features ([Live Demo](https://fetchdesigns-theme-toggle.vercel.app/))

> 📖 **The [live demo](https://fetchdesigns-theme-toggle.vercel.app/) doubles as a docs site.** it renders the `react-router` package's docs in-page with a navigable table of contents, so it's the easiest way to browse the full API and usage guide.

## Features

- ♿ Accessible - Keyboard navigation, ARIA labels, semantic HTML
- ✨ Progressive Enhancement - Works with or without JavaScript
- 🚀 SSR-Friendly - No flash of wrong theme on page load
- 🌓 Light/Dark theme switching
- 🔄 System theme detection with fallback
- ⚡ Client-side optimistic updates
- 🎨 Customizable icons and styling
- 📦 Small bundle size
- 🧪 Fully tested

## Contributing

This is a monorepo managed with pnpm workspaces. See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup, the commit convention, git hooks, and the release/publishing workflow.

## License

MIT © Fetch Designs
