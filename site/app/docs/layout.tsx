import { DocsFooter } from '@/components/shell/DocsFooter/DocsFooter';
import { SiteShell } from '@/components/shell/SiteShell/SiteShell';
import { getDocs } from '@/lib/docs/content';
import { getTopNav } from '@/lib/docs/top-nav';

/**
 * The docs frame (header, sidebar, the publisher's line), mounted once for every docs page: a
 * move from one page to another changes the page alone. A missing `/docs/…` address is the
 * root's 404, outside it.
 */
export default async function DocsLayout({ children }: { children: React.ReactNode }) {
  const { tree } = await getDocs();
  return (
    <SiteShell tree={tree} nav={getTopNav()} docsFooter={<DocsFooter />}>
      {children}
    </SiteShell>
  );
}
