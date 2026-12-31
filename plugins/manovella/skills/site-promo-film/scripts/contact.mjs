// A captioned contact sheet of a stills folder, or two or three of them side by side.
//
//   node contact.mjs <stillsDir> <out.png|out.jpg> [columns] [--size WxH] [--font px] [--gap px] [--pad px] [--dark]
//   node contact.mjs <stillsDir> <out.png|out.jpg> [columns] --phone [--dark]
//   node contact.mjs --compare <label>=<dir> <label>=<dir> [<label>=<dir>] <out.png> [--dark]
//   node contact.mjs --selftest
//
// By default the sheet is as tall as its rows make it. --size 1600x1000 makes it exactly that
// (a picture for a page that shows it in a frame of one aspect): the rows are spread evenly over the
// height, the stills keep their own aspect and are never cropped, --font sets the caption's size in
// px (15 by default; at 20 it stays legible when the sheet is shown 700 px wide), --gap the space
// between cells and --pad the margin. A grid that does not fit the size exits 2 and says by how much;
// one that leaves room over says how much, so the columns can be changed. A .jpg is written as JPEG
// (quality 92), anything else as PNG.
// --dark lays the sheet on #15151b with light captions (#E8E8F0) and a hairline round each still, for a
// picture shown on a dark page (the README on GitHub's dark theme, the site's navy home); the default is
// the light sheet (#EFEFF4, dark ink), which suits a contact sheet read in a review.
// --phone shows each still as a phone does: 390 pt wide (iPhone-class, 9 pt there is 45 px in a 1920-wide film),
// every still the same width whatever the film's size, four a row unless the columns say otherwise, the sheet
// drawn at twice that (a retina screen's pixels) so the frame is scaled down as the phone scales it. Most people
// watch on one, and a vertical cut is made for it: read the sheet at its own size, never zoomed in. A
// look that holds at full size and not here is what layoutcheck.mjs's size check is for. Not with --size or
// --compare.
// Captions come from <stillsDir>/labels.json, keyed by file name without .png
// ({"t04.00": "What you can use."}); a still is titled by its time, a look (01-aura) by its name.
// render.mjs sheet writes that file from a timeline's checkpoints.
// --compare is an A/B choice on one image: a column per folder, in the order given, headed by its
// label; a row per file name the folders share, captioned once from the first folder's labels.json.
// Rows match by name, so the folders hold the same times: `render.mjs stills <dir> t…` at fixed
// times, or `sheet` on pages with the same checkpoints (two looks, two takes, a fix and the stills it
// fixes). A file missing from a folder is named under the sheet, never dropped silently, and stills
// of different sizes are refused (exit 2): a smaller frame scaled up beside a larger one is no
// comparison.
// The page is written to a file and opened with goto: page.setContent() runs on about:blank,
// which may not load file:// images.
// No sheet is written unseen: every cell of the picture is held to the still that belongs there, and a sheet with a
// cell that differs is taken again, three takes in all, then refused by name (exit 2, and no file left: an older sheet of
// that name would pass for this one). Chrome 159 now and then repeats the first rows down a picture taller than its window,
// or leaves the last ones half painted; past 16,384 px of height it repeats them every time, so a tall sheet is taken in strips.
import { chromium } from 'playwright-core';
import { readdirSync, writeFileSync, existsSync, readFileSync, rmSync, openSync, readSync, closeSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
// Google Chrome; else Edge on Windows, Chromium on Linux (Chrome has no arm64 build there); MANOVELLA_CHROME names any.
// Off macOS WebGL is drawn in software where there is no GPU (render.mjs says why). Copied here: this file imports no sibling.
async function launchChrome(opts = {}) {
  opts = { ...opts, args: [...(opts.args || []), ...(process.platform === 'darwin' ? [] : ['--enable-unsafe-swiftshader'])] };
  if (process.env.MANOVELLA_CHROME) return chromium.launch({ ...opts, executablePath: process.env.MANOVELLA_CHROME });
  try { return await chromium.launch({ ...opts, channel: 'chrome' }); } catch (e) {
    if (process.platform === 'win32') return chromium.launch({ ...opts, channel: 'msedge' }); // Edge: every Windows has it
    const alt = process.platform === 'linux' && ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'].find((p) => existsSync(p));
    if (!alt) throw e;
    return chromium.launch({ ...opts, executablePath: alt });
  }
}

const raw = process.argv.slice(2), args = [], opts = {};
for (let i = 0; i < raw.length; i++) {
  if (raw[i] === '--dark') opts.dark = true;
  else if (raw[i] === '--phone') opts.phone = true;
  else if (['--size', '--font', '--gap', '--pad'].includes(raw[i])) opts[raw[i].slice(2)] = raw[++i];
  else args.push(raw[i]);
}
// a still's time: 4.50s, or 2:03.45 once a film runs past a minute
const clock = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}` : `${s.toFixed(2)}s`);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const labelsOf = (dir) => { const f = join(dir, 'labels.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}; };
const stills = (dir) => readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
const caption = (f, labels) => {
  const k = f.replace(/\.png$/, '');
  const title = /^t\d/.test(k) ? clock(Number(k.slice(1))) : k.replace(/^\d+-/, '');
  return `<b>${esc(title)}</b> ${esc(labels[k] || '')}`;
};
const PHONE = 390, PHONE_GAP = 16, phoneWidth = (cols) => cols * PHONE + (cols - 1) * PHONE_GAP + 40; // CSS px: a phone's screen width in points (layoutcheck.mjs's LIMITS.phone is the same number: no script imports another)
const STYLE = opts.dark
  ? `body{margin:0;padding:24px;background:#15151b;font:500 15px system-ui;color:#E8E8F0}`
  : `body{margin:0;padding:24px;background:#EFEFF4;font:500 15px system-ui;color:#1A1C24}`;
const IMG = `figure{margin:0}img{width:100%;display:block;border-radius:8px;box-shadow:${opts.dark ? '0 0 0 1px rgba(255,255,255,.08)' : '0 1px 0 rgba(0,0,0,.12)'}}`;

/** One folder, `cols` stills a row, each captioned under it. With `fixed` ({ width, height }) the sheet is that size. */
function grid(dir, cols, o = {}, fixed) {
  const labels = labelsOf(dir);
  const cells = stills(dir).map((f) => `<figure><img src="${esc(f)}"><figcaption>${caption(f, labels)}</figcaption></figure>`).join('');
  // --phone: every cell one phone screen wide (columns of PHONE px), a small type, a tight gap
  const font = Number(o.font || (o.phone ? 13 : 15)), gap = Number(o.gap || (o.phone ? PHONE_GAP : 18)), pad = Number(o.pad || (o.phone ? 20 : 24));
  const box = fixed
    ? `html,body{height:100%}body{box-sizing:border-box;width:${fixed.width}px;height:${fixed.height}px;overflow:hidden;padding:${pad}px;font-size:${font}px}.g{height:100%;align-content:space-between}`
    : `body{padding:${pad}px;font-size:${font}px}`;
  return `<!doctype html><meta charset=utf-8><style>
${STYLE}
${box}
.g{display:grid;grid-template-columns:repeat(${cols},${o.phone ? PHONE + 'px' : '1fr'});gap:${gap}px;justify-content:start}
${IMG}
figcaption{padding:7px 2px 0;line-height:1.25}b{margin-right:6px}</style><div class=g>${cells}</div>`;
}

/** What [{ label, dir }] share by file name, and what one of them lacks. */
function match(columns) {
  const files = columns.map((c) => stills(c.dir));
  const all = [...new Set(files.flat())].sort();
  const shared = all.filter((f) => files.every((list) => list.includes(f)));
  const missing = columns.flatMap((c, i) => all.filter((f) => !files[i].includes(f)).map((f) => `${f} is not in ${c.label}`));
  return { shared, missing };
}

/** Folders side by side: a labelled column each, a captioned row per shared still, the missing ones under it. */
function compare(columns, shared, missing) {
  const labels = labelsOf(columns[0].dir);
  const cell = (c, f) => `<figure><img src="${esc(pathToFileURL(join(c.dir, f)).href)}"></figure>`;
  const row = (f) => `<p class=cap>${caption(f, labels)}</p>${columns.map((c) => cell(c, f)).join('')}`;
  const heads = columns.map((c) => `<h2>${esc(c.label)}</h2>`).join('');
  const note = missing.length ? `<ul class=miss>${missing.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : '';
  return `<!doctype html><meta charset=utf-8><style>
${STYLE}
.g{display:grid;grid-template-columns:repeat(${columns.length},1fr);column-gap:18px}
h2{margin:0 2px 10px;font:700 22px system-ui}.cap{grid-column:1/-1;margin:14px 2px 7px}.cap:first-of-type{margin-top:0}
${IMG}
b{margin-right:6px}.miss{margin:22px 0 0;padding-left:20px;color:${opts.dark ? '#F0A090' : '#8A3A2E'}}</style><div class=g>${heads}${shared.map(row).join('')}</div>${note}`;
}

/** A PNG's [width, height], from its header. */
function size(file) {
  const b = Buffer.alloc(24), fd = openSync(file, 'r');
  try { readSync(fd, b, 0, 24, 0); } finally { closeSync(fd); }
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

/** The stills that `shot`, a picture of the page `p`, does not show where they belong. Each cell is held to its own still laid on
 *  the sheet's paper (a still may be transparent), both 3 px in from the edge, clear of the rounded corners, drawn at the cell's
 *  size and then at 16 x 16 (shrunk in one step, a right cell measured up to 7 of 255 from its still). On 24 real stills a right
 *  cell was within 0.6 of its own, 3.1 when 80 px wide, and half of the others' stills were 11 or more away: hence the limit. */
const misplaced = (p, shot, mime) => p.evaluate(async ([src, limit]) => {
  const sheet = new Image(); sheet.src = src; await sheet.decode();
  const [cell, tiny] = [1, 1].map(() => document.createElement('canvas').getContext('2d', { willReadFrequently: true })), k = devicePixelRatio, inset = 3;
  const paper = getComputedStyle(document.body).backgroundColor;
  const small = (w, h, ...from) => {
    cell.canvas.width = Math.max(1, Math.round(w * k)); cell.canvas.height = Math.max(1, Math.round(h * k)); tiny.canvas.width = tiny.canvas.height = 16; // a size set clears the canvas
    cell.imageSmoothingQuality = tiny.imageSmoothingQuality = 'high';
    cell.fillStyle = paper; cell.fillRect(0, 0, cell.canvas.width, cell.canvas.height);
    cell.drawImage(...from, 0, 0, cell.canvas.width, cell.canvas.height); tiny.drawImage(cell.canvas, 0, 0, 16, 16);
    return tiny.getImageData(0, 0, 16, 16).data;
  };
  return [...document.images].filter((img) => {
    const c = img.getBoundingClientRect(), x = c.x + scrollX, y = c.y + scrollY, w = c.width - 2 * inset, h = c.height - 2 * inset, u = img.naturalWidth / c.width, v = img.naturalHeight / c.height;
    const want = small(w, h, img, inset * u, inset * v, w * u, h * v), got = small(w, h, sheet, (x + inset) * k, (y + inset) * k, w * k, h * k);
    return want.reduce((sum, a, i) => sum + Math.abs(a - got[i]), 0) / want.length > limit * Math.max(1, 150 / c.width);
  }).map((img) => decodeURIComponent(img.src.split('/').pop()));
}, [`data:${mime};base64,${shot.toString('base64')}`, 2]);

const STRIP = 8000; // px of the picture: a window this tall is painted whole
/** The page `p`, `height` CSS px of it, in a window `tall`: one shot, or strips of it put together. */
async function picture(p, height, tall, scale, type) {
  if (height <= tall) return p.screenshot(type);
  const strips = [];
  for (let y = 0; y < height; y += tall) {
    const top = Math.min(y, height - tall); // the last one is as tall as the others
    await p.evaluate((to) => window.scrollTo(0, to), top);
    strips.push([top * scale, (await p.screenshot()).toString('base64')]);
  }
  const whole = await p.evaluate(async ([list, w, h, mime]) => {
    const g = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
    for (const [y, data] of list) { const i = new Image(); i.src = `data:image/png;base64,${data}`; await i.decode(); g.drawImage(i, 0, y); }
    return g.canvas.toDataURL(mime, 0.92).split(',')[1];
  }, [strips, p.viewportSize().width * scale, height * scale, `image/${type.type}`]);
  return whole ? Buffer.from(whole, 'base64') : null; // a canvas has its own limits: 65,535 px a side, 268 million in all
}

/** `html`, written into `dir` and screenshot whole into `out`. `tamper` is the selftest's: what it makes of a take. */
async function shoot(html, dir, out, fixed, scale = 1, width = 1920, tamper = (shot) => shot) {
  const page = join(dir, '.contact.html');
  writeFileSync(page, html);
  const browser = await launchChrome({ args: ['--allow-file-access-from-files'] }); // the stills' pixels, read by misplaced()
  let p;
  const open = async (height, decode = true) => {
    await p?.close();
    p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    await p.goto(pathToFileURL(page).href, { waitUntil: 'load' });
    if (decode) await p.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
  };
  try {
    if (fixed) width = fixed.width;
    await open(fixed ? fixed.height : 400, !!fixed); // without --size, only to be measured
    const type = /\.jpe?g$/i.test(out) ? { type: 'jpeg', quality: 92 } : { type: 'png' };
    if (fixed) {
      // every cell must lie inside the sheet (the body hides what overflows): say what does not, and what is left over
      const m = await p.evaluate(() => {
        const cs = [...document.querySelectorAll('figure')].map((f) => f.getBoundingClientRect());
        const rows = new Map(); // a row's height is its tallest cell's
        for (const c of cs) rows.set(Math.round(c.top), Math.max(rows.get(Math.round(c.top)) || 0, c.height));
        return { bottom: Math.max(...cs.map((c) => c.bottom)), right: Math.max(...cs.map((c) => c.right)), rows: rows.size, used: [...rows.values()].reduce((a, h) => a + h, 0), pad: parseFloat(getComputedStyle(document.body).paddingTop), sh: document.body.scrollHeight, sw: document.body.scrollWidth };
      });
      const over = Math.max(m.bottom - (fixed.height - m.pad), m.right - (fixed.width - m.pad), m.sh - fixed.height, m.sw - fixed.width);
      if (over > 0.5) { console.error(`the grid does not fit ${fixed.width}x${fixed.height}: it overflows by ${Math.ceil(over)} px (fewer columns, a smaller --font or --gap)`); process.exitCode = 2; return; } // the finally below cleans up
      console.log(`${m.rows} rows, ${Math.round(m.used)} px of the ${fixed.height - 2 * m.pad} inside the margins: ${Math.round(fixed.height - 2 * m.pad - m.used)} px spread between them`);
    }
    // The window is opened at the sheet's height, or a strip's: one resized to it is painted late, its last rows now and then missing
    const height = fixed ? fixed.height : await p.evaluate(() => Math.ceil(document.documentElement.getBoundingClientRect().height)), tall = Math.min(height, STRIP / scale);
    let wrong = [];
    for (let take = 1; take <= 3; take++) {
      if (!fixed || take > 1 || tall < height) await open(tall);
      let shot = await picture(p, height, tall, scale, type);
      if (!shot) { console.error(`a sheet of ${width * scale}x${height * scale} px is more than Chrome can put together: more columns, or fewer stills, make a shorter one`); break; }
      shot = await tamper(shot, p, take);
      wrong = await misplaced(p, shot, `image/${type.type}`);
      if (!wrong.length) { writeFileSync(out, shot); return; }
    }
    rmSync(out, { force: true });
    process.exitCode = 2;
    if (wrong.length) console.error(`the sheet does not show ${wrong.length} of its stills where they belong, three times over (${wrong.slice(0, 6).join(', ')}${wrong.length > 6 ? ', …' : ''}): Chrome's picture is wrong, so there is no ${out.split(/[\\/]/).pop()}`);
  } finally {
    await browser.close();
    rmSync(page, { force: true });
  }
}

