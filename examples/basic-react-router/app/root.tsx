import { useEffect } from 'react';
import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLoaderData } from 'react-router';
import { ThemeScript, getThemeFromCookie } from '@fetchdesigns/theme-toggle-react-router';
import Header from './components/Header';
import type { Route } from './+types/root';
import stylesHref from './app.css?url';

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: stylesHref },
  { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
];

export async function loader({ request }: Route.LoaderArgs) {
  const theme = await getThemeFromCookie(request);
  return { theme };
}

export function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

const HLJS_DARK  = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/a11y-dark.min.css';
const HLJS_LIGHT = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/a11y-light.min.css';

export default function Root() {
  const { theme } = useLoaderData<typeof loader>();

  useEffect(() => {
    document.documentElement.classList.add('js-loaded');
  }, []);

  const hljsHref = theme === 'dark' ? HLJS_DARK : HLJS_LIGHT;

  return (
    <html lang="en" data-theme={theme || undefined} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Theme Toggle | @fetchdesigns/theme-toggle-react-router</title>
        <Meta />
        <ThemeScript />
        {/* Syntax highlight CSS — server-side so it's present before JS hydrates */}
        <link rel="stylesheet" href={hljsHref} data-highlight-theme="" />
        <Links />
      </head>
      <body>
        <Header theme={theme} />
        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
