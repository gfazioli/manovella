'use client';

import { createTheme, rem, type MantineColorsTuple } from '@mantine/core';

/**
 * Manovella's look for every Mantine component of the site, and its one palette:
 * `theme/global.css` names these colours (`--mv-*`) for the site's own CSS. The site is dark only.
 */

/** The accent #8934FA at 6, the lilac #C9A6FF at 3, the deep violet #37027E at 9. */
const manovella: MantineColorsTuple = [
  '#F6EFFF',
  '#E9DAFF',
  '#D9C0FF',
  '#C9A6FF',
  '#B587FF',
  '#9F5FFC',
  '#8934FA',
  '#7624E6',
  '#5B14B9',
  '#37027E',
];

/**
 * Mantine's dark scheme is built on this scale: text 0, dimmed 2, borders 4, default surfaces 6,
 * the body 7. 0 is the brand ink, 2 the brand muted, 3 the brand grey, 6 the brand navy, now the
 * cards' surface on a darker ground.
 */
const dark: MantineColorsTuple = [
  '#F3F0F5',
  '#D8CFE6',
  '#B5A9C8',
  '#7B6D91',
  '#3A3558',
  '#2A2750',
  '#1F1D39',
  '#121024',
  '#0C0A1C',
  '#07060F',
];

export const theme = createTheme({
  primaryColor: 'manovella',
  primaryShade: { light: 6, dark: 6 },
  colors: { manovella, dark },
  white: '#FFFFFF',
  black: '#07060F',
  // white on violet 6 (5.3:1), dark ink on the coffee yellow
  autoContrast: true,
  luminanceThreshold: 0.3,
  respectReducedMotion: true,
  // Mantine gives its interactive components the arrow cursor, links rendered by them included
  cursorType: 'pointer',
  focusRing: 'auto',

  fontFamily: 'var(--font-geist), system-ui, -apple-system, "Segoe UI", sans-serif',
  fontFamilyMonospace: 'var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSmoothing: true,
  fontSizes: { xs: rem(12), sm: rem(14), md: rem(16), lg: rem(18), xl: rem(20) },
  lineHeights: { xs: '1.4', sm: '1.5', md: '1.6', lg: '1.6', xl: '1.55' },
  headings: {
    fontFamily: 'var(--font-geist), system-ui, sans-serif',
    fontWeight: '700',
    textWrap: 'balance',
    // the docs' headings; the home sets its own display sizes
    sizes: {
      h1: { fontSize: rem(44), lineHeight: '1.08' },
      h2: { fontSize: rem(26), lineHeight: '1.2', fontWeight: '650' },
      h3: { fontSize: rem(19), lineHeight: '1.3', fontWeight: '600' },
      h4: { fontSize: rem(17), lineHeight: '1.4', fontWeight: '600' },
    },
  },

  defaultRadius: 'md',
  radius: { xs: rem(6), sm: rem(8), md: rem(12), lg: rem(16), xl: rem(22) },
  spacing: { xs: rem(8), sm: rem(12), md: rem(16), lg: rem(24), xl: rem(32) },
  shadows: {
    xs: 'inset 0 1px 0 rgb(255 255 255 / 4%)',
    sm: 'inset 0 1px 0 rgb(255 255 255 / 4%), 0 8px 20px -12px rgb(4 3 14 / 70%)',
    md: 'inset 0 1px 0 rgb(255 255 255 / 4%), 0 18px 44px -18px rgb(4 3 14 / 70%)',
    lg: '0 40px 100px -20px #000, 0 0 0 1px rgb(137 52 250 / 25%)',
    xl: 'inset 0 1px 0 rgb(255 255 255 / 6%), 0 50px 120px -40px rgb(137 52 250 / 55%), 0 30px 60px -30px rgb(4 3 14 / 90%)',
  },

  components: {
    Button: { defaultProps: { radius: 'md' } },
    Paper: { defaultProps: { radius: 'lg' } },
    Tooltip: { defaultProps: { radius: 'sm', color: 'dark.5' } },
    Kbd: { defaultProps: { size: 'xs' } },
  },

  other: {
    lilac: '#C9A6FF',
    violetDeep: '#37027E',
    pink: '#FF6FB5',
    coffee: '#FFDD00',
    ok: '#5BE0A8',
    warn: '#FFC069',
    danger: '#FF7A85',
  },
});
