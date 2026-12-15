import bundleAnalyzer from '@next/bundle-analyzer';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import createMDX from '@next/mdx';

/** Manovella's version, the plugin's own, read at build time: nothing to bump by hand. */
const { version } = JSON.parse(
  readFileSync(new URL('../plugins/manovella/.claude-plugin/plugin.json', import.meta.url), 'utf8')
);

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

/**
 * The docs engine: plain `@next/mdx`, the MDX loader Next.js itself maintains.
 *
 * Turbopack runs in Rust and cannot receive JavaScript functions, so every remark and rehype
 * plugin is named by a string (a package, or a path to a local module) with serializable options.
 *
 * - `remark-gfm`: tables, task lists, strikethrough, autolinks, as GitHub renders them.
 * - `remark-frontmatter` + `remark-mdx-frontmatter`: the YAML front matter of a page becomes its
 *   `frontmatter` export (`title`, `description`, …).
 * - `remark-heading-ids`: every heading's `id`, from the text as written, before smartypants
 *   changes it (`--` becomes an em dash there, and the anchor would follow).
 * - `remark-smartypants`: curly quotes, dashes and real ellipses in the text, as Nextra set them
 *   (code is left alone).
 * - `remark-static-images`: a relative image, `![](./photo.png)`, becomes an import of the file.
 * - `remark-first-image-eager`: the first picture of a page is loaded eagerly, with high priority
 *   (it is usually the page's LCP); the others stay lazy.
 * - `rehype-slug`: an `id` on every heading, for the table of contents and for deep links.
 * - `rehype-code-meta`: keeps the fence meta (`filename="…" copy {4}`) on the `<pre>`, where the
 *   code block reads it. MDX drops it otherwise. A local plugin is given by its absolute path:
 *   `@next/mdx` resolves plugin names from its own folder, where a relative path finds nothing.
 */
const withMDX = createMDX({
  extension: /\.mdx$/,
  options: {
    remarkPlugins: [
      'remark-gfm',
      fileURLToPath(new URL('./lib/mdx/remark-heading-ids.mjs', import.meta.url)),
      'remark-smartypants',
      fileURLToPath(new URL('./lib/mdx/remark-static-images.mjs', import.meta.url)),
      fileURLToPath(new URL('./lib/mdx/remark-first-image-eager.mjs', import.meta.url)),
      'remark-frontmatter',
      ['remark-mdx-frontmatter', { name: 'frontmatter' }],
    ],
    rehypePlugins: [
      'rehype-slug',
      fileURLToPath(new URL('./lib/mdx/rehype-code-meta.mjs', import.meta.url)),
    ],
  },
});

/**
 * The template's two deploy modes. manovella.mov is the static export (`yarn build` sets
 * NEXT_PUBLIC_STATIC_EXPORT=1 and Vercel serves `out/`); `next dev` runs the server mode. The site
 * has no API routes: search is Pagefind in the browser.
 */
const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === '1';
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/**
 * The repository's stars when the static export is built, so the served header already holds the
 * count at its width (the page still asks GitHub for the live one: `lib/stars.ts`). No answer (no
 * network, GitHub's rate limit) gives '', and the count waits for the page's own request. Asked
 * once a build: the build's workers load this file again, and inherit the answer.
 */
async function starsAtBuild() {
  try {
    const response = await fetch('https://api.github.com/repos/gfazioli/manovella', {
      signal: AbortSignal.timeout(5000),
    });
    const data = response.ok ? await response.json() : undefined;
    return typeof data?.stargazers_count === 'number' ? String(data.stargazers_count) : '';
  } catch {
    return '';
  }
}
if (isStaticExport) {
  process.env.MANOVELLA_STARS_AT_BUILD ??= await starsAtBuild();
}

export default withMDX(
  withBundleAnalyzer({
    ...(isStaticExport
      ? {
          output: 'export',
          basePath,
          trailingSlash: true,
          images: { unoptimized: true },
        }
      : {}),
    pageExtensions: isStaticExport ? ['tsx', 'ts'] : ['tsx', 'ts', 'server.ts'],
    reactStrictMode: false,
    env: {
      NEXT_PUBLIC_MANOVELLA_VERSION: version,
      NEXT_PUBLIC_MANOVELLA_STARS: process.env.MANOVELLA_STARS_AT_BUILD ?? '',
    },
    cleanDistDir: true,
    agentRules: false, // <-- Don't let `next dev` append its block to CLAUDE.md (since Next.js v16.3)
    experimental: {
      optimizePackageImports: ['@mantine/core', '@mantine/hooks'],
    },
    turbopack: {
      rules: {
        '*.svg': {
          loaders: ['turbopack-inline-svg-loader'],
          condition: {
            content: /^[\s\S]{0,4000}$/, // <-- Inline SVGs smaller than ~4Kb (since Next.js v16)
          },
          as: '*.js',
        },
      },
    },
  })
);
