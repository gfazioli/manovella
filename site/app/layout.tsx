import '@mantine/core/styles.css';
// !! The order of these imports is important !!
import '@mantine/code-highlight/styles.css';
import '@mantine/spotlight/styles.css';
// Manovella's faces, palette and base rules
import '@/theme/global.css';

import type { Viewport } from 'next';
import { Analytics } from '@vercel/analytics/react';
import { ColorSchemeScript, mantineHtmlProps, MantineProvider } from '@mantine/core';
// !! End of important imports !!

import { DocsSearch } from '@/components/shell/DocsSearch/DocsSearch';
import config from '@/config';
import { theme } from '../theme';

export const metadata = config.metadata;

// The page's navy, which tints a phone's browser chrome
export const viewport: Viewport = { themeColor: '#1F1D39' };

/**
 * Vercel Web Analytics on Vercel's builds only (`VERCEL` is set there): its script is served at
 * `/_vercel/insights/script.js` there and nowhere else, so a local build stays free of a 404. It
 * sets no cookie, and writes to storage only when a page identifies a visitor, which no page does
 * (docs/privacy).
 */
const analytics = Boolean(process.env.VERCEL);

/** Every page: the faces, the theme, the search (⌘K); the docs frame is the docs layout's. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  const { head } = config;

  return (
    // `data-scroll-behavior`: the stylesheet makes <html> scroll smoothly (for a page's own
    // anchors); without it Next keeps that on a route change too, and a page reached from the
    // bottom of another scrolled all the way up in front of the reader.
    <html lang="en" dir="ltr" data-scroll-behavior="smooth" {...mantineHtmlProps}>
      <head>
        {/* Forced, not defaulted: the site is dark only. */}
        <ColorSchemeScript nonce={head.mantine.nonce} forceColorScheme="dark" />
        <link
          rel="preload"
          href="/fonts/geist/geist-100-900-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <MantineProvider theme={theme} forceColorScheme="dark">
          {children}
          <DocsSearch />
        </MantineProvider>
        {analytics && <Analytics />}
      </body>
    </html>
  );
}
