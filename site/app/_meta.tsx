/**
 * The header's links, on every page. `optional` ones leave a narrow desktop first; under the
 * shell's breakpoint all of them move into the burger's sheet.
 */
export default {
  index: { display: 'hidden' },
  showcase: { type: 'page', title: 'Showcase', href: '/#showcase' },
  features: { type: 'page', title: 'Features', href: '/#apart' },
  studio: { type: 'page', title: 'Studio', href: '/#studio' },
  catalogue: { type: 'page', title: 'Catalogue', href: '/#catalogue' },
  docs: { type: 'page', title: 'Docs', href: '/docs' },
  releases: { type: 'page', title: 'Release notes', href: '/docs/releases' },
};
