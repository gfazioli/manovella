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
          <small>← Previous</small>
          <b>{previous.title}</b>
        </Link>
      )}
      {next && (
        <Link href={next.route} className={classes.pagerLink} data-next>
          <small>Next →</small>
          <b>{next.title}</b>
        </Link>
      )}
    </nav>
  );
}

export interface DocsPageProps {
  page: DocsPageData;
  /** The page's group, as the sidebar labels it (front matter `eyebrow`): the crumbs' middle */
  group?: string;
  previous?: Neighbour;
  next?: Neighbour;
  children: React.ReactNode;
}

/**
 * One docs page: the crumbs (Docs / its group / the page), the article, the previous / next links,
 * and the table of contents in a sticky column on the right (under 1100 px, a folded list under
 * the lead, `MobileToc`). The article is what Pagefind indexes (`data-pagefind-body`) and what the
 * table of contents reads (`data-docs-article`).
 */
export function DocsPage({ page, group, previous, next, children }: DocsPageProps) {
  const { theme } = page;
  const withToc = theme.toc !== false && theme.layout !== 'full';
  const editUrl = config.docs.editUrlBase ? `${config.docs.editUrlBase}${page.file}` : undefined;

  return (
    <div className={classes.root} data-layout={theme.layout ?? 'default'} data-toc={withToc}>
      <div className={classes.content}>
        <nav className={classes.crumbs} aria-label="Breadcrumb">
          <Link href="/docs">Docs</Link>
          <span aria-hidden="true">/</span>
          {group && (
            <>
              <span>{group}</span>
              <span aria-hidden="true">/</span>
            </>
          )}
          <b aria-current="page">{page.title}</b>
        </nav>
        <article data-docs-article data-pagefind-body>
          {children}
        </article>

        {theme.pagination !== false && <PageNavigation previous={previous} next={next} />}
        <PictureViewer key={page.route} />
      </div>

      {withToc && (
        <aside className={classes.aside}>
          <DocsToc key={page.route} editUrl={editUrl} />
        </aside>
      )}
    </div>
  );
}
