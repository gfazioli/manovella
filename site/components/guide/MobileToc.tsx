'use client';

import { useEffect, useState } from 'react';
import { depthOf, SELECTOR, valueOf } from '@/components/shell/DocsToc/DocsToc';
import classes from './guide.module.css';

interface Entry {
  id: string;
  value: string;
  depth: number;
}

/**
 * Under 1100 px the contents column goes, and the page's headings are a folded "On this page"
 * under the lead. The headings the column lists (`DocsToc`), read from the rendered page; kept out of the search
 * index.
 *
 * The fold is in the served HTML, closed, so hydration only fills its list and moves nothing.
 * On a page with no headings CSS hides it (guide.module.css), on the same rule as `SELECTOR`.
 */
export function MobileToc() {
  const [entries, setEntries] = useState<Entry[]>([]);
  useEffect(() => {
    setEntries(
      [...document.querySelectorAll<HTMLElement>(SELECTOR)].map((el) => ({
        id: el.id,
        value: valueOf(el),
        depth: depthOf(el),
      }))
    );
  }, []);
  return (
    <details className={classes.mobileToc} data-pagefind-ignore>
      <summary>On this page</summary>
      <ul>
        {entries.map((entry) => (
          <li key={entry.id} data-depth={entry.depth}>
            <a href={`#${entry.id}`}>{entry.value}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}
