'use client';

import { useEffect } from 'react';

/**
 * Unfolds a folded release when the address names it or a heading in it (`#v1-26-2`): on arrival
 * and on every change of the hash, which a link in the table of contents makes.
 */
export function ReleaseOpener({ id }: { id: string }) {
  useEffect(() => {
    const open = () => {
      const details = document.getElementById(id);
      const hash = decodeURIComponent(window.location.hash.slice(1));
      const target = hash && document.getElementById(hash);
      if (details instanceof HTMLDetailsElement && target && details.contains(target)) {
        if (!details.open) {
          details.open = true;
          target.scrollIntoView();
        }
      }
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, [id]);
  return null;
}
