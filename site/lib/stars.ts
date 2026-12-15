'use client';

import { useEffect, useState } from 'react';

const REPOSITORY = 'https://api.github.com/repos/gfazioli/manovella';

// One request a page load, shared by every place that shows the count (the header, the hero)
let request: Promise<number | undefined> | undefined;

function fetchStars() {
  request ??= fetch(REPOSITORY)
    .then((response) => (response.ok ? response.json() : undefined))
    .then((data) =>
      typeof data?.stargazers_count === 'number' ? (data.stargazers_count as number) : undefined
    )
    .catch(() => undefined);
  return request;
}

/** `1234` -> `1.2k`, `12345` -> `12k` */
export function formatStars(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}k` : String(n);
}

// The count when the static export was built (next.config.mjs), in the served HTML; '' without one
const BUILT = process.env.NEXT_PUBLIC_MANOVELLA_STARS;

/**
 * The repository's stars: the build's count from the first paint, then GitHub's public API in the
 * browser, once the page has loaded. Undefined while neither has answered (the count is left out,
 * never a zero). Nothing is kept in the browser.
 */
export function useStars(): string | undefined {
  const [stars, setStars] = useState(BUILT ? formatStars(Number(BUILT)) : undefined);
  useEffect(() => {
    let current = true;
    const load = () =>
      fetchStars().then((n) => {
        if (current && n !== undefined) {
          setStars(formatStars(n));
        }
      });
    if (document.readyState === 'complete') {
      load();
    } else {
      window.addEventListener('load', load, { once: true });
    }
    return () => {
      current = false;
      window.removeEventListener('load', load);
    };
  }, []);
  return stars;
}
