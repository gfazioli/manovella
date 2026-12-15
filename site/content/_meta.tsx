/**
 * The guide's sidebar, in its three groups, and the order of its previous / next links. A new page
 * goes here (an entry missing from this list would follow the listed ones, alphabetically).
 * Legal and Privacy are pages without a place in the sidebar: the footers link them. A group's icon
 * is named bare: the sidebar sets its size, line and colour.
 */
import { IconBook, IconLayoutGrid, IconTerminal2 } from '@tabler/icons-react';

export default {
  '-- guide': { type: 'separator', title: 'Guide', icon: <IconBook /> },
  index: 'Getting started',
  compare: 'How it compares',
  studio: 'The Studio',
  films: 'Making a film',
  'release-films': 'Release films',
  'year-reel': 'Year reel',
  sound: 'Sound',
  '3d': '3D',
  settings: 'Settings',
  '-- catalogue': { type: 'separator', title: 'Catalogue', icon: <IconLayoutGrid /> },
  looks: 'Looks',
  formats: 'Formats',
  type: 'Type',
  motion: 'Motion',
  parts: 'Parts and tutorials',
  '-- reference': { type: 'separator', title: 'Reference', icon: <IconTerminal2 /> },
  rendering: 'Rendering',
  'by-hand': 'By hand',
  releases: 'Release notes',
  legal: { display: 'hidden' },
  privacy: { display: 'hidden' },
};
