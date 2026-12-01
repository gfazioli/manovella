'use client';

import { spotlight } from '@mantine/spotlight';
import { IconSearch } from '../../Icons/Icons';
import classes from './SearchTrigger.module.css';

/** The header's search box, which opens the docs search (Spotlight); an icon on a narrow screen. */
export function SearchTrigger() {
  return (
    <button
      type="button"
      className={classes.trigger}
      onClick={spotlight.open}
      aria-label="Search the docs"
    >
      <IconSearch width={16} height={16} />
      <span>Search docs</span>
      <kbd>⌘K</kbd>
    </button>
  );
}
