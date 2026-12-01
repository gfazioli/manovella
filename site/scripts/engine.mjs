#!/usr/bin/env node
/**
 * What the site takes from the plugin, and the checks it holds it to. Run by `yarn dev`, `yarn
 * build` and `yarn test` before Next; Node built-ins only.
 *
 * Copied into `public/` (git-ignored, written afresh each run), each file straight from the plugin
 * in this repository, never duplicated into the site:
 * - `fonts/…`: the faces `theme/global.css` names, from the kit's `template/`, licence beside;
 * - `demo/…`: what the home's live player loads: the kit's `promo.html` and the site's own films
 *   in `site/demo/`, each with the scripts, model and faces it names from the kit, licences beside;
 * - `img/…`: every engine still a page or the home names (`/img/<file>`), from the kit's `docs/`.
 *
 * Fails the run when:
 * - the home's catalogue counts (`components/Home/catalogue.json`) disagree with the engine's
 *   `studio/schema.json`: a look, format, cut, type set, headline style or device added there;
 * - a guide table's key cell (its first column) is over 48 characters a line: a key does not wrap
 *   (`components/guide/TableKind.tsx`), so a sentence there pushes the other columns out of the
 *   page. A sentence goes in an `<AsksTable>`, or in the next column.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(SITE, '../plugins/manovella/skills/site-promo-film');
const TEMPLATE = join(SKILL, 'template');
const DOCS = join(SKILL, 'docs');
const PUBLIC = join(SITE, 'public');
const GENERATED = ['fonts', 'demo', 'img'];

const FONT_URL = /url\(['"]?\/?(fonts\/[^)'"]+)/g;
// A face a page names in its script (TYPE.load's faces, relative to fonts/, or a path from fonts/).
const FACE_FILE = /['"]((?:[\w.-]+\/)*[\w.-]+\.woff2)['"]/g;

const read = (file) => readFileSync(file, 'utf8');
function copy(from, to) {
  if (!existsSync(from)) {
    throw new Error(`missing source: ${from}`);
  }
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to);
}
// A file of the kit's template/ into `to`, at the same path, with the licence its folder holds
// (three/LICENSE, a family's OFL.txt) beside it.
function bring(file, to) {
  copy(join(TEMPLATE, file), join(to, file));
  const dir = dirname(file);
  if (dir !== '.') {
    for (const licence of ['LICENSE', 'OFL.txt']) {
      if (existsSync(join(TEMPLATE, dir, licence))) {
        copy(join(TEMPLATE, dir, licence), join(to, dir, licence));
      }
    }
  }
}
// The files a text names, comments aside: what gets copied follows the pages, with no list to keep.
const uses = (text, re) => [
  ...new Set(
    [...text.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').matchAll(re)].map((m) => m[1])
  ),
];
const filesUnder = (dir, test) =>
  readdirSync(dir, { recursive: true })
    .map(String)
    .filter((file) => test.test(file) && !file.split('/').includes('node_modules'))
    .map((file) => join(dir, file));

function engineFiles() {
  for (const dir of GENERATED) {
    rmSync(join(PUBLIC, dir), { recursive: true, force: true });
  }

  // The faces the site's stylesheet names
  for (const file of uses(read(join(SITE, 'theme/global.css')), FONT_URL)) {
    bring(file, PUBLIC);
  }

  // The live demos: the engine's own page, and the site's films in demo/, with what they load
  const demo = join(PUBLIC, 'demo');
  copy(join(TEMPLATE, 'promo.html'), join(demo, 'promo.html'));
  for (const film of readdirSync(join(SITE, 'demo')).filter((f) => f.endsWith('.html'))) {
    copy(join(SITE, 'demo', film), join(demo, film));
  }
  const needs = new Set();
  for (const page of readdirSync(demo).filter((f) => f.endsWith('.html'))) {
    const text = read(join(demo, page));
    for (const file of [...uses(text, /<script src="([^"]+)"/g), ...uses(text, FONT_URL)]) {
      needs.add(file);
    }
    for (const face of uses(text, FACE_FILE)) {
      needs.add(face.startsWith('fonts/') ? face : `fonts/${face}`);
    }
  }
  for (const file of needs) {
    bring(file, demo);
  }

  // The engine's stills a page names
  const sources = [
    ...filesUnder(join(SITE, 'content'), /\.mdx$/),
    ...filesUnder(join(SITE, 'components'), /\.(tsx?|json)$/),
  ];
  const stills = new Set();
  for (const file of sources) {
    for (const still of uses(read(file), /["'(]\/img\/([^"')\s]+)/g)) {
      stills.add(still);
    }
  }
  for (const still of stills) {
    copy(join(DOCS, still), join(PUBLIC, 'img', still));
  }
  return { faces: needs.size, stills: stills.size };
}

// The home's catalogue counts are the engine's.
function checkCounts() {
  const schema = JSON.parse(read(join(SKILL, 'studio/schema.json')));
  const want = {
    looks: schema.looks.length,
    formats: schema.formats.length,
    cuts: schema.motion.transitions.length,
    'type sets': schema.typesets.length,
    'headline styles': schema.motion.text.length,
    devices: schema.frames.length,
  };
  const catalogue = JSON.parse(read(join(SITE, 'components/Home/catalogue.json')));
  for (const [what, n] of Object.entries(want)) {
    const entry = catalogue.find((item) => item.what === what);
    if (!entry) {
      throw new Error(`components/Home/catalogue.json has no "${what}": the engine has ${n}`);
    }
    if (entry.count !== n) {
      throw new Error(
        `components/Home/catalogue.json says ${entry.count} ${what}, the engine has ${n} (studio/schema.json)`
      );
    }
  }
}

// A key cell holds at most 48 characters a line, as it reads (no Markdown, no tags).
const KEY_MAX = 48;
function checkKeys() {
  for (const file of filesUnder(join(SITE, 'content'), /\.mdx$/)) {
    const lines = read(file).split('\n');
    let exempt = false;
    let inCode = false;
    let row = 0;
    lines.forEach((line, index) => {
      if (/^\s*```/.test(line)) {
        inCode = !inCode;
      }
      if (inCode) {
        return;
      }
      if (/^<(AsksTable|PlainTable)>/.test(line)) {
        exempt = true;
      } else if (/^<\/(AsksTable|PlainTable)>/.test(line)) {
        exempt = false;
      }
      if (!line.startsWith('|')) {
        row = 0;
        return;
      }
      row += 1;
      // the header row and the delimiter row are not keys
      if (row <= 2 || exempt) {
        return;
      }
      const cell = line.slice(1).split(/(?<!\\)\|/)[0];
      for (const part of cell.split(/<br\s*\/?>/)) {
        const text = part
          .replace(/\\\|/g, '|')
          .replace(/`([^`]*)`/g, '$1')
          .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
          .replace(/<[^>]+>/g, '')
          .replace(/&[a-z]+;|&#\d+;/g, '_')
          .replace(/[*\\]/g, '')
          .trim();
        if (text.length > KEY_MAX) {
          throw new Error(
            `${file.slice(SITE.length + 1)}:${index + 1}: a key cell of ${text.length} characters, over ${KEY_MAX} (a sentence goes in an <AsksTable>, or in the next column): ${text.slice(0, 60)}…`
          );
        }
      }
    });
  }
}

try {
  checkCounts();
  checkKeys();
  const { faces, stills } = engineFiles();
  console.log(`engine.mjs: ${stills} stills, ${faces} demo files, checks passed`);
} catch (error) {
  console.error(`engine.mjs: ${error.message}`);
  process.exit(1);
}
