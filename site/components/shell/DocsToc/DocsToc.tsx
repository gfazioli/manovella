'use client';

import { useEffect, useRef, useState } from 'react';
import { TableOfContents } from '@mantine/core';
import { IconEdit, IconSearch, IconUp } from '@/components/Icons/Icons';
import { TOC_REFRESH_EVENT } from '@/lib/docs/routes';
import classes from './DocsToc.module.css';

/**
 * The headings the table of contents lists: `h2`–`h4` of the article, plus any element marked
 * `data-toc-entry` (with `data-toc-depth` and `data-toc-value`), which is how the release notes
 * add one entry per release. guide.module.css repeats it, to hide the folded contents of a page
 * that has none: change both together.
 */
export const SELECTOR =
  '[data-docs-article] :is(h2, h3, h4)[id], [data-docs-article] [data-toc-entry][id]';

export function depthOf(element: HTMLElement) {
  return Number(element.dataset.tocDepth ?? element.tagName.slice(1));
}

export function valueOf(element: HTMLElement) {
  return element.dataset.tocValue ?? element.textContent ?? '';
}

export interface DocsTocProps {
  /** "Edit this page" link, when the site sets `docs.editUrlBase` */
  editUrl?: string;
}

/**
 * Mantine's `TableOfContents`, reading the headings straight from the rendered page with
 * `use-scroll-spy`: no table of contents is computed at build time, and the active entry follows
 * the scroll. Remounted on every route (the shell keys it by pathname).
 */
export function DocsToc({ editUrl }: DocsTocProps) {
  const reinitializeRef = useRef<() => void>(() => {});
  const [hasHeadings, setHasHeadings] = useState(false);

  useEffect(() => {
    const refresh = () => {
      reinitializeRef.current();
      setHasHeadings(document.querySelector(SELECTOR) !== null);
    };
    refresh();
    window.addEventListener(TOC_REFRESH_EVENT, refresh);
    return () => window.removeEventListener(TOC_REFRESH_EVENT, refresh);
  }, []);

  return (
    <div className={classes.root}>
      {hasHeadings && (
        <nav aria-label="Table of contents">
          <div className={classes.label}>
            <IconSearch width={14} height={14} />
            On this page
          </div>
          <TableOfContents
            variant="none"
            minDepthToOffset={2}
            depthOffset={14}
            scrollSpyOptions={{
              selector: SELECTOR,
              getDepth: depthOf,
              getValue: valueOf,
              offset: 90,
            }}
            getControlProps={({ data }) => ({
              component: 'a',
              href: `#${data.id}`,
              children: data.value,
            })}
            reinitializeRef={reinitializeRef}
            classNames={{ root: classes.list, control: classes.control }}
          />
        </nav>
      )}

      <div className={classes.extra}>
        {editUrl && (
          <a href={editUrl} target="_blank" rel="noopener noreferrer">
            <IconEdit width={14} height={14} />
            Edit this page on GitHub
          </a>
        )}
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <IconUp width={14} height={14} />
          Scroll to top
        </button>
      </div>
    </div>
  );
}
