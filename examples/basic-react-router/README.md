# Basic React Router Example

A minimal example demonstrating how to use `@fetchdesigns/theme-toggle-react-router` in a React Router application.

## Example Tech Stack

This example uses:

- **[React Router v7](https://reactrouter.com/)** - Full-stack React framework with SSR
- **[React 19](https://react.dev/)** - UI library
- **[Tailwind CSS v4](https://tailwindcss.com/)** - Utility-first CSS framework
- **[Vite](https://vite.dev/)** - Build tool and dev server
- **[TypeScript](https://www.typescriptlang.org/)** - Type safety
- **[@fetchdesigns/theme-toggle-react-router](https://www.npmjs.com/package/@fetchdesigns/theme-toggle-react-router)** - Theme toggle with SSR support

## Getting Started

### Install Dependencies

```bash
cd examples/basic-react-router
pnpm install
```

### Run the Example

```bash
pnpm dev
```

Open the provided URL in your browser.

### Build for Production

```bash
pnpm build
pnpm preview
```

## Key Files for Theme Toggle

```
app/
├── root.tsx       # Add loader and <ThemeScript />
├── routes/
│   └── theme.tsx  # Create action handler
├── components/
│   └── Header.tsx # Add <ThemeToggle /> component
└── app.css        # Define theme CSS variables
```

Look at these files directly for a working reference implementation.

## Documentation

For step-by-step setup, the full API, and styling options, see the [`@fetchdesigns/theme-toggle-react-router` package docs](../../packages/react-router/README.md), or read them rendered in-page on the [live demo](https://fetchdesigns-theme-toggle.vercel.app/), which pulls directly from that same README.

## License

MIT © Fetch Designs

