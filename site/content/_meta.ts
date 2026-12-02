/**
 * The guide's sidebar, in its three groups, and the order of its previous / next links. A new page
 * goes here (an entry missing from this list would follow the listed ones, alphabetically).
 * Legal and Privacy are pages without a place in the sidebar: the footers link them.
 */
export default {
  '-- guide': { type: 'separator', title: 'Guide' },
  index: 'Getting started',
  compare: 'How it compares',
  studio: 'The Studio',
  films: 'Making a film',
  'release-films': 'Release films',
  sound: 'Sound',
  '3d': '3D',
  settings: 'Settings',
  '-- catalogue': { type: 'separator', title: 'Catalogue' },
  looks: 'Looks',
  formats: 'Formats',
  type: 'Type',
  motion: 'Motion',
  parts: 'Parts and tutorials',
  '-- reference': { type: 'separator', title: 'Reference' },
  rendering: 'Rendering',
  'by-hand': 'By hand',
  releases: 'Release notes',
  legal: { display: 'hidden' },
  privacy: { display: 'hidden' },
};
