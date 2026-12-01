import { Anchor, Box, Breadcrumbs, Text } from '@mantine/core';
import { Link } from '@/components/Link/Link';
import config from '@/config';
import type { DocsPage as DocsPageData } from '@/lib/docs/types';
import { PictureViewer } from '@/components/guide/PictureViewer';
import { DocsToc } from '../DocsToc/DocsToc';
import classes from './DocsPage.module.css';

type Neighbour = Pick<DocsPageData, 'route' | 'title'> | undefined;

function PageNavigation({ previous, next }: { previous: Neighbour; next: Neighbour }) {
  if (!previous && !next) {
    return null;
  }

  // The old guide's pager: a quiet label, the page's name in the accent, an arrow to its side
  return (
    <nav className={classes.pager} aria-label="Pagination">
      {previous && (
        <Link href={previous.route} className={classes.pagerLink}>
          <small>Previous</small>
          <b>← {previous.title}</b>
        </Link>
      )}
      {next && (
        <Link href={next.route} className={classes.pagerLink} data-next>
          <small>Next</small>
          <b>{next.title} →</b>
        </Link>
      )}
    </nav>
  );
}

export interface DocsPageProps {
  page: DocsPageData;
  /** The small capitals above the title: the page's group (front matter `eyebrow`) */
  eyebrow?: string;
  previous?: Neighbour;
  next?: Neighbour;
  children: React.ReactNode;
}

/**
 * One docs page: breadcrumbs (nested pages), the article, the previous / next links, and the
 * table of contents in a sticky column on the right, as on mantine.dev. The article is what
 * Pagefind indexes (`data-pagefind-body`) and what the table of contents reads
 * (`data-docs-article`).
 */
export function DocsPage({ page, eyebrow, previous, next, children }: DocsPageProps) {
  const { theme } = page;
  const crumbs = theme.breadcrumb === false ? [] : page.parents;
  const withToc = theme.toc !== false && theme.layout !== 'full';
  const editUrl = config.docs.editUrlBase ? `${config.docs.editUrlBase}${page.file}` : undefined;

  return (
    <Box className={classes.root} data-layout={theme.layout ?? 'default'} data-toc={withToc}>
      <Box className={classes.content}>
        {crumbs.length > 0 && (
          <Breadcrumbs mb="md" separatorMargin={6} className={classes.breadcrumbs}>
            {crumbs.map((crumb, index) =>
              crumb.route ? (
                <Anchor key={index} component={Link} href={crumb.route} size="sm">
                  {crumb.title}
                </Anchor>
              ) : (
                <Text key={index} size="sm" c="dimmed">
                  {crumb.title}
                </Text>
              )
            )}
            <Text size="sm" fw={500}>
              {page.title}
            </Text>
          </Breadcrumbs>
        )}

        {eyebrow && <p className={classes.eyebrow}>{eyebrow}</p>}
        <article data-docs-article data-pagefind-body>
          {children}
        </article>

        {theme.pagination !== false && <PageNavigation previous={previous} next={next} />}
        <PictureViewer key={page.route} />
      </Box>

      {withToc && (
        <Box component="aside" className={classes.aside} visibleFrom="lg">
          <DocsToc key={page.route} editUrl={editUrl} />
        </Box>
      )}
    </Box>
  );
}
