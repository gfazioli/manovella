import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The catalogue's eight counts and their names, read from the engine's own `studio/schema.json`
 * at build time, never typed: a look, format, cut, type set, headline style, device, voice or
 * recipe added there is on the home with the next build. Server only.
 */
interface Schema {
  recipes: { id: string; label: string; about: string }[];
  formats: { id: string; label: string }[];
  looks: { id: string }[];
  typesets: { id: string; label: string }[];
  frames: { id: string; label: string }[];
  voices: { model: string }[];
  voicePresets: { id: string }[];
  motion: { text: { id: string }[]; transitions: { id: string; label: string }[] };
}

const SCHEMA = join(
  process.cwd(),
  '../plugins/manovella/skills/site-promo-film/studio/schema.json'
);

const MODELS: Record<string, string> = {
  chatterbox: 'Chatterbox',
  orpheus: 'Orpheus',
  kokoro: 'Kokoro',
  qwen3: 'Qwen3',
};

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];

/** 23 -> "twenty-three", as the site writes a count in a sentence */
export function words(n: number): string {
  if (n < 20) {
    return ONES[n];
  }
  if (n >= 60) {
    return String(n);
  }
  return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
}

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

export interface CatalogueTab {
  key: string;
  count: number;
  /** "looks", "type sets": the counter's word */
  word: string;
  text: string;
  /** A few names, then "+N" for the rest */
  tags: string[];
  link: { href: string; text: string };
  sheet?: { src: string; width: number; height: number; alt: string };
}

/** Some of the names, those that exist, then how many more there are */
function some(all: string[], picks: string[] | number): string[] {
  const shown =
    typeof picks === 'number' ? all.slice(0, picks) : picks.filter((p) => all.includes(p));
  return shown.length < all.length ? [...shown, `+${all.length - shown.length}`] : shown;
}

export function catalogue(): { tabs: CatalogueTab[]; recipes: { label: string; about: string }[] } {
  const s = JSON.parse(readFileSync(SCHEMA, 'utf8')) as Schema;
  const label = (list: { id: string; label: string }[]) => (ids: string[]) =>
    ids.map((id) => list.find((x) => x.id === id)?.label ?? id);
  const typeLabels = s.typesets.map((t) => t.label);
  const cutLabels = s.motion.transitions.map((t) => t.label.toLowerCase());
  const models = [...new Set(s.voices.map((v) => v.model))].map((m) => MODELS[m] ?? m);
  const tabs: CatalogueTab[] = [
    {
      key: 'recipes',
      count: s.recipes.length,
      word: 'recipes',
      text: 'What film: the first card of the Studio, or the first words of a request. Each one but From scratch sets the kind of film, its aspects and its files to start from, and most of them a length, a format and a pace.',
      tags: [],
      link: { href: '/docs/films', text: 'Making a film →' },
    },
    {
      key: 'formats',
      count: s.formats.length,
      word: 'formats',
      text: 'The first decision of a film.',
      tags: some(
        s.formats.map((f) => f.id),
        6
      ),
      link: { href: '/docs/formats', text: 'All the formats in the docs →' },
      sheet: { src: '/img/reel.jpg', width: 1600, height: 1000, alt: 'The reel, scene by scene' },
    },
    {
      key: 'looks',
      count: s.looks.length,
      word: 'looks',
      text: 'Backdrops, brand light, grain, glass, from flat to WebGL fields.',
      tags: some(
        s.looks.map((l) => l.id),
        ['plain', 'aura', 'meshdark', 'aurora', 'halftone', 'ember']
      ),
      link: { href: '/docs/looks', text: 'All the looks in the docs →' },
      sheet: {
        src: '/img/looks.jpg',
        width: 1600,
        height: 1000,
        alt: `The ${words(s.looks.length)} looks`,
      },
    },
    {
      key: 'type',
      count: s.typesets.length,
      word: 'type sets',
      text: 'Open-licensed, in the kit.',
      tags: some(typeLabels, label(s.typesets)(['geist', 'inter', 'fraunces', 'bodoni', 'syne'])),
      link: { href: '/docs/type', text: 'Type in the docs →' },
      sheet: {
        src: '/img/type.jpg',
        width: 1600,
        height: 1000,
        alt: `The ${words(s.typesets.length)} type sets`,
      },
    },
    {
      key: 'text',
      count: s.motion.text.length,
      word: 'headline styles',
      text: 'How a claim arrives, with a mark on one word.',
      tags: [],
      link: { href: '/docs/motion', text: 'Motion in the docs →' },
      sheet: {
        src: '/img/text.jpg',
        width: 1600,
        height: 1000,
        alt: `${capital(words(s.motion.text.length))} ways for a headline to arrive`,
      },
    },
    {
      key: 'cuts',
      count: s.motion.transitions.length,
      word: 'cuts',
      text: 'By what they do to the frame.',
      tags: some(cutLabels, ['fade', 'wipe', 'push', 'zoom', 'cube', 'page curl']),
      link: { href: '/docs/motion', text: 'Motion in the docs →' },
      sheet: {
        src: '/img/transitions.jpg',
        width: 1600,
        height: 1000,
        alt: 'Every transition, half done',
      },
    },
    {
      key: 'devices',
      count: s.frames.length,
      word: 'devices',
      text: 'A Mac window, a MacBook, an iMac, an iPhone, an iPad, a browser, a terminal, the UI alone.',
      tags: [],
      link: { href: '/docs/parts', text: 'Parts and tutorials →' },
      sheet: {
        src: '/img/parts.jpg',
        width: 1600,
        height: 1000,
        alt: 'The parts a product is shown in: windows, a browser, a terminal, a MacBook, an iMac, an iPhone, an iPad',
      },
    },
    {
      key: 'voices',
      count: s.voices.length,
      word: 'voices',
      text: `${capital(words(s.voicePresets.length))} presets and ${words(s.voices.length)} voices from ${words(models.length)} local models, heard over the music before you choose.`,
      tags: models,
      link: { href: '/docs/sound', text: 'Sound in the docs →' },
      sheet: {
        src: '/shots/voice.jpg',
        width: 1600,
        height: 1016,
        alt: 'The Studio’s voice step: the six presets as cards with Promo chosen',
      },
    },
  ];
  return { tabs, recipes: s.recipes.map(({ label: l, about }) => ({ label: l, about })) };
}
