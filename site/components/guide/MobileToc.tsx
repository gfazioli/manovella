'use client';

import { useEffect, useState } from 'react';
import classes from './guide.module.css';

/** The same headings the contents column lists (`DocsToc`) */
const SELECTOR = '[data-docs-article] :is(h2, h3)[id], [data-docs-article] [data-toc-entry][id]';

interface Entry {
  id: string;
  value: string;
  depth: number;
}

/**
 * Under 1100 px the contents column goes, and the page's headings are a folded "On this page"
 * under the lead. Read from the rendered page, as the column reads them; kept out of the search
 * index.
 */
export function MobileToc() {
  const [entries, setEntries] = useState<Entry[]>([]);
  useEffect(() => {
    setEntries(
      [...document.querySelectorAll<HTMLElement>(SELECTOR)].map((el) => ({
        id: el.id,
        value: el.dataset.tocValue ?? el.textContent ?? '',
        depth: Number(el.dataset.tocDepth ?? el.tagName.slice(1)),
      }))
    );
  }, []);
  if (entries.length === 0) {
    return null;
  }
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
