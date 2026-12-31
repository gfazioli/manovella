// Does the film move when it should, and only rest when it means to? Stills cannot say: a film can pass
// every still and hold the same picture for ten seconds.
//
//   node motioncheck.mjs [page#hash] [--draft] [--png <file> | --no-png]
//   node motioncheck.mjs --selftest      on small films of its own, with film.js and fx.js from beside it or the kit's template/
//
// The verdict comes from the speed of every frame, from render.mjs (`render.mjs speeds`: each frame captured at
// a quarter of its size, lossless, grain and jitter off, the mean difference to the next one, 0-255): the pass
// that plans the fast frames' 48 subframes, shared and kept in .speeds.noindex/ beside the page (layoutcheck.mjs
// and `render.mjs sheet` read the same file; FRESH=1 measures again). A stretch of 0.5 s or more under HOLD
// (default 0.05) is a hold. No encode, and a look with grain is no special case.
// --draft adds freeze detection on a draft of the film, `PREVIEW=1 render.mjs video` and `ffmpeg -vf
// freezedetect=n=<HOLD>:d=0.5`: the same question asked of the file a viewer would get. It is advisory and
// never fails the check (the draft is lossy, and a look with grain never freezes in it, the grain being new
// every frame). ffmpeg's usual -60 dB is 0.255 levels, and a pointer crossing the frame or a counter ticking
// moves a frame by 0.1 to 0.25 (measured on promo.html's cursor-only stretches): they would be called frozen,
// so the noise is HOLD, about -74 dB.
// FROM and TO (seconds) limit both to a range, as for render.mjs; PAGE is the page, as for render.mjs.
//
// A pause is a hold of up to PROMO_META.pause seconds (default 1.5): a beat to read, a click's wait. The
// reel's six scenes have eleven, 0.5 to 1.2 s, and the demo three. They are listed and pass. A longer hold
// fails unless the page planned it. The page says so in PROMO_META:
//   holds: [{ t0, t1, label }]    seconds at rest on purpose (an end card, a product left to be read)
//   moves: [{ t0, t1, label }]    seconds in which something must visibly move
//   blanks: [{ t0, t1, label }]   seconds of bare backdrop on purpose (below); a hold there is planned too
// and a timeline's checkpoints say it too: a "... settled" checkpoint (film.js's: a scene at rest) allows a
// continuous hold of up to PROMO_META.holdMax seconds (default 3) that holds it (a longer one is not allowed by it,
// however it is centred), and the "a -> b (kind)" checkpoint (a
// transition half way) is a planned move. Every planned move must show as a spike, a frame at SPIKE (default
// 1) or more, in the window round it (declared: its own; a transition: 0.25 s either side), or it fails: a
// cut that was meant to move and did not. A fade has no fast frame to show, least of all between two scenes on one
// backdrop in a tall frame (0.7 at 9:16, measured): it passes too when the picture it leaves and the one it reaches
// differ by 2 levels or more, the speeds of its frames summed, less what the backdrop was doing
// (measured: 12 to 42 for a fade, 4 for one of two small lines, about 0 between two scenes alike). A window that FROM/TO cuts is not measured (no verdict) unless the
// part sampled already holds a spike. Exit 1 on an unplanned hold or a planned move without its spike, 2
// when nothing could be measured.
//
// A blank stretch is dead air: 0.5 s or more, with a scene's content before it and after it, in which only the stage
// is on screen (the look's backdrop and its finish, a timeline's `under`: a product kept in `under` counts as backdrop too,
// and the line says so). It may move, so it is no hold. A moment is drawn twice, whole and then with every stroke left out
// that is not the stage's; a quarter of their size, the two under HOLD apart say nothing else is there. It fails, named by the scenes it lies between, unless PROMO_META.blanks has it
// (holds do not: they say the picture rests, not that it is empty). Not judged: one that opens or ends the film, one
// beside a transition (its emptiness is the cut's), one the range cuts, a moment without a backdrop of the
// engine's (the page paints its own, or the look is `transparent`, for a film laid over other footage). A film with no
// other moment, or that is more than one 2D canvas, is not looked at, and it says so; nor is a moment with words or
// pictures of the page's own over the canvas. The page can read its pictures from disk here, and not when it is rendered:
// a `photo` look with tone auto may have another ink, which changes nothing of what is on stage (layoutcheck.mjs judges it).
//
// It prints the film's motion as one character a 0.25 s (' .:-=+*#%@', by mean speed, 0.25 up to 8 and
// beyond), the holds and the moves, and writes the graph as a PNG (default motion.png beside the page): the
// speed of every frame in blue, holds in red (unplanned) or grey (planned), blank stretches in orange, checkpoints as
// ticks, planned moves in green where they spike and red where they do not.
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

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

