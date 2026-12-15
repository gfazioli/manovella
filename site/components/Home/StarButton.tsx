'use client';

import { IconGithub } from '@/components/Icons/Icons';
import config from '@/config';
import { useStars } from '@/lib/stars';

/**
 * "Star", the repository's count beside it: the build's, in the served HTML, then the page's own
 * answer from GitHub (none when neither answered, never a zero)
 */
export function StarButton() {
  const stars = useStars();
  return (
    <a
      className="btn btn-ghost"
      href={config.links.github}
      aria-label={stars ? `Star Manovella on GitHub, ${stars} stars` : 'Star Manovella on GitHub'}
    >
      <IconGithub />
      Star
      {stars && <span className="n">{stars}</span>}
    </a>
  );
}
