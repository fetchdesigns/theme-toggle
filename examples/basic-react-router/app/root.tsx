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

export default function Root() {
  const { theme } = useLoaderData<typeof loader>();

  useEffect(() => {
    document.documentElement.classList.add('js-loaded');
  }, []);

  return (
    <html lang="en" data-theme={theme || undefined} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <ThemeScript />
        <Links />
      </head>
      <body>
        <Header theme={theme} />
        <div className="pt-20">
          <Outlet />
        </div>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
