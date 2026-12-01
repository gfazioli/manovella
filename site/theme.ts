'use client';

import { createTheme, type MantineColorsTuple } from '@mantine/core';

/**
 * Manovella's look, for every Mantine component of the site: the docs chrome (header, sidebar,
 * table of contents, search, code, callouts, tables) takes its colours, faces and radii from here
 * and from the tokens in `theme/global.css`, never from a component of its own.
 *
 * The site is dark only, and this is its one palette: `theme/global.css` names these colours
 * (`--navy`, `--accent`, …) for the site's own CSS. Mantine's dark palette is the guide's navy:
 * `dark[7]` is the page (`--navy`), `dark[8]` the sidebar's surface, `dark[6]` a raised surface,
 * `dark[5]` and `dark[4]` the borders, `dark[3]` faint text, `dark[2]` dimmed text (`--muted`),
 * `dark[0]` the text (`--ink`).
 */
const navy: MantineColorsTuple = [
  '#F3F0F5', // --ink: text
  '#D9D1E4',
  '#B5A9C8', // --muted: dimmed text
  '#9A8EB3', // --faint
  '#554D75', // --border-strong
  '#3A3558', // --border
  '#2A2750', // --surface-2
  '#1F1D39', // --navy: the page
  '#1A1832', // --surface: the sidebar
  '#141229',
];

/** The accent, `--accent` #8934FA at 6; 2 is the lilac a focus ring and a landing card catch. */
const violet: MantineColorsTuple = [
  '#F4ECFF',
  '#E4D4FF',
  '#C9A6FF', // --lilac
  '#AD78FD',
  '#9A55FB',
  '#8F42FA',
  '#8934FA', // --accent
  '#7626E0',
  '#681FC8',
  '#37027E', // --violet-deep
];

export const theme = createTheme({
  // Mantine gives its interactive components the default arrow cursor, links rendered by them
  // included (NavLink, Anchor, the table of contents): a docs site wants the hand on every link.
  cursorType: 'pointer',
  colors: { dark: navy, manovella: violet },
  primaryColor: 'manovella',
  primaryShade: { light: 6, dark: 6 },
  white: '#FFFFFF',
  black: '#141229',
  fontFamily: 'var(--sans)',
  fontFamilyMonospace: 'var(--mono)',
  defaultRadius: 'md',
  headings: {
    fontFamily: 'var(--sans)',
    fontWeight: '700',
    sizes: {
      h1: { fontSize: 'clamp(30px, 4.4vw, 42px)', lineHeight: '1.1' },
      h2: { fontSize: '22px', lineHeight: '1.3' },
      h3: { fontSize: '17px', lineHeight: '1.4', fontWeight: '600' },
    },
  },
});
