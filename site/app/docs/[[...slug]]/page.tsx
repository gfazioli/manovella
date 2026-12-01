import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OG_IMAGE } from '@/config';
import { DocsPage } from '@/components/shell/DocsPage/DocsPage';
import { getDocs, getNeighbours, getPage, loadPageModule } from '@/lib/docs/content';

type Props = {
  params: Promise<{ slug?: string[] }>;
};

// Every page under content/ is prerendered; any other /docs path is a 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  const { pages } = await getDocs();
  return pages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).slug ?? []);
  if (!page) {
    notFound();
  }
  const { frontmatter = {}, metadata = {} } = await loadPageModule(page);
  const description =
    (metadata.description as string | undefined) ?? (frontmatter.description as string | undefined);

  // `description` only when the page has one: Next.js turns an explicit `undefined` into `null`,
  // which replaced the site's description (config.metadata) instead of inheriting it, so a page
  // without front matter shipped none at all.
  // Each page names its own canonical and og:url, with the trailing slash the export serves it
  // under, and its own Open Graph and X card: a page's `openGraph` replaces the layout's whole.
  const url = `${page.route}/`;
  const title = (metadata.title as string | undefined) ?? page.title;
  const shared = { title: `${title} · Manovella docs`, ...(description ? { description } : {}) };
  return {
    ...metadata,
    title,
    ...(description ? { description } : {}),
    alternates: { canonical: url },
    openGraph: { ...shared, type: 'article', siteName: 'Manovella', url, images: [OG_IMAGE] },
    twitter: { ...shared, card: 'summary_large_image', images: [OG_IMAGE.url] },
  };
}

export default async function Page({ params }: Props) {
  const page = await getPage((await params).slug ?? []);
  if (!page) {
    notFound();
  }
  const { default: Content, frontmatter = {} } = await loadPageModule(page);
  const { previous, next } = await getNeighbours(page);

  return (
    <DocsPage
      page={page}
      eyebrow={frontmatter.eyebrow as string | undefined}
      previous={previous}
      next={next}
    >
      <Content />
    </DocsPage>
  );
}
