// Does the film move when it should, and only rest when it means to? Stills cannot say: a film can pass
// every still and hold the same picture for ten seconds.
//
//   node motioncheck.mjs [page#hash] [--draft] [--png <file> | --no-png]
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
// It prints the film's motion as one character a 0.25 s (' .:-=+*#%@', by mean speed, 0.25 up to 8 and
// beyond), the holds and the moves, and writes the graph as a PNG (default motion.png beside the page): the
// speed of every frame in blue, holds in red (unplanned) or grey (planned), checkpoints as ticks, planned moves
// in green where they spike and red where they do not.
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, rmdirSync } from 'node:fs';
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

const argv = process.argv.slice(2), flags = new Set(argv.filter((a) => a.startsWith('--') && a !== '--png'));
const pngAt = argv.indexOf('--png') >= 0 ? argv[argv.indexOf('--png') + 1] : null;
const target = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--png') || process.env.PAGE || 'promo.html';
const [file, hash = ''] = target.split('#');
const pageFile = resolve(file), here = dirname(pageFile);
const L = { hold: Number(process.env.HOLD || 0.05), holdMin: 0.5, spike: Number(process.env.SPIKE || 1), fade: 2, moveWindow: 0.25, holdMax: 3, pause: 1.5 };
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
const declaredHolds = (S.holds || []).flatMap((h) => [[h.t0, h.t1, h.label || 'declared'], [h.t0 + S.duration, h.t1 + S.duration, h.label || 'declared']]); // and as the start comes round again after the end
const restTimes = cps.filter((c) => /settled|rest/i.test(c.label || '')).flatMap((c) => [c.t, c.t + S.duration]);
const moves = [
  ...(S.moves || []).map((m) => ({ a: m.t0, b: m.t1, label: m.label || 'declared' })),
  ...cps.filter((c) => /→|->/.test(c.label || '')).map((c) => ({ a: c.t - L.moveWindow, b: c.t + L.moveWindow, label: c.label, cut: c.cut || [c.t - L.moveWindow, c.t + L.moveWindow], fade: /\(fade\)$/.test(c.label) })),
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

// ---------------------------------------------------------------- drawn
if (!flags.has('--no-png')) {
  const out = resolve(pngAt || join(here, 'motion.png'));
  const data = { t0, t1, fps, speeds, holds: byS, freezes: byF || [], moves: checked, hold: L.hold, cps };
  const browser = await launchChrome();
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
      g.fillText('speed of each frame (mean level difference to the next, 0-255, square-root scale); dashed: a hold under ' + D.hold + '; grey: planned hold, red: unplanned; green: a planned move that shows, red: one that does not', L, H - 8);
    }, data);
    mkdirSync(dirname(out), { recursive: true });
    await page.screenshot({ path: out });
    console.log(`graph → ${out}`);
  } finally { await browser.close(); }
}
if (scratch) { rmSync(scratch, { recursive: true, force: true }); try { rmdirSync(scratchRoot); } catch { /* another run's folder is in it */ } }
const unseen = checked.filter((m) => m.unmeasured).length;
console.log(code ? 'the film holds where it did not plan to, or a planned move does not move: see above (declare a hold in PROMO_META.holds, or fix the motion)'
  : `${speeds.length} frames (${secs(t0)} to ${secs(t1)}): every hold planned, every planned move a spike${unseen ? ` (${unseen} cut by the range, not measured)` : ''}`);
process.exit(code);
