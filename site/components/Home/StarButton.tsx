'use client';

import { IconGithub } from '@/components/Icons/Icons';
import config from '@/config';
import { useStars } from '@/lib/stars';

/** "Star", the repository's count beside it once GitHub answers (none otherwise, never a zero) */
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
