'use client';

import { useEffect } from 'react';

/**
 * Unfolds a folded release when the address names it (`#v1-26-2`): on arrival and on every
 * change of the hash, which a link in the table of contents makes.
 */
export function ReleaseOpener({ id }: { id: string }) {
  useEffect(() => {
    const open = () => {
      if (decodeURIComponent(window.location.hash.slice(1)) === id) {
        const details = document.getElementById(id);
        if (details instanceof HTMLDetailsElement && !details.open) {
          details.open = true;
          details.scrollIntoView();
        }
      }
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, [id]);
  return null;
}
