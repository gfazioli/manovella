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

import { DocsFooter } from '@/components/shell/DocsFooter/DocsFooter';
import { DocsSearch } from '@/components/shell/DocsSearch/DocsSearch';
import { SiteShell } from '@/components/shell/SiteShell/SiteShell';
import config from '@/config';
import { getDocs } from '@/lib/docs/content';
import { SIDEBAR_COLLAPSED_SCRIPT } from '@/lib/docs/sidebar';
import { getTopNav } from '@/lib/docs/top-nav';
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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { tree } = await getDocs();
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
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_COLLAPSED_SCRIPT }} />
      </head>
      <body>
        <MantineProvider theme={theme} forceColorScheme="dark">
          <SiteShell tree={tree} nav={getTopNav()} docsFooter={<DocsFooter />} siteFooter={null}>
            {children}
          </SiteShell>
          <DocsSearch />
        </MantineProvider>
        {analytics && <Analytics />}
      </body>
    </html>
  );
}
