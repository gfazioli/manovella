/** The site's address: canonical URLs, og:url and the sitemap are resolved against it. */
const SITE_URL = 'https://manovella.mov/';

/** The picture a shared link of any page shows */
export const OG_IMAGE = {
  url: '/og.png',
  width: 1200,
  height: 630,
  alt: 'Manovella: product films, written as code',
};

const DESCRIPTION =
  'Manovella makes product films as code in Claude Code and other coding agents: every frame a pure function of time, real motion blur, loops exact to the pixel.';

export default {
  /**
   * Merged into every page's own metadata. A docs page names its own title, description and
   * canonical (`app/docs/[[...slug]]/page.tsx`); the home page names `/`.
   * @see https://nextjs.org/docs/app/api-reference/functions/generate-metadata
   */
  metadata: {
    title: {
      default: 'Manovella: product films, written as code',
      template: '%s · Manovella docs',
    },
    description: DESCRIPTION,
    metadataBase: new URL(SITE_URL),
    applicationName: 'Manovella',
    openGraph: {
      // https://github.com/vercel/next.js/discussions/50189#discussioncomment-10826632
      url: './',
      siteName: 'Manovella',
      type: 'website',
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      images: ['/og.png'],
    },
    alternates: {
      canonical: './',
    },
    icons: {
      icon: [{ url: '/favicon-32.png', sizes: '32x32', type: 'image/png' }],
      apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
    },
  },
  /**
   * Docs layout
   */
  docs: {
    /** No "Edit this page" link: the guide is edited in the repository, with the plugin. */
    editUrlBase: '',
    sidebar: {
      /** Folders deeper than this open only when they hold the current page */
      defaultMenuCollapseLevel: 1,
      /** At the foot of the sidebar; a collapsed sidebar comes back from the header (⌘B) */
      toggle: 'sidebar' as 'header' | 'sidebar',
    },
    /** The site is dark only, as it always was: no scheme switch to offer. */
    colorSchemeControl: false as boolean,
  },
  head: {
    mantine: {
      // DARK ONLY: forced on `MantineProvider` and `ColorSchemeScript` (app/layout.tsx).
      defaultColorScheme: 'dark',
      nonce: '8IBTHwOdqNKAWeKl7plt8g==',
    },
  },
  /**
   * The publisher's links, shared by the header, the sidebar and the footers
   */
  links: {
    github: 'https://github.com/gfazioli/manovella',
    discord: 'https://discord.gg/rdWu5yFCR6',
    discordLabel: 'Join us on Discord',
    sponsor: 'https://github.com/sponsors/gfazioli',
    coffee: 'https://donate.stripe.com/fZu4gy4Tn3b1dgudGx0co00',
    author: 'https://gfazioli.github.io/',
  },
  /**
   * Who publishes the site, as Italian law asks a VAT-registered owner to say on every page: the
   * docs footer and the home's legal line read these.
   */
  legal: {
    brand: 'Undolog',
    owner: 'Giovambattista Fazioli',
    vatNumber: '12343751009',
  },
  /**
   * Search configuration (Pagefind, in the browser)
   */
  search: {
    queryKeyword: 'q',
    minQueryLength: 3,
    limitKeyword: 'limit',
    defaultMaxResults: 5,
    excerptLengthKeyword: 'excerptLength',
    defaultExcerptLength: 30,
    defaultLanguage: 'en',
  },
} as const;

/** The plugin's version (`plugins/manovella/.claude-plugin/plugin.json`), set at build time. */
export const VERSION = process.env.NEXT_PUBLIC_MANOVELLA_VERSION ?? '';
