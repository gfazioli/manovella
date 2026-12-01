import '@mantine/core/styles.css';
// !! The order of these imports is important !!
import '@mantine/spotlight/styles.css';
// Manovella's tokens and base rules
import '@/theme/global.css';

import type { Viewport } from 'next';
import localFont from 'next/font/local';
import { Analytics } from '@vercel/analytics/react';
import { ColorSchemeScript, mantineHtmlProps, MantineProvider } from '@mantine/core';
// !! End of important imports !!

import { HomeFooter } from '@/components/Home/HomeFooter';
import { DocsFooter } from '@/components/shell/DocsFooter/DocsFooter';
import { DocsSearch } from '@/components/shell/DocsSearch/DocsSearch';
import { SiteShell } from '@/components/shell/SiteShell/SiteShell';
import config from '@/config';
import { getDocs } from '@/lib/docs/content';
import { searchGroups } from '@/lib/docs/search-groups';
import { getTopNav } from '@/lib/docs/top-nav';
import { theme } from '../theme';

/*
 * The site's two faces, the kit's own variable files (copied by scripts/engine.mjs), self-hosted
 * by next/font: Geist's size-adjusted fallback keeps its swap from moving the page. Geist is
 * preloaded (the h1 is the home's LCP candidate); the mono is not.
 */
const geist = localFont({
  src: '../fonts/geist/geist-100-900-latin.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-geist',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
});

const geistMono = localFont({
  src: '../fonts/geistmono/geistmono-100-900-latin.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-geist-mono',
  preload: false,
  // No size-adjusted Arial: a proportional stand-in moved every mono label sideways at the swap.
  // A monospace one has the face's own advance, so the swap moves nothing.
  adjustFontFallback: false,
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
});

export const metadata = config.metadata;

// The page's ground, which tints a phone's browser chrome
export const viewport: Viewport = { themeColor: '#121024' };

/**
 * Vercel Web Analytics on Vercel's builds only (`VERCEL` is set there): its script is served at
 * `/_vercel/insights/script.js` there and nowhere else, so a local build stays free of a 404. It
 * sets no cookie, and writes to storage only when a page identifies a visitor, which no page does
 * (docs/privacy).
 */
const analytics = Boolean(process.env.VERCEL);

/**
 * Every page: the faces, the theme, the frame (one header for the home and the docs, the docs'
 * sidebar on docs pages), mounted once and kept while the page changes under it.
 */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { tree, pages } = await getDocs();
  const { head } = config;

  return (
    // `data-scroll-behavior`: the stylesheet makes <html> scroll smoothly (for a page's own
    // anchors); without it Next keeps that on a route change too, and a page reached from the
    // bottom of another scrolled all the way up in front of the reader.
    <html
      lang="en"
      dir="ltr"
      data-scroll-behavior="smooth"
      className={`${geist.variable} ${geistMono.variable}`}
      {...mantineHtmlProps}
    >
      <head>
        {/* Forced, not defaulted: the site is dark only. */}
        <ColorSchemeScript nonce={head.mantine.nonce} forceColorScheme="dark" />
      </head>
      <body>
        <MantineProvider theme={theme} forceColorScheme="dark">
          <SiteShell
            tree={tree}
            nav={getTopNav()}
            docsFooter={<DocsFooter />}
            siteFooter={<HomeFooter />}
          >
            {children}
          </SiteShell>
          <DocsSearch groups={searchGroups(tree, pages)} />
        </MantineProvider>
        {analytics && <Analytics />}
      </body>
    </html>
  );
}