const USAGE = 'usage: contact.mjs <stillsDir> <out.png> [columns]';
const USAGE_COMPARE = 'usage: contact.mjs --compare <label>=<dir> <label>=<dir> [<label>=<dir>] <out.png>';
const die = (message) => { console.error(message); process.exit(2); };

/** A sheet of 24 stills of 24 colours in each of its forms, all taller than the window it is first opened in: the last still is
 *  read where it belongs, by its place on the sheet alone. Right sheets whose cells are hardest to compare must pass. Then a
 *  take whose first rows repeat, as Chrome 159 gives them. */
async function selftest() {
  const T = mkdtempSync(join(tmpdir(), 'contact-selftest-')), dir = join(T, 'stills'), n = 24, rgb = (i) => [i * 10, 250 - i * 10, (i * 37) % 256];
  const browser = await launchChrome(), pg = await browser.newPage({ viewport: { width: 640, height: 360 } });
  let failed = 0;
  const say = (ok, what) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
  // the colour at x, y (y from the bottom) of a sheet, in CSS px, `k` pixels each
  const at = (file, x, y, k = 1) => pg.evaluate(async ([src, x, y, k]) => {
    const i = new Image(); i.src = src; await i.decode();
    const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); g.drawImage(i, x * k, i.height - y * k, 1, 1, 0, 0, 1, 1);
    return [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, [`data:image/png;base64,${readFileSync(file).toString('base64')}`, x, y, k]);
  // a take whose first `rows` px repeat down the sheet
  const repeated = (shot, p) => p.evaluate(async (src) => {
    const i = new Image(); i.src = src; await i.decode();
    const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), g = c.getContext('2d'), h = 400 * devicePixelRatio;
    for (let y = 0; y < c.height; y += h) g.drawImage(i, 0, 0, i.width, h, 0, y, i.width, h);
    return c.toDataURL('image/png').split(',')[1];
  }, `data:image/png;base64,${shot.toString('base64')}`).then((b) => Buffer.from(b, 'base64'));
  const quiet = async (fn) => { const say0 = console.error; let said = ''; console.error = (m) => { said += m; }; try { await fn(); } finally { console.error = say0; } const code = process.exitCode || 0; process.exitCode = 0; return { code, said }; };
  try {
    // the 24 stills, w x h; `clear`: a disc of the colour on nothing, as render.mjs's ALPHA=1 gives them
    const make = async (name, w, h, clear) => {
      const d = join(T, name); mkdirSync(d);
      const pngs = await pg.evaluate(([list, w, h, clear]) => list.map((c) => {
        const g = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'); g.fillStyle = `rgb(${c})`;
        if (clear) { g.arc(w / 2, h / 2, h / 4, 0, 7); g.fill(); } else g.fillRect(0, 0, w, h);
        return g.canvas.toDataURL().split(',')[1];
      }), [Array.from({ length: n }, (_, i) => rgb(i)), w, h, clear]);
      pngs.forEach((b, i) => writeFileSync(join(d, `t${String(i).padStart(2, '0')}.00.png`), Buffer.from(b, 'base64')));
      return d;
    };
    await make('stills', 640, 360);
    const upright = await make('upright', 360, 640), clear = await make('clear', 640, 360, true);
    const pair = [{ label: 'a', dir }, { label: 'b', dir }], phoneW = phoneWidth(4), out = join(T, 'sheet.png');
    const forms = [ // its name, the page, its scale and width, where the last still's middle lies (from the left, from the bottom)
      ['the default sheet', grid(dir, 4), 1, 1920, 1668, 178],
      ['--phone', grid(dir, 4, { phone: true }), 2, phoneW, phoneW - 215, 155],
      ['--compare', compare(pair, stills(dir), []), 1, 1920, 1432, 284],
      ['one column, taller than any window', grid(dir, 1), 1, 1920, 960, 576],
    ];
    for (const [name, html, scale, width, x, y] of forms) {
      const { code, said } = await quiet(() => shoot(html, dir, out, null, scale, width)), got = existsSync(out) ? await at(out, x, y, scale) : null;
      say(!code && String(got) === String(rgb(n - 1)), `${name}: its last still is the last one (${got ? `${size(out).join('x')}, rgb ${got}` : said})`);
      rmSync(out, { force: true });
    }
    for (const [name, from, cols, o, fixed] of [
      ['--phone, past the 16,384 px Chrome paints', upright, 1, { phone: true }], ['transparent stills', clear, 4, {}],
      ['20 columns of small cells', dir, 20, {}], ['a small --size', dir, 8, { font: 10 }, { width: 700, height: 400 }],
    ]) {
      const { code, said } = await quiet(() => shoot(grid(from, cols, o, fixed), from, out, fixed, o.phone ? 2 : 1, o.phone ? phoneWidth(cols) : 1920));
      say(!code && existsSync(out), `${name}: a right sheet passes (${existsSync(out) ? size(out).join('x') : said})`);
      rmSync(out, { force: true });
    }
    const [, html, scale, width, x, y] = forms[0];
    const once = await quiet(() => shoot(html, dir, out, null, scale, width, (shot, p, take) => (take === 1 ? repeated(shot, p) : shot)));
    say(!once.code && existsSync(out) && String(await at(out, x, y)) === String(rgb(n - 1)), 'a take whose first rows repeat is taken again');
    const always = await quiet(() => shoot(html, dir, out, null, scale, width, repeated));
    say(always.code === 2 && !existsSync(out) && /of its stills/.test(always.said), `three such takes are refused, and the older sheet of that name goes too (exit ${always.code}: ${always.said.slice(0, 90)}…)`);
  } finally { await browser.close(); rmSync(T, { recursive: true, force: true }); }
  console.log(failed ? `${failed} failed` : 'contact.mjs: every sheet shows its stills');
  process.exitCode = failed ? 1 : 0;
}

