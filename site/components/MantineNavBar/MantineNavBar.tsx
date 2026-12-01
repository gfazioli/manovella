'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Badge, Burger, Button, Group } from '@mantine/core';
import { VERSION } from '@/config';
import { normalizeRoute } from '@/lib/docs/routes';
import { isMenu, type DocsNode, type TopNavEntry } from '@/lib/docs/types';
import { SearchTrigger } from '../shell/SearchTrigger/SearchTrigger';
import { SidebarToggle, type SidebarToggleProps } from '../shell/SidebarToggle/SidebarToggle';
import classes from './MantineNavBar.module.css';

export interface MantineNavBarProps {
  /** The header links, from `app/_meta.tsx` */
  nav: TopNavEntry[];
  /** The docs tree, for the current page's name in the crumbs */
  tree: DocsNode[];
  /** The mobile menu button, which opens the sidebar */
  burgerOpened: boolean;
  onBurgerClick: () => void;
  /** The desktop sidebar toggle, on docs routes when the site keeps it in the header */
  sidebar?: SidebarToggleProps;
}

/** The docs navbar's id, which the menu button controls (SiteShell) */
export const NAVBAR_ID = 'docs-navbar';

/** The header links a phone has no room for: the burger's sheet carries them. */
const EXTRA = new Set(['discord', 'sponsor']);

function titleOf(tree: DocsNode[], route: string): React.ReactNode {
  for (const node of tree) {
    if (node.kind === 'page' && node.route === route) {
      return node.title;
    }
    if (node.kind === 'folder') {
      const found = titleOf(node.children, route);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}

/**
 * The docs header, on `AppShell.Header`: the brand with the plugin's version, the crumbs, search,
 * and the guide's buttons (Home, GitHub, Discord, Sponsor, from `app/_meta.tsx`).
 */
export function MantineNavBar({
  nav,
  tree,
  burgerOpened,
  onBurgerClick,
  sidebar,
}: MantineNavBarProps) {
  const title = titleOf(tree, normalizeRoute(usePathname()));

  return (
    <Group h={60} px="md" justify="space-between" wrap="nowrap" className={classes.inner}>
      <Group gap="sm" wrap="nowrap" miw={0}>
        <Burger
          opened={burgerOpened}
          onClick={onBurgerClick}
          hiddenFrom="md"
          size="sm"
          aria-label={burgerOpened ? 'Close navigation' : 'Open navigation'}
          aria-expanded={burgerOpened}
          aria-controls={NAVBAR_ID}
        />
        {sidebar && <SidebarToggle {...sidebar} />}
        <Link href="/" className={classes.brand} title="Back to the Manovella home page">
          <img src="/logo-mark.svg" width={28} height={28} alt="" />
          <b>Manovella</b>
          {VERSION && (
            <Badge
              variant="outline"
              color="dark.4"
              c="dimmed"
              ff="monospace"
              tt="none"
              visibleFrom="xs"
            >
              v{VERSION}
            </Badge>
          )}
        </Link>
        {title && (
          <span className={classes.crumbs}>
            Docs / <b>{title}</b>
          </span>
        )}
      </Group>

      <Group gap={8} wrap="nowrap">
        <SearchTrigger />
        {nav.map((entry) =>
          isMenu(entry) ? null : (
            <Button
              key={entry.key}
              component={Link}
              href={entry.href}
              target={entry.newWindow ? '_blank' : undefined}
              rel={entry.newWindow ? 'noopener noreferrer' : undefined}
              variant="default"
              size="xs"
              fw={400}
              visibleFrom={EXTRA.has(entry.key) ? 'sm' : undefined}
            >
              {entry.title}
            </Button>
          )
        )}
      </Group>
    </Group>
  );
}
