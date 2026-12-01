/**
 * The docs header's buttons, as the old guide's top bar had them; on a phone the burger's sheet
 * lists them too. `newWindow` as they opened before: Discord in a new tab, the others in place.
 */
export default {
  index: { display: 'hidden' },
  home: { type: 'page', title: '← Home', href: '/' },
  github: {
    type: 'page',
    title: 'GitHub ↗',
    href: 'https://github.com/gfazioli/manovella',
    newWindow: false,
  },
  discord: { type: 'page', title: 'Discord ↗', href: 'https://discord.gg/rdWu5yFCR6' },
  sponsor: {
    type: 'page',
    title: '♥ Sponsor',
    href: 'https://github.com/sponsors/gfazioli',
    newWindow: false,
  },
};
