# manovella.mov — the site

A Next.js 16 app on the author's `gfazioli/next-app-mantine-docs-template` (Mantine 9, `@next/mdx`,
Pagefind, no docs framework), as the app sites (lancetta, findergit, netfox, vicenda) are. Yarn 4
and Node 24, as `.yarnrc.yml` and `.nvmrc` pin: never npm or pnpm.

| Command | What it does |
| --- | --- |
| `yarn dev` | `scripts/engine.mjs`, then the dev server at `http://localhost:3000/` |
| `yarn build` | `scripts/engine.mjs`, the static export to `out/`, its Pagefind index |
| `yarn serve` | `out/` at `http://localhost:4173/`, as Vercel serves it (`../vercel.json`) |
| `yarn test` | `scripts/engine.mjs`, typegen, oxfmt, oxlint + stylelint, tsc, Jest |

Yarn 4 runs no `pre…` script: each command names `scripts/engine.mjs` itself.

## Layout

- `app/`: the root layout (the faces, the theme, the frame), the home (`page.tsx`), every docs page
  (`docs/[[...slug]]`), the 404, the sitemap. `app/_meta.tsx` is the header's links.
- `content/`: the guide, one `.mdx` a page, served at `/docs/<file>/` (`index` at `/docs/`);
  `content/_meta.tsx` orders the sidebar and the previous / next links, in its three groups. Legal
  and Privacy are pages without a place in the sidebar.
- `components/Home/`: the home, a component a section, on the approved design (the Fable
  prototype): `Hero` with `LivePlayer` (the engine, live), `LaunchFilm`, `Showcase`
  (`showcase-films.ts`: a film is one entry there and its media in `public/media/showcase/`),
  `Features`, `Studio`, `Catalogue` (`catalogue-data.ts` reads its counts from the engine's
  `studio/schema.json` at build time), `HowItIsMade`, `Install`, `Faq` (`faq-items.ts`: the
  questions, and the FAQPage data made from them), `ClosingCall`, `HomeFooter` (the site footer,
  the sponsor wall);
  `HomeEffects` (reveals, the tiles' light, the figures, zoom). Drawn by `home.css` and
  `footer.css` under `.home`.
- `components/shell/`, `components/docs/`, `lib/`: the template's docs engine (`SiteShell`,
  `SidebarTree`, `DocsPage`, `DocsToc`, `DocsSearch`, the MDX elements, the content loader), on
  the design. `components/MantineNavBar` is the header of every page, Manovella's.
- `components/guide/`: the guide's own pieces, used in MDX without an import (`mdx-components.tsx`).
- `theme.ts` (Mantine) and `theme/global.css` (the `--mv-*` tokens, the springs): one palette.
- `demo/`: the site's own demo films (the 3D one); `public/`: the site's files (posters, `media/`,
  `shots/`, icons, `og.png`, `robots.txt`).

## Writing a guide page

- Front matter: `title`, `description` (at most 160 characters), `eyebrow` (the group). The
  `<title>` becomes `<title> · Manovella docs`.
- A heading keeps a fixed anchor with `## What it is \{#what\}` (the braces escaped, or MDX reads
  an expression): links from outside the site use every anchor the hand-written guide had, so
  never change one. Any other element takes `<span id="…" />` at its start. Two headings with one
  id fail the build.
- `<Lead>` is the paragraph under the title; `<Shot src="/img/looks.jpg" width height alt>caption
  </Shot>` a still in a frame, opened full size by a click (`PictureViewer`), `priority` on a page's
  first; `<FilmLoop>` a rendered loop; `<Callout type="info">` a note; `<Release version name date>`
  one release of `releases.mdx` (`latest` on the newest), each an entry of the table of contents.
- A table's first column is a key, on one line, at most 48 characters (the build fails over it);
  `<AsksTable>` around a table whose first column is a sentence, `<PlainTable>` around one with no
  key column, `<CompareTable>` around a comparison (Manovella's column, the second, stands out; its
  verdicts are `<Yes />`, `<Part />`, `<No />`, coloured).
- `<Picks>` around `<Pick name want leads own />`: which to pick on a comparison, a card a tool
  (`own` on Manovella's, tinted as its column); `want` and `leads` are phrases, no full stop.
- `/img/<file>` is a still of the engine, copied from the kit's `docs/`: never add one here.

## What the build does (`scripts/engine.mjs`, `next.config.mjs`)

- Copies (git-ignored): Geist and Geist Mono into `fonts/` for `next/font` (licences into
  `public/fonts/`), the home's live demos into `public/demo/` (the kit's `promo.html`, the films in
  `demo/`, the scripts, model and faces each names, licences beside them), every `/img/…` a page or
  the home names into `public/img/`.
- Fails when a guide table's key cell is over 48 characters. The catalogue's counts cannot
  disagree with the engine: they are read from it.
- The version (the hero's pill, the sidebar's foot) is `plugin.json`'s, read by
  `next.config.mjs` at build time.
- Code is highlighted at build time by Shiki, in the site's one theme (`lib/mdx/highlight.ts`).
- Vercel Web Analytics only on Vercel's builds (`VERCEL` set), never `identify`.
- The FAQPage structured data from `faq-items.ts`; the sitemap from the pages (`app/sitemap.ts`).

## Rules and traps

- **Dark only**, as the site always was: forced on `MantineProvider` and `ColorSchemeScript`.
- **Nothing in the browser's storage, no cookie** (`content/privacy.mdx`): the template keeps the
  docs sidebar's collapsed state in `localStorage`, here it lives in memory. A new component that
  stores anything changes the privacy page too, or does not ship.
- **One frame for every page**: `SiteShell` (Mantine's `AppShell`, the header) is mounted in the
  root layout and kept while the page changes, between docs pages and between the home and the
  docs: what ended the guide's flicker. The docs sidebar shows on docs pages. `home.css` and
  `footer.css` are scoped under `.home`: nothing in them may reach the docs. The home's scripts run
  in effects and undo themselves on the way out: the page is reached by client-side navigation too.
- **The GitHub stars** (the header, the hero's Star): the count at build time is in the served HTML
  (`next.config.mjs`, the static export only), then GitHub's public API in the browser, once a page
  load (`lib/stars.ts`); without either answer the count is left out, never a zero.
- **Scroll reveals** (`data-reveal`: `rise` text, `morph` cards, `lift` big blocks; `data-scope`,
  `data-stagger`): the served page is at rest, a scope is armed only when measured entirely off
  screen after the first paint, every hiding rule requires `data-armed`. Poses use
  `translate`/`scale`, never `transform`. The springs in `theme/global.css` are the author's other
  sites' generated block, copied: never edit them by hand. Measure a scroll, not only the load.
- **The publisher's links**: a new sponsor goes on the wall in `HomeFooter.tsx`; the Product Hunt
  badge shows once its post id is in `ProductHunt.tsx`.
- **Old addresses**: `/guide/<page>.html` and `/guide/` answer a 301 to `/docs/<page>/` from
  `../vercel.json`, and Discord, Product Hunt, Substack, the README and the releases link them:
  never remove one. A page renamed here gets its own redirect.
- From the template: `@next/mdx` takes remark and rehype plugins by name or absolute path (Turbopack);
  a server component passing `component={Link}` uses `@/components/Link/Link`; never put a brace in
  a CSS comment.