// ---------------------------------------------------------------- selftest
/** Two scenes of a word each on one backdrop (`night` goes round in the film's 3 s, `dots` stands still), 320 x 180 at 30 fps:
 *  the hash says how they are joined, where a scene shows nothing (`gap`, film seconds) and what the page declares. Each check is a run of this file on it. */
const TINY = `<!doctype html><meta charset=utf-8><style>body{margin:0}</style><canvas id=c width=320 height=180></canvas><script src="film.js"></script><script src="fx.js"></script><script>
const Q = new URLSearchParams(location.hash.slice(1)), J = (k) => JSON.parse(Q.get(k) || 'null') || undefined, W = 320, H = 180, D = 3;
const LOOK = FX.look({ preset: Q.get('look') || 'night', palette: FX.palette('#5a6efa', { tone: 'dark' }) }, { W, H, fps: 30, duration: D }), ctx = document.getElementById('c').getContext('2d'), S = FILM.stage(ctx);
const gap = J('gap') || [9, 9], alike = Q.has('alike'), kind = Q.get('cut') || 'cut', cut = Number(Q.get('dur') || 0.6), own = Q.get('own') || '', photo = new Image();
const scene = (id, word, x) => ({ id, dur: kind === 'cut' ? D / 2 : (D + cut) / 2, transparent: true, draw(g, lt, info) { if (own.includes(id)) { g.fillStyle = '#234'; g.fillRect(0, 0, W, H); } else if (own) LOOK.backdrop(g, info.t, { x: W / 2, y: H / 2, z: 1 }); if (info.t >= gap[0] && info.t < gap[1]) return; if (Q.has('photo')) g.drawImage(photo, x, 20, 60, 30); g.fillStyle = '#fff'; g.font = '700 46px system-ui'; g.fillText(word, x, 110); } });
const TL = FILM.timeline({ W, H, scenes: [scene('one', 'First', 40), scene('two', alike ? 'First' : 'Second', alike ? 40 : 110)], trans: { kind, dur: cut }, under: own ? undefined : (g, t) => { LOOK.backdrop(g, t, { x: W / 2, y: H / 2, z: 1 }); if (Q.has('card')) { g.fillStyle = '#fa5'; g.fillRect(130, 130, 60, 30); } }, over: (g, t) => LOOK.finish(g, t) });
if (Q.has('old')) for (const c of TL.checkpoints) delete c.cut; // a film.js from before 1.32.0
window.PROMO_META = { width: W, height: H, fps: 30, duration: D, loop: false, checkpoints: TL.checkpoints, holds: [{ t0: 0, t1: D }], blanks: J('blanks') };
const said = document.body.appendChild(Object.assign(document.createElement('p'), { style: 'position:fixed;margin:0;top:20px;left:20px;font:30px system-ui' }));
window.seek = (t, o = {}) => { S.begin(o); TL.draw(ctx, t, o); said.textContent = Q.has('html') && t >= gap[0] && t < gap[1] ? 'Words' : ''; };
window.ready = Promise.all([LOOK.ready, Q.has('photo') && new Promise((ok) => { photo.onload = ok; photo.src = 'photo.png'; })]).then(() => { seek(0); return true; });
</script>`;
const PHOTO = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
async function selftest() {
  const self = fileURLToPath(import.meta.url), beside = dirname(self), kit = existsSync(join(beside, 'film.js')) ? beside : join(beside, '..', 'template');
  const dir = mkdtempSync(join(tmpdir(), 'motioncheck-selftest-')), page = join(dir, 'tiny.html');
  writeFileSync(page, TINY); writeFileSync(join(dir, 'photo.png'), Buffer.from(PHOTO, 'base64')); for (const f of ['film.js', 'fx.js']) copyFileSync(join(kit, f), join(dir, f));
  const { FROM, TO, HOLD, SPIKE, HOLD_MAX, PAUSE, PAGE, ...env } = process.env;
  const run = (hash, more) => new Promise((ok) => {
    const p = spawn(process.execPath, [self, `${page}#${hash}`, '--no-png'], { env: { ...env, WORKERS: '1', ...more } });
    let log = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { log += d; });
    p.on('close', (code) => ok({ code, log }));
  });
  const g = (a, b) => `gap=[${a},${b}]`, FAILS = /FAIL blank 1\.50-2\.10 s between "one" and "two" \(0\.60 s\)/;
  const cases = [
    ['0.6 s of bare backdrop after a hard cut fails, named with its scenes, in a film declared one hold', g(1.5, 2.1), {}, 1, FAILS],
    ['the same film without it passes', '', {}, 0, /blank stretches: none/],
    ['0.4 s of it passes', g(1.5, 1.9), {}, 0, /blank stretches: none/],
    ['it opens the film: passes', g(0, 0.6), {}, 0, /ok {3}blank 0\.00-0\.60 s.*the film opens on it/],
    ['it ends the film: passes', g(2.4, 3), {}, 0, /ok {3}blank 2\.40-3\.00 s.*the film ends on it/],
    ['beside a fade: passes', `cut=fade&${g(1.8, 2.5)}`, {}, 0, /ok {3}blank .*beside the cut "one → two \(fade\)"/],
    ['declared in PROMO_META.blanks: passes', `${g(1.5, 2.1)}&blanks=[{"t0":1.5,"t1":2.1,"label":"a breath"}]`, {}, 0, /ok {3}blank .*planned: a breath/],
    ['with a picture from disk on stage, the same', `photo=1&${g(1.5, 2.1)}`, {}, 1, FAILS],
    ['a card kept in `under` counts as backdrop, and the line says so', `card=1&${g(1.5, 2.1)}`, {}, 1, /FAIL blank 1\.50-2\.10 s.*what `under` draws/],
    ['a scene that paints its own backdrop is not judged, the others are', `own=two&${g(0.6, 1.3)}`, {}, 1, /FAIL blank 0\.60-1\.30 s[^]*not judged: without a backdrop of the engine's/],
    ['a film that paints them all is not looked at, and it says so', `own=onetwo&${g(1.5, 2.1)}`, {}, 0, /-- {3}blank stretches: not looked at[^]*every planned move there$/m],
    ['a transparent film, for other footage, is not looked at', `look=transparent&${g(1.5, 2.1)}`, {}, 0, /-- {3}blank stretches: not looked at/],
    ['words in HTML over the canvas, in the gap alone: not a gap', `html=1&${g(1.5, 2.1)}`, {}, 0, /blank stretches: none.*not judged/],
    ['words back on the very last frame: the gap before them fails', g(2, 2.96), {}, 1, /FAIL blank 2\.00-2\.97 s/],
    ['beside a long fade, with a film.js that does not say where a cut ends: passes', `cut=fade&dur=1.6&old=1&${g(1.9, 2.6)}`, {}, 0, /ok {3}blank .*beside the cut/],
    ['outside FROM and TO: not looked at', g(1.5, 2.1), { FROM: '0', TO: '1.4' }, 0, /blank stretches: none/],
    ['cut by TO: not judged', g(1.5, 2.1), { FROM: '0', TO: '2.05' }, 0, /ok {3}blank .*not judged: the range cuts it/],
    ['a fade to another picture on one backdrop, with no fast frame, is a move', 'cut=fade', { SPIKE: '99' }, 0, /ok {3}move "one → two \(fade\)".*a fade that changes the picture by/],
    ['a fade between two scenes alike, on a still backdrop, is none', 'cut=fade&alike=1&look=dots', {}, 1, /FAIL move "one → two \(fade\)".*nothing moves/],
  ];
  let failed = 0;
  try {
    const got = []; let next = 0; // four at a time
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < cases.length) { const i = next++; got[i] = await run(cases[i][1], cases[i][2]); } }));
    for (const [i, r] of got.entries()) {
      const [what, , , code, says] = cases[i], ok = r.code === code && says.test(r.log);
      if (!ok) failed++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : `\n${r.log.trim().split('\n').slice(-9).map((l) => `     | ${l}`).join('\n')}\n     | exit ${r.code}, not ${code}`}`);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  console.log(failed ? `${failed} of ${cases.length} failed` : `motioncheck.mjs: ${cases.length} checks passed`);
  return failed ? 1 : 0;
}
if (process.argv[2] === '--selftest') process.exit(await selftest());

const argv = process.argv.slice(2), flags = new Set(argv.filter((a) => a.startsWith('--') && a !== '--png'));
const pngAt = argv.indexOf('--png') >= 0 ? argv[argv.indexOf('--png') + 1] : null;
const target = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--png') || process.env.PAGE || 'promo.html';
const [file, hash = ''] = target.split('#');
const pageFile = resolve(file), here = dirname(pageFile);
const L = { hold: Number(process.env.HOLD || 0.05), holdMin: 0.5, spike: Number(process.env.SPIKE || 1), fade: 2, moveWindow: 0.25, holdMax: 3, pause: 1.5, blank: 0.5, blankStep: 0.125 };
const render = join(dirname(fileURLToPath(import.meta.url)), 'render.mjs');
const env = { ...process.env, PAGE: target };
const scratchRoot = join(here, '.motioncheck.noindex');
let scratch = null; // this run's own folder under it, made when a draft is asked for: another check's is never touched
const fail = (m, code = 2) => { console.log(`motioncheck: ${m}`); process.exit(code); };

if (!existsSync(render)) fail(`render.mjs is not beside this file (${render}): it measures the speeds`);

// ---------------------------------------------------------------- measured
let r = spawnSync(process.execPath, [render, 'speeds'], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const speedsFile = /^speeds → (.+)$/m.exec(r.stdout || '')?.[1];
if (r.status !== 0 || !speedsFile) fail('render.mjs speeds failed (above)');
process.stdout.write(r.stdout);
const S = JSON.parse(readFileSync(speedsFile, 'utf8')), { fps, speeds, F0 } = S;
const t0 = F0 / fps, t1 = (F0 + speeds.length) / fps;
const tOf = (k) => (F0 + k) / fps;

let freezes = null; // [{ from, to }] from the draft, or null: not asked
if (flags.has('--draft') && process.env.ALPHA === '1') {
  console.log('--   --draft skipped: ALPHA=1 makes a .mov or .webm with alpha, which the draft (an .mp4) cannot be; the speeds above are lossless and have the alpha in them');
} else if (flags.has('--draft')) {
  mkdirSync(scratchRoot, { recursive: true });
  scratch = mkdtempSync(join(scratchRoot, 'run-'));
  const draft = join(scratch, 'draft.mp4');
  r = spawnSync(process.execPath, [render, 'video', draft], { env: { ...env, PREVIEW: '1', CUT_TAG: `motioncheck-${process.pid}` }, stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.status !== 0) fail('the draft (PREVIEW=1 render.mjs video) failed (above)');
  const f = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', draft, '-vf', `freezedetect=n=${L.hold / 255}:d=0.5`, '-an', '-f', 'null', '-'], { encoding: 'utf8' });
  const out = f.stderr || '';
  freezes = [];
  for (const m of out.matchAll(/freeze_start: ([\d.]+)/g)) freezes.push({ from: Number(m[1]) + t0, to: null });
  const ends = [...out.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => Number(m[1]) + t0);
  freezes.forEach((q, i) => { q.to = ends[i] ?? t1; }); // a freeze to the last frame has no end
  rmSync(draft, { force: true });
}

// ---------------------------------------------------------------- planned
const cps = S.checkpoints || [];
const holdMax = Number(env.HOLD_MAX || S.holdMax || L.holdMax), pause = Number(env.PAUSE || S.pause || L.pause);
const declaredHolds = [...(S.holds || []), ...(S.blanks || [])].flatMap((h) => [[h.t0, h.t1, h.label || 'declared'], [h.t0 + S.duration, h.t1 + S.duration, h.label || 'declared']]); // and as the start comes round again after the end
const restTimes = cps.filter((c) => /settled|rest/i.test(c.label || '')).flatMap((c) => [c.t, c.t + S.duration]);
const moves = [
  ...(S.moves || []).map((m) => ({ a: m.t0, b: m.t1, label: m.label || 'declared' })),
  ...cps.filter((c) => /→|->/.test(c.label || '')).map((c) => ({ a: c.t - L.moveWindow, b: c.t + L.moveWindow, label: c.label, cut: c.cut || [c.t - L.moveWindow, c.t + L.moveWindow], near: c.cut ? 0.1 : 1, fade: /\(fade\)$/.test(c.label) })),
];

/** What of a hold [from, to] the page did not plan. A declared hold is planned whole, however long. What is left is a pause
 *  (up to `pause`), or planned when it is one continuous stretch of at most `holdMax` seconds that holds a "settled" checkpoint
 *  (within half a second of it): the limit is on the stretch itself, never an allowance taken off a longer hold. */
function unplanned(from, to) {
  let pieces = [[from, to]];
  for (const [a, b] of declaredHolds) pieces = pieces.flatMap(([x, y]) => (b <= x || a >= y ? [[x, y]] : [[x, Math.min(y, a)], [Math.max(x, b), y]].filter(([p, q]) => q > p)));
  const settled = (x, y) => restTimes.some((c) => c >= x - 0.5 && c <= y + 0.5);
  return pieces.filter(([x, y]) => y - x > pause + 1e-9 && !(settled(x, y) && y - x <= holdMax + 1e-9));
}
// holds by the speeds. Runs of still frames, which on a loop that the check covers whole join across the seam: a viewer
// sees the end's stillness and the start's as one hold (S.loop: PROMO_META.loop, anything but false)
const runs = [];
for (let k = 0; k < speeds.length;) {
  if (speeds[k] >= L.hold) { k++; continue; }
  let e = k; while (e < speeds.length && speeds[e] < L.hold) e++;
  runs.push([k, e]);
  k = e;
}
const wraps = S.loop !== false && F0 === 0 && F0 + speeds.length === Math.round(S.duration * fps) && runs.length > 1 && runs[0][0] === 0 && runs.at(-1)[1] === speeds.length;
if (wraps) { const first = runs.shift(); runs[runs.length - 1] = [runs.at(-1)[0], speeds.length + first[1]]; } // past the end: the start again
const holds = runs.filter(([k, e]) => (e - k) / fps >= L.holdMin - 1e-9).map(([k, e]) => ({ from: tOf(k), to: tOf(e), wraps: e > speeds.length }));
const judge = (list) => list.map((h) => ({ ...h, bad: unplanned(h.from, h.to) }));
const byS = judge(holds), byF = freezes && judge(freezes);

const peak = (a, b) => { let m = 0; for (let k = Math.max(0, Math.floor((a - t0) * fps)); k < Math.min(speeds.length, Math.ceil((b - t0) * fps)); k++) m = Math.max(m, speeds[k]); return m; };
const span = (a, b) => speeds.slice(Math.max(0, Math.round((a - t0) * fps)), Math.max(0, Math.round((b - t0) * fps)));
/** How far the picture goes over a fade [a, b]: its frames' speeds summed, less the backdrop's own, frame by frame: the
 *  slowest of the 0.4 s before it, the 0.4 s after (a scene's data may be arriving there) and its own slowest frame. */
function travel([a, b]) {
  const sides = [span(a - 0.4, a), span(b, b + 0.4)].filter((v) => v.length).map((v) => v.sort((x, y) => x - y)[v.length >> 1]);
  const over = span(a, b), own = Math.min(...sides, ...over);
  return over.reduce((sum, v) => sum + v - own, 0);
}
// a window the range cuts is judged only by a spike already in the part sampled: no spike there says nothing of the rest
const checked = moves.filter((m) => m.b > t0 && m.a < t1).map((m) => {
  const top = peak(m.a, m.b), total = m.fade ? travel(m.cut) : 0, moved = top >= L.spike || total >= L.fade;
  return { ...m, peak: top, total, moved, unmeasured: !moved && (m.a < t0 - 1e-9 || m.b > t1 + 1e-9) };
});

// ---------------------------------------------------------------- said
const secs = (x) => `${x.toFixed(2)} s`;
const level = ' .:-=+*#%@';
let line = '';
console.log(`motion, one character a quarter second from ${secs(t0)} (' .:-=+*#%@': mean speed 0.25 to 8 and beyond)`);
for (let a = t0; a < t1 - 1e-9; a += 0.25) {
  const part = span(a, a + 0.25);
  const mean = part.reduce((x, y) => x + y, 0) / Math.max(1, part.length);
  line += level[Math.max(0, Math.min(9, Math.round(Math.log2(Math.max(mean, 0.25) / 0.25) / Math.log2(32) * 9)))];
  if (line.length === 120) { console.log(`  ${line}`); line = ''; }
}
if (line) console.log(`  ${line}`);
let code = 0;
const say = (name, list, advisory = false) => {
  if (!list) return;
  const long = list.filter((h) => h.to - h.from > pause + 1e-9), short = list.length - long.length;
  console.log(`${long.some((h) => h.bad.length) ? (advisory ? 'warn' : '--  ') : 'ok  '} ${name}: ${list.length ? `${short} pause${short === 1 ? '' : 's'} of ${L.holdMin} to ${pause} s${long.length ? `, ${long.length} longer` : ''}` : `no hold of ${L.holdMin} s or more`}`);
  for (const h of long) {
    const bad = h.bad.length;
    if (bad && !advisory) code = 1;
    console.log(`${bad ? (advisory ? 'warn' : 'FAIL') : 'ok  '} ${name}: hold ${secs(h.from)} to ${secs(h.to)} (${(h.to - h.from).toFixed(2)} s${h.wraps ? ', across the loop\'s seam' : ''})${bad ? ` unplanned from ${h.bad.map(([x, y]) => `${secs(x)} to ${secs(y)}`).join(', ')}` : ' planned'}`);
  }
};
say('speeds', byS);
say('freezedetect (advisory)', byF, true);
for (const m of checked) {
  if (!m.moved && !m.unmeasured) code = 1;
  console.log(`${m.moved ? 'ok  ' : m.unmeasured ? '--  ' : 'FAIL'} move "${m.label}" ${secs(m.a)} to ${secs(m.b)}: ${m.peak >= L.spike ? `spike ${m.peak.toFixed(1)}` : m.moved ? `a fade that changes the picture by ${m.total.toFixed(1)} levels` : m.unmeasured ? `not measured: the range ${secs(t0)} to ${secs(t1)} cuts it, and no spike in the part seen (top speed ${m.peak.toFixed(2)})` : `top speed ${m.peak.toFixed(2)}, under ${L.spike}${m.fade ? `, and the picture changes by ${m.total.toFixed(1)} levels in all, under ${L.fade}` : ''}: nothing moves`}`);
}
if (!checked.length) console.log('--   no planned move to look for (PROMO_META.moves, or a timeline\'s cuts)');

// ---------------------------------------------------------------- nothing on stage
/** Runs in the page before its scripts: the look's and the timeline's own strokes are told from every other, which `bare` leaves out.
 *  `laid`: a backdrop was painted (a transparent look's paints nothing); `kept`: `under` painted something of its own. */
function watchStage() {
  const W = window.__stage = { on: [], bare: false, laid: false, kept: false };
  const staged = (fn, what) => function (...a) { W.on.push(what); try { return fn.apply(this, a); } finally { W.on.pop(); } };
  const onceSet = (name, then) => { let v; Object.defineProperty(window, name, { configurable: true, get: () => v, set: (x) => { v = x; if (x) then(x); } }); };
  onceSet('FX', (FX) => {
    for (const make of ['look', 'sequence']) {
      const made = FX[make];
      if (made) FX[make] = (...a) => { const LOOK = made(...a); for (const m of ['backdrop', 'finish']) if (LOOK[m]) LOOK[m] = staged(LOOK[m], m); return LOOK; };
    }
  });
  onceSet('FILM', (FILM) => { const lay = FILM.timeline; if (lay) FILM.timeline = (cfg) => lay({ ...cfg, under: cfg.under && staged(cfg.under, 'under') }); });
  for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D].filter(Boolean)) {
    for (const m of ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'drawImage', 'putImageData']) {
      const draw = C.prototype[m];
      C.prototype[m] = function (...a) { const by = W.on.at(-1); if (by === 'under') W.kept = true; if (by && by !== 'finish') W.laid = true; if (W.bare && !by) return undefined; return draw.apply(this, a); };
    }
  }
}
/** For each time, whether only the stage is on screen; null where no backdrop of the engine's is painted, or the canvas is not alone. */
const bareAt = (page, times) => page.evaluate(async ([times, hold]) => {
  const W = window.__stage, film = document.querySelector('canvas'), g = film.getContext('2d');
  const w = film.width >> 2, h = film.height >> 2;
  const own = W.own ||= Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
  const over = () => document.body.innerText.trim() || [...document.querySelectorAll('img, svg, video, iframe')].some((e) => e.getClientRects().length); // in the film, and not on its canvas
  const seen = () => { own.clearRect(0, 0, w, h); own.drawImage(film, 0, 0, w, h); return own.getImageData(0, 0, w, h).data; }; // never read from the film's own canvas
  const out = [];
  for (const t of times) {
    await window.seek(t, { loopcheck: true });
    if (over()) { out.push(null); continue; }
    const whole = seen(), set = CanvasRenderingContext2D.prototype.setTransform;
    // what the bare frame does not paint must show as such, never as the whole one still there
    g.save(); set.call(g, 1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.fillStyle = '#f0f'; g.fillRect(0, 0, film.width, film.height); g.restore();
    W.bare = true; W.laid = false;
    try { await window.seek(t, { loopcheck: true }); } finally { W.bare = false; }
    if (!W.laid) { out.push(null); continue; }
    const bare = seen();
    let sum = 0;
    for (let i = 0; i < whole.length; i += 4) sum += Math.abs(whole[i] - bare[i]) + Math.abs(whole[i + 1] - bare[i + 1]) + Math.abs(whole[i + 2] - bare[i + 2]);
    out.push(sum / (w * h * 3) < hold);
  }
  return out;
}, [times, L.hold]);
const browser = await launchChrome({ args: ['--allow-file-access-from-files'] }); // a film with a picture from disk: its pixels are read here
let empty = [], unlooked = null; // why the pass said nothing
try {
  const began = Date.now(), page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.addInitScript(watchStage);
  await page.goto(pathToFileURL(pageFile).href + (hash && '#' + hash));
  await page.evaluate(() => window.ready);
  const F1 = F0 + speeds.length, each = Math.max(1, Math.round(L.blankStep * fps)); // in frames: a stretch begins on its first bare one and ends on the first that is not
  const at = Array.from({ length: Math.ceil((F1 - F0) / each) }, (_, i) => F0 + i * each), bare = [], last = F1 - F0 - 1;
  if (last % each) at.push(F1 - 1); // the film's last frame, whatever the step
  const look = async (ks) => (await bareAt(page, ks.map((k) => at[k] / fps))).forEach((b, i) => { bare[ks[i]] = b; });
  // a stretch of L.blank holds `stride` of these moments in a row, so one in `stride` finds it; then outwards from each bare one, to one that is not
  const stride = Math.max(1, Math.floor(L.blank * fps / each));
  if (await page.evaluate(() => { const all = document.querySelectorAll('canvas'); return all.length !== 1 || !all[0].getContext('2d'); })) unlooked = 'the film is not one 2D canvas';
  else for (let more = [...at.keys()].filter((k) => k % stride === 0 || k === at.length - 1); more.length; more = [...at.keys()].filter((k) => bare[k] === undefined && (bare[k - 1] || bare[k + 1]))) await look(more);
  const seen = Object.values(bare), theirs = seen.filter((b) => b === null).length;
  if (!unlooked && theirs === seen.length) unlooked = 'no backdrop of the engine\'s is painted (the page has its own, or none), or the canvas is not alone on the page';
  if (!unlooked) {
    const kept = await page.evaluate(() => window.__stage.kept);
    const edge = async (k) => { // the first frame that is as at[k] is, and at[k - 1] is not
      let a = at[k - 1], b = at[k];
      while (b - a > 1) { const m = (a + b) >> 1; if (!!(await bareAt(page, [m / fps]))[0] === !!bare[k]) b = m; else a = m; }
      return b;
    };
    const settled = cps.filter((c) => /settled$/.test(c.label || '')), quoted = (c) => c && `"${c.label.replace(/ settled$/, '')}"`;
    for (let i = 0; i < at.length;) {
      if (!bare[i]) { i++; continue; }
      let e = i; while (bare[e]) e++;
      const from = (i ? await edge(i) : F0) / fps, to = (e < at.length ? await edge(e) : F1) / fps;
      if (to - from >= L.blank - 1e-9) {
        const beside = moves.find((m) => m.cut && from <= m.cut[1] + m.near && to >= m.cut[0] - m.near), said = (S.blanks || []).find((b) => b.t0 <= from + 0.05 && b.t1 >= to - 0.05);
        const a = quoted(settled.findLast((c) => c.t <= from)), b = quoted(settled.find((c) => c.t >= to));
        const why = said ? `planned: ${said.label || 'declared'}` : i === 0 && F0 === 0 ? 'the film opens on it' : e === at.length && F1 === Math.round(S.duration * fps) ? 'the film ends on it'
          : i === 0 || e === at.length ? 'not judged: the range cuts it' : beside ? `beside the cut "${beside.label}"` : null;
        empty.push({ from, to, where: a && b ? ` between ${a} and ${b}` : '', why });
      }
      i = e;
    }
    for (const q of empty) {
      if (!q.why) code = 1;
      console.log(`${q.why ? 'ok  ' : 'FAIL'} blank ${q.from.toFixed(2)}-${q.to.toFixed(2)} s${q.where} (${(q.to - q.from).toFixed(2)} s): ${q.why || `nothing on stage but the backdrop${kept ? ' (what `under` draws is part of it)' : ''}`}`);
    }
    console.log(`${empty.some((q) => !q.why) ? '--  ' : 'ok  '} blank stretches: ${empty.length || 'none'} of ${L.blank} s or more (${seen.length} moments looked at in ${((Date.now() - began) / 1000).toFixed(1)} s${theirs ? `; ${theirs} of them not judged: without a backdrop of the engine's, or the canvas not alone` : ''})`);
  }
  await page.close();
} catch (e) { unlooked = e.message.split('\n')[0]; } // the holds and the moves are measured all the same
if (unlooked) console.log(`--   blank stretches: not looked at (${unlooked})`);

// ---------------------------------------------------------------- drawn
if (!flags.has('--no-png')) {
  const out = resolve(pngAt || join(here, 'motion.png'));
  const data = { t0, t1, fps, speeds, holds: byS, freezes: byF || [], moves: checked, blanks: empty, hold: L.hold, cps };
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 420 } });
    await page.setContent('<canvas id=c width=1600 height=420></canvas><style>body{margin:0}</style>');
    await page.evaluate((D) => {
      const c = document.getElementById('c'), g = c.getContext('2d'), W = 1600, H = 420, L = 70, R = 20, T = 40, B = 60;
      const x = (t) => L + (t - D.t0) / (D.t1 - D.t0) * (W - L - R);
      const top = Math.max(8, Math.ceil(Math.max(...D.speeds)));
      const y = (v) => T + (H - T - B) * (1 - Math.sqrt(Math.min(v, top) / top)); // square root: a slow drift and a whip both show
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      g.font = '12px system-ui'; g.textBaseline = 'middle';
      for (const v of [0, 0.25, 1, 4, 16, 64, 255].filter((q) => q <= top)) { g.fillStyle = '#ddd'; g.fillRect(L, y(v), W - L - R, 1); g.fillStyle = '#666'; g.textAlign = 'right'; g.fillText(String(v), L - 6, y(v)); }
      const band = (a, b, col) => { g.fillStyle = col; g.fillRect(x(a), T, Math.max(1, x(b) - x(a)), H - T - B); };
      for (const h of D.holds) { band(h.from, h.to, 'rgba(120,120,120,0.16)'); for (const [a, b] of h.bad) band(a, b, 'rgba(220,40,40,0.28)'); }
      for (const q of D.blanks) band(q.from, q.to, q.why ? 'rgba(240,150,30,0.18)' : 'rgba(240,150,30,0.5)');
      for (const q of D.freezes) for (const [a, b] of q.bad) { g.fillStyle = 'rgba(220,40,40,0.9)'; g.fillRect(x(a), H - B + 30, Math.max(1, x(b) - x(a)), 5); }
      for (const m of D.moves) { g.fillStyle = m.moved ? 'rgba(40,160,80,0.22)' : 'rgba(220,40,40,0.3)'; g.fillRect(x(Math.max(m.a, D.t0)), T, Math.max(2, x(Math.min(m.b, D.t1)) - x(Math.max(m.a, D.t0))), H - T - B); }
      g.strokeStyle = '#2a62d9'; g.lineWidth = 1.4; g.beginPath();
      D.speeds.forEach((v, k) => { const px = x(D.t0 + k / D.fps); k ? g.lineTo(px, y(v)) : g.moveTo(px, y(v)); });
      g.stroke();
      g.strokeStyle = '#c33'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(L, y(D.hold)); g.lineTo(W - R, y(D.hold)); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#222'; g.textAlign = 'center'; g.textBaseline = 'top';
      const step = [0.5, 1, 2, 5, 10, 30, 60].find((s) => (D.t1 - D.t0) / s <= 24) || 120;
      for (let t = Math.ceil(D.t0 / step) * step; t <= D.t1 + 1e-9; t += step) { g.fillStyle = '#aaa'; g.fillRect(x(t), H - B, 1, 5); g.fillStyle = '#222'; g.fillText(`${+t.toFixed(2)} s`, x(t), H - B + 8); }
      g.save(); g.textAlign = 'left'; g.font = '11px system-ui';
      D.cps.filter((p) => p.t >= D.t0 && p.t <= D.t1).forEach((p, i) => { g.fillStyle = '#444'; g.fillRect(x(p.t), T - 8, 1, 8); if (p.label) { g.fillText(p.label.length > 22 ? p.label.slice(0, 21) + '…' : p.label, x(p.t) + 3, T - 24 + (i % 2) * 11); } });
      g.restore();
      g.fillStyle = '#222'; g.font = '13px system-ui'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.fillText('speed of each frame (mean level difference to the next, 0-255, square-root scale); dashed: a hold under ' + D.hold + '; grey: planned hold, red: unplanned; orange: only the backdrop on stage; green: a planned move that shows, red: one that does not', L, H - 8);
    }, data);
    mkdirSync(dirname(out), { recursive: true });
    await page.screenshot({ path: out });
    console.log(`graph → ${out}`);
  } finally { await browser.close(); }
} else await browser.close();
if (scratch) { rmSync(scratch, { recursive: true, force: true }); try { rmdirSync(scratchRoot); } catch { /* another run's folder is in it */ } }
const unseen = checked.filter((m) => m.unmeasured).length;
console.log(code ? 'the film holds where it did not plan to, a planned move does not move, or nothing is on stage between two scenes: see above (declare it in PROMO_META.holds or .blanks, or fix the motion)'
  : `${speeds.length} frames (${secs(t0)} to ${secs(t1)}): every hold planned, every planned move there${unlooked ? '' : ', no blank stretch'}${unseen ? ` (${unseen} cut by the range, not measured)` : ''}`);
process.exit(code);
