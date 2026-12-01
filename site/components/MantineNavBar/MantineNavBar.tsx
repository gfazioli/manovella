'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import config from '@/config';
import { normalizeRoute } from '@/lib/docs/routes';
import { isMenu, type TopNavEntry } from '@/lib/docs/types';
import { useStars } from '@/lib/stars';
import { IconCoffee, IconDiscord, IconGithub, IconHeart, IconMenu } from '../Icons/Icons';
import { SearchTrigger } from '../shell/SearchTrigger/SearchTrigger';
import { SidebarToggle, type SidebarToggleProps } from '../shell/SidebarToggle/SidebarToggle';
import classes from './MantineNavBar.module.css';

export interface MantineNavBarProps {
  /** The header links, from `app/_meta.tsx` */
  nav: TopNavEntry[];
  /** On a docs page: the Docs link is the current one, and the sidebar has a toggle */
  isDocs: boolean;
  /** The menu button below the shell's breakpoint, which opens the navbar */
  burgerOpened: boolean;
  onBurgerClick: (event?: React.MouseEvent<HTMLButtonElement>) => void;
  /** The desktop sidebar toggle, on docs routes, shown while the sidebar is collapsed */
  sidebar?: SidebarToggleProps;
}

/** The docs navbar's id, which the menu button controls (SiteShell) */
export const NAVBAR_ID = 'docs-navbar';

/** The links a narrow desktop drops first */
const OPTIONAL = new Set(['catalogue', 'releases']);

/** Discord, Sponsor and Buy me a coffee: in the bar on a desktop, in the burger's sheet on a phone */
export function HeaderIcons({ className }: { className?: string }) {
  return (
    <div className={className}>
      <a
        className={`${classes.ic} ${classes.discord}`}
        href={config.links.discord}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={config.links.discordLabel}
      >
        <IconDiscord />
      </a>
      <Link className={`${classes.ic} ${classes.heart}`} href="/#sponsor" aria-label="Sponsor">
        <IconHeart />
      </Link>
      <a
        className={`${classes.ic} ${classes.coffee}`}
        href={config.links.coffee}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Buy me a coffee"
      >
        <IconCoffee />
      </a>
    </div>
  );
}

/** Which header link names the page: Release notes on its page, Docs on any other docs page */
function current(key: string, route: string, isDocs: boolean) {
  if (key === 'releases') {
    return route === '/docs/releases';
  }
  return key === 'docs' && isDocs && route !== '/docs/releases';
}

/**
 * The header, the same bar on every page (`AppShell.Header`, 60 px): the brand, the site's links,
 * search, GitHub with its stars, Discord, Sponsor, Buy me a coffee; below the shell's breakpoint,
 * the brand, search, GitHub and the menu button.
 */
export function MantineNavBar({
  nav,
  isDocs,
  burgerOpened,
  onBurgerClick,
  sidebar,
}: MantineNavBarProps) {
  const route = normalizeRoute(usePathname());
  const stars = useStars();

  return (
    <div className={classes.inner}>
      {sidebar && <SidebarToggle {...sidebar} />}
      <Link href="/" className={classes.brand}>
        <img src="/logo-mark.svg" width={28} height={28} alt="" />
        <span>Manovella</span>
      </Link>
      <nav className={classes.links} aria-label="Primary">
        {nav.map((entry) =>
          isMenu(entry) ? null : (
            <Link
              key={entry.key}
              href={entry.href}
              data-optional={OPTIONAL.has(entry.key) || undefined}
              aria-current={current(entry.key, route, isDocs) ? 'page' : undefined}
            >
              {entry.title}
            </Link>
          )
        )}
      </nav>
      <SearchTrigger />
      <a
        className={classes.ic}
        href={config.links.github}
        aria-label={stars ? `Manovella on GitHub, ${stars} stars` : 'Manovella on GitHub'}
      >
        <IconGithub />
        {stars && <span className={classes.n}>{stars}</span>}
      </a>
      <HeaderIcons className={classes.icons} />
      <button
        type="button"
        className={`${classes.ic} ${classes.burger}`}
        onClick={onBurgerClick}
        aria-label={burgerOpened ? 'Close navigation' : 'Open navigation'}
        aria-expanded={burgerOpened}
        aria-controls={NAVBAR_ID}
      >
        <IconMenu />
      </button>
    </div>
  );
}