if (args[0] === '--selftest') await selftest();
else if (args[0] === '--compare') {
  if (['size', 'font', 'gap', 'pad'].some((k) => k in opts)) die('--size, --font, --gap and --pad are for one folder, not --compare');
  if (opts.phone) die('--phone is for one folder, not --compare');
  const out = args.length > 1 ? resolve(args.at(-1)) : null, pairs = args.slice(1, -1);
  if (!out || pairs.length < 2 || pairs.length > 3) die(USAGE_COMPARE);
  const columns = pairs.map((p) => {
    const [label, ...rest] = p.split('='), dir = resolve(rest.join('='));
    if (!label || !rest.length) die(`not a <label>=<dir>: ${p}\n${USAGE_COMPARE}`);
    if (!existsSync(dir)) die(`no folder ${dir} (${label})`);
    return { label, dir };
  });
  const { shared, missing } = match(columns);
  if (!shared.length) die(`the folders share no still by name: nothing to lay side by side (${columns.map((c) => `${c.label}: ${stills(c.dir).length}`).join(', ')})`);
  const sizes = columns.map((c) => ({ label: c.label, sizes: [...new Set(shared.map((f) => size(join(c.dir, f)).join('×')))] }));
  if (new Set(sizes.flatMap((c) => c.sizes)).size > 1) die(`the stills differ in size (${sizes.map((c) => `${c.label} ${c.sizes.join(' and ')}`).join(', ')}): --compare takes one size per call: run it once for each aspect (the 16:9 folders together, the 1:1 ones together), or render them all at one size`);
  const scratch = mkdtempSync(join(tmpdir(), 'contact-')); // the page names its stills by absolute URL
  try { await shoot(compare(columns, shared, missing), scratch, out); } finally { rmSync(scratch, { recursive: true, force: true }); }
  for (const m of missing) console.log(`  ${m}`);
  if (process.exitCode) process.exit();
  const rows = `${shared.length} row${shared.length === 1 ? '' : 's'}`;
  const tail = missing.length ? `, ${missing.length} stills not in every folder, named under the sheet` : '';
  console.log(`comparison → ${out} (${columns.map((c) => c.label).join(' | ')}, ${rows}${tail})`);
} else {
  const [dirArg, outArg, colsArg] = args;
  if (!dirArg || !outArg) die(`${USAGE}\n       ${USAGE_COMPARE.slice(7)}`);
  const dir = resolve(dirArg), out = resolve(outArg);
  const given = 'size' in opts, [, w, h] = /^(\d+)x(\d+)$/.exec(opts.size || '') || [];
  if (given && !(w > 0 && h > 0)) die(`--size is WxH, in whole px: ${opts.size}`);
  const fixed = given ? { width: +w, height: +h } : null;
  if (opts.phone && (given || ['font', 'gap', 'pad'].some((k) => k in opts))) die('--phone sets its own size, type and gaps: not with --size, --font, --gap or --pad');
  const cols = Number(colsArg || (opts.phone ? 4 : 3));
  await shoot(grid(dir, cols, opts, fixed), dir, out, fixed, opts.phone ? 2 : 1, opts.phone ? phoneWidth(cols) : 1920);
  if (!process.exitCode) console.log('contact sheet →', out);
}
