// Renders a seek(t) page through the installed Chrome (playwright-core, channel 'chrome').
//
//   node render.mjs stills <outdir> t1 t2 …        one PNG per time, in seconds
//   node render.mjs sheet <outdir> [n]             stills at the page's checkpoints (PROMO_META.checkpoints,
//                                                  e.g. a timeline's: each scene settled, each transition
//                                                  half way), or n even times, and the busiest frame between each
//                                                  two of them (MOTION=0: without); writes labels.json for contact.mjs
//   node render.mjs looks <outdir> <t> [preset…]   frame t once per fx.js look preset, for choosing
//   node render.mjs loopcheck                      frame 0 against the last subframe and the last frame (PSNR must be
//                                                  inf): exit 1 when a page that loops does not close to the pixel, 2
//                                                  when nothing could be compared, 0 for a loop that closes and for a
//                                                  page that is not one (PROMO_META.loop = false)
//   node render.mjs seekcheck [n]                  frame k rendered cold (a page of its own) against frame k
//                                                  rendered right after frame k-1, at n frames (default 12: the
//                                                  checkpoints, then evenly spread): state carried between frames
//   node render.mjs speeds [out.json] [--moments]  how fast each frame moves (0-255), FROM/TO: what motioncheck.mjs
//                                                  and layoutcheck.mjs read (--moments: and the busiest frames between
//                                                  checkpoints, in the file). One pass a page: the result is kept in
//                                                  .speeds.noindex/<page>.json beside it, keyed on the page, its hash,
//                                                  the range, and the size and mtime of every script and file it loads
//                                                  (film.js, fx.js, type.js, parts.js, narration.js, beats.js…);
//                                                  sheet, layoutcheck and motioncheck reuse it while the key matches.
//                                                  FRESH=1 measures again (or delete that folder)
//   node render.mjs video <out> [workers]          SUB subframes per frame, blended with tmix
//   node render.mjs beats                          AUDIO=<track>: the page's beats against the track's (below);
//                                                  exit 0 only when beats were measured and land, 1 on a miss,
//                                                  2 when nothing was measured
//   node render.mjs --selftest                     a video's faults on a tiny page of its own (below, before the render):
//                                                  a crash retried, a stop, a range beside it, RESUME=1; exit 1 on a fail
//
// The page is ./promo.html unless PAGE=<path>, which may carry a hash: PAGE='release.html#square'.
// It must expose window.PROMO_META = { width, height, fps, duration, bpm?, loop?, chapters?, checkpoints?, inputs? },
// window.ready (a promise) and window.seek(t, opts). SUB (default 16) is the number of subframes per frame.
// Each subframe also gets a subpixel offset, opts.jitter = [dx, dy], on a stratified grid, which a
// page with film.js's STAGE applies to everything it draws: the blend that averages the subframes
// is then an antialias as well (text and rasters stop stepping in slow moves). JITTER=0 turns it off.
// A video's subframes also get opts.frame, the moment of the output frame they belong to (f / fps): what
// is a picture a frame (a rendered sequence: space.js) is picked by it, not by the subframe's own time,
// which a shutter that opens before the frame puts in the frame before for half of them.
// SHUTTER (or PROMO_META.shutter), in degrees, is how much of each frame's interval its subframes
// cover: 360 (the default) all of it, the smoothest blur; 180 a film camera's half, crisper moves
// with a cinema cadence; 0 one moment per frame, antialiased but without motion blur.
// SHUTTER_PHASE (or PROMO_META.shutterPhase), in degrees of a frame from -360 to 360, is when the
// shutter opens: 0 (the default) on the frame's own moment, so the blur trails forward from it;
// -SHUTTER/2 centres it on the frame (a 180 shutter at -90), so a move blurs as much before the
// moment as after; a moment before the film's first or past its last wraps in a loop and holds
// the end otherwise.
// A frame whose picture moves fast gets SUB_FAST subframes (default 48) instead of SUB: at 16, a
// fast push showed its 16 moments as copies about 12 px apart. Before the render, every frame is
// captured once at a quarter of its size and the mean difference to the next one (0-255) is its
// speed; above FAST (default 4), and on either side of such a frame, it is fast. SUB_FAST=0 turns
// it off. A resumed render keeps the fast frames it was planned with.
//
// video, the rest of the environment:
//   FROM, TO     seconds: render a range only — a chapter, a transition — and the output is that range; its
//                chunks are kept apart from the whole film's, so a stopped master's are still there for RESUME=1
//   PREVIEW=1    a draft: one subframe, no jitter, a fast encode at SCALE=0.5 — about 16x faster
//   SCALE=0.5    scale the output; the page still renders at its own size
//   CHUNK=5      seconds per chunk; the workers take chunks from one queue, so a slow chapter does not
//                hold up a worker that finished early
//   RESUME=1     reuse the chunks a stopped render left in .segments.noindex/, if the page, its scripts, the
//                files it loaded as it opened (pictures, fonts, stylesheets), what PROMO_META.inputs names
//                (files or folders beside the page that it loads later, while it seeks: a frame a step)
//                and these settings are unchanged (checked, refused otherwise)
//   KEEP=1       keep the chunks after a good encode: another format then costs an encode, not a render
//   AUDIO=<file> a track under the video, from AUDIO_AT=<s> into it, faded out over the last 0.6 s (a loop
//                rendered whole only over 3 ms at each end, so its sound goes round without a hole) and
//                brought to AUDIO_LUFS (default -14, where YouTube and the streaming services play music):
//                loudnorm in two passes on the stretch the film uses and nothing after it, linear (one gain:
//                the mix keeps its dynamics) whenever that gain leaves the true peak at or under -1.5 dBTP,
//                and said before the render when it does not (loudnorm then rides the level instead);
//                never raised by more than 12 dB (a quiet stretch stays quiet rather than pumping up its
//                noise floor), then the file is measured again and both printed.
//                AUDIO_TP=-1.5 is that true-peak ceiling in dBTP, aimed at BEFORE the AAC encode, which raises
//                peaks (measured on the file below). An override only: a platform's limit on the encoded file is
//                met by `deliver.mjs --for <target>`, which fixes its own copy of the audio and measures it.
//                AUDIO_NORM=0 keeps the track as it is. AUDIO=click muxes a metronome on the page's bpm, to
//                hear the cuts land (never normalized: it is a tool, not a soundtrack).
//                Before it renders, the track's beat is measured (beats.mjs, beside this file, on the whole
//                track) and the page's B(n) laid on it from AUDIO_AT: the tempo, whether the page's beats
//                land on the track's (within 35 ms), and the bpm and AUDIO_AT that make them land if they
//                do not. It never stops a render (a track that is not there does, before it starts);
//                `render.mjs beats` prints only that: exit 1 on a miss, and 2 when nothing was measured (no
//                AUDIO, no beats.mjs beside this file, a page with no B(n), a track with no beat), never 0
//                for a comparison that did not happen. The track is checked before the
//                render as well: a file without sound, or AUDIO_AT past its end, stops it there; a track
//                that ends before the film, or a second or more of silence in it, is said, and the
//                render goes on.
//   HEVC=1       an .mp4 as H.265 10-bit (tagged hvc1, so QuickTime and Safari play it) instead of H.264
//   CHROMA=444   an .mp4 as H.264 High 4:4:4 Predictive (yuv444p), or PROMO_META.chroma = 444: thin coloured text
//                and UI strokes keep the colour 4:2:0 averages away. Our capture is lossless, so only the last
//                conversion changes. A MASTER, not a deliverable: hardware decoders and the platforms' own players
//                refuse or re-encode 4:4:4 H.264 (AVFoundation and Chrome on an Apple Silicon Mac do play it:
//                README.md, "A 4:4:4 master").
//                .mp4 and H.264 only (HEVC=1 and the other formats are refused). The finished file's pixel
//                format is checked against it: yuv444p when asked, yuv420p otherwise.
//   ALPHA=1      a transparent background, for a film laid over other footage in an editor: the page
//                captured on a clear background (with fx.js's look 'transparent', #look=transparent, it
//                draws none), each chunk kept lossless with its alpha (FFV1, 16-bit RGBA) and its
//                subframes averaged on premultiplied colour (on straight colour a moving edge darkens),
//                into a .mov as ProRes 4444 or a .webm as VP9 with alpha; .mp4 and .gif have no alpha
//                and are refused. stills, sheet and looks take it too: PNGs with their alpha. Measured on
//                1 s of promo.html: laid over the page's own colour, every frame within 2 levels of the
//                opaque render of the same range (53.5 dB).
//   WORKERS=n    browsers rendering at once, a fixed count. Unset, a video render lets the chip's heat
//                choose: it starts on a third of the cores and adds a worker while the chip is 10 °C
//                under TEMP_MAX (one every 20 s), up to six in ten cores (6 on 10, 11 on 18), and takes
//                one away from 3 °C under it (one every 6 s); a worker taken away waits between frames,
//                and once no chunk is left to hand out every worker finishes its own. Without a
//                thermometer (Windows), and for the speeds pass, a third of the cores.
//   QOS=default  the macOS QoS class the whole render runs in, Chrome and ffmpeg included (children
//                inherit it): default (full speed: the governor holds the heat), utility (cooler and
//                slower), or background (much cooler, about a third of the speed on one thread). On
//                Linux and Windows anything but default lowers the priority. Without a governor (no
//                thermometer, as on Windows, or TEMP_MAX=0) the default is utility.
//   TEMP_MAX=80  the thermal governor: the chip's hottest die sensor is read every 2 s (scripts/
//                thermo.swift, compiled once, no sudo) and above this many °C every worker holds between
//                frames until it is 8 °C cooler: the safety net under the worker count above. 0 turns
//                both off. Without swiftc it falls back to macOS's own thermal state (fewer workers at
//                'fair', holds at 'serious'). README.md beside the skill has the measurements.
//   GL=software  draw WebGL (the shader looks and cuts, a 3D shot) with SwiftShader, Chrome's software
//                renderer, as a machine without a GPU does (a CI runner, a server): to see on a machine
//                with a GPU what such a machine renders. Unset, Chrome draws with what the system has. On
//                macOS that is the GPU already (ANGLE on Metal): with --ignore-gpu-blocklist
//                --use-angle=metal added, half a second of space.html and of reel.html's 3D scene rendered
//                to the same file, byte for byte, in the same time (37 s against 39 and 41; 49 against 46;
//                an M1 Max, Chrome 158), so render.mjs passes neither. What a subframe costs (seek and
//                capture, 1920x1080, a plain look, the same Mac), on the GPU and in software:
//                  promo.html   38 ms    343 ms   (in software its 2D canvas is drawn in software too)
//                  space.html   46 ms    163 ms   (the 3D layer is about 8 of the 46; the page is ready in
//                                                  0.14 s on the GPU, 2.8 s in software)
//                and the frames differ a little from the GPU's (PSNR 51 to 62 dB): render every part of
//                one film on one kind of machine. On CI's Linux and Windows runners, which have no GPU,
//                `stills` of one frame of space.html takes 5 to 10 s, Chrome's launch included. A page with
//                WebGL says what draws it, once: `webgl: ANGLE (Apple, ANGLE Metal Renderer: …)`.
// The extension of <out> picks the format: .mp4 (H.264 or HEVC), .mov (ProRes 422 HQ, for an editor),
// .webm (VP9, for the web), .gif (GIF_FPS=30, GIF_W=960, a palette per film). PROMO_META.chapters
// ([{ t, title }]) becomes chapter marks in an .mp4 or .mov, and a list to paste into a YouTube
// description is printed. Last, the finished file is probed against what was asked (its size, its
// frames, its length, its BT.709 tags, its sound), and a file that does not match fails the render,
// chunks kept.
// Three more guards. A page that loses a WebGL context (Chrome keeps 16 a page and drops the oldest,
// which then draws nothing) fails the capture that would have shown it, a video's chunk unkept.
// A video's chunk that fails (a capture Chrome could not take, a page that crashed, that lost a WebGL
// context or came out at another size) is done again on a fresh browser, up to 3 times, from the second
// time with one worker fewer; each time the log names the worker, the frame, the error, and the state of
// the page, its GPU process and the memory. A chunk that fails a fourth time stops the render, naming its
// frame, the finished chunks kept for RESUME=1; so does the page's own error (a seek that threw, its GPU fine), at once.
// CRASH_AT=f[:n] checks this: it crashes the page's renderer as frame f starts, its first n times (1).
// And each cut (a page and its hash) keeps its chunks in .segments.noindex/<cut>/: a square cut after the
// master leaves the master's kept chunks alone, and so does a range (FROM/TO short of the whole film,
// which its frames name: what is run beside a stopped master); a second render of the same cut while
// one runs stops at once (its fresh start would delete the first one's chunks).
import { chromium } from 'playwright-core';
import { spawn, spawnSync, execFile } from 'node:child_process';
import { constants as osc, cpus, freemem, homedir, setPriority, tmpdir, totalmem } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { constants as fsc, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';

const [PAGE_FILE, PAGE_HASH = ''] = (process.env.PAGE || 'promo.html').split('#');
const PAGE = resolve(PAGE_FILE);
const HERE = dirname(PAGE);
const PREVIEW = process.env.PREVIEW === '1', ALPHA = process.env.ALPHA === '1';
const SUB = PREVIEW ? 1 : Number(process.env.SUB || 16);
// The subframes' subpixel offsets. SUB = k*k: a k x k grid in a Latin-square order, so each run of
// k subframes covers every row and column (a time slice of a moving object is still stratified);
// any other SUB: the R2 low-discrepancy sequence. Offsets are in pixels, within [-0.5, 0.5).
function makeJitter(n) {
  const k = Math.round(Math.sqrt(n));
  if (k * k === n) {
    const perm = k === 4 ? [0, 2, 1, 3] : Array.from({ length: k }, (_, i) => i);
    return Array.from({ length: n }, (_, s) => {
      const a = Math.floor(s / k), b = s % k;
      return [(perm[b] + 0.5) / k - 0.5, ((a + b) % k + 0.5) / k - 0.5];
    });
  }
  const g = 1.32471795724474602596, a1 = 1 / g, a2 = 1 / (g * g);
  return Array.from({ length: n }, (_, s) => [((0.5 + a1 * s) % 1) - 0.5, ((0.5 + a2 * s) % 1) - 0.5]);
}
const JITTER = SUB > 1 && process.env.JITTER !== '0' ? makeJitter(SUB) : null;
// the fast frames' count; SUB_FAST=0 (or not above SUB) turns it off, and a draft never has it
const SUB_FAST = PREVIEW ? 0 : Number(process.env.SUB_FAST || 48), FAST = Number(process.env.FAST || 4);
const ADAPT = SUB > 1 && SUB_FAST > SUB;
// a fast frame's offsets: a multiple of SUB repeats SUB's grid, so it antialiases like the frames
// beside it, and each SUB-long run of its subframes (a slice of its interval) is a whole grid
const jitterFor = (n) => (!JITTER ? null : n % SUB ? makeJitter(n) : Array.from({ length: n }, (_, s) => JITTER[s % SUB]));
const [mode, ...args] = process.argv.slice(2);

// ---------------------------------------------------------------- heat
// A video render re-runs itself inside a macOS QoS class, so Chrome and ffmpeg inherit it. On Linux
// and Windows it lowers its own priority instead (below normal), which they inherit the same way.
// Full speed only under the governor: without one (no thermometer, as on Windows; TEMP_MAX=0) the cooler class
const governed = () => Number(process.env.TEMP_MAX ?? 80) > 0 && !!thermometer();
const QOS = process.env.QOS || (mode !== 'video' || governed() ? 'default' : 'utility');
if (mode === 'video' && process.platform === 'darwin' && QOS !== 'default' && !process.env.FILM_QOS) {
  const r = spawnSync('taskpolicy', ['-c', QOS, process.execPath, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, FILM_QOS: QOS } });
  process.exit(r.status ?? 1);
}
if (mode === 'video' && process.platform !== 'darwin' && QOS !== 'default') {
  try { setPriority(0, osc.priority.PRIORITY_BELOW_NORMAL); } catch { /* not allowed here: the render runs at normal priority */ }
}
const QOS_LABEL = process.platform === 'darwin' ? `QoS ${process.env.FILM_QOS || 'default'}` : `${mode === 'video' && QOS !== 'default' ? 'below-normal' : 'normal'} priority`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** A reader for the chip's temperature in °C, or for macOS's thermal state (0-3) as a fallback,
 *  or null. The Swift helper is compiled once per version of its source. On Linux, the hottest CPU
 *  sensor (hwmon's coretemp, k10temp…, else a CPU thermal zone); on Windows none: no governor. */
function thermometer() {
  if (process.platform === 'linux') return linuxThermometer();
  if (process.platform !== 'darwin') return null;
  const src = join(dirname(fileURLToPath(import.meta.url)), 'thermo.swift');
  if (existsSync(src)) {
    const dir = join(homedir(), 'Library', 'Caches', 'film-render');
    const bin = join(dir, 'thermo-' + createHash('sha1').update(readFileSync(src)).digest('hex').slice(0, 10));
    if (!existsSync(bin)) {
      console.log('heat: compiling the thermometer, once (scripts/thermo.swift)');
      mkdirSync(dir, { recursive: true }); spawnSync('swiftc', ['-O', src, '-o', bin], { stdio: 'ignore' });
    }
    if (existsSync(bin)) {
      return { unit: '°C', read: () => new Promise((res) => execFile(bin, (e, out) => res(e ? null : Number((out.match(/max ([\d.]+)/) || [])[1]) || null))) };
    }
  }
  const js = 'ObjC.import("Foundation"); $.NSProcessInfo.processInfo.thermalState';
  return { unit: 'state', read: () => new Promise((res) => execFile('osascript', ['-l', 'JavaScript', '-e', js], (e, out) => res(e ? null : Number(out)))) };
}
function linuxThermometer() {
  const ls = (d) => { try { return readdirSync(d); } catch { return []; } };
  const text = (f) => { try { return readFileSync(f, 'utf8').trim(); } catch { return ''; } };
  let files = ls('/sys/class/hwmon').map((h) => join('/sys/class/hwmon', h))
    .filter((d) => /^(coretemp|k10temp|zenpower|cpu_thermal|cpu-thermal|soc_thermal)$/.test(text(join(d, 'name'))))
    .flatMap((d) => ls(d).filter((f) => /^temp\d+_input$/.test(f)).map((f) => join(d, f)));
  if (!files.length) {
    files = ls('/sys/class/thermal').filter((z) => z.startsWith('thermal_zone')).map((z) => join('/sys/class/thermal', z))
      .filter((d) => /x86_pkg_temp|cpu|soc/i.test(text(join(d, 'type')))).map((d) => join(d, 'temp'));
  }
  if (!files.length) return null;
  return { unit: '°C', read: async () => { const t = files.map((f) => Number(text(f)) / 1000).filter((x) => x > 0 && x < 150); return t.length ? Math.max(...t) : null; } };
}
/** The thermal governor: `heat.hot` is true while the chip is above TEMP_MAX (every worker holds between frames
 *  until it is 8 degrees cooler); `heat.stop()` ends it. The first `heat.active` of `heat.most` workers may
 *  render: `workers` of them, or, given a `most` and with a thermometer, as many as the chip's heat allows
 *  between 1 and `most`, from `workers` (on four cores both are 2: it can still shed one). Says what it found,
 *  with the worker count. */
async function startHeat(workers, most = null) {
  const TMAX = Number(process.env.TEMP_MAX ?? 80), thermo = TMAX > 0 ? thermometer() : null, adapt = !!thermo && most != null;
  const heat = { hot: false, now: null, peak: null, held: 0, since: 0, unit: thermo?.unit, stop() {}, // stop: only a running governor has one
    adapt, most: adapt ? most : workers, active: workers, fewest: workers, busiest: workers, cap: Infinity,
    // One worker fewer than render now (a chunk that failed again), for the rest of the render whatever the heat: the
    // ceiling comes down to it, so the governor adds none back, and `cap` holds it once no chunk is left to hand out,
    // when the workers the count does not cover would otherwise all finish their own at once. At one it stays one.
    // [before, after], or null when one already rendered
    shed() {
      const was = Math.min(heat.active, heat.cap), now = Math.max(1, was - 1);
      heat.cap = heat.most = heat.active = now; heat.fewest = Math.min(heat.fewest, now);
      return now < was ? [was, now] : null;
    } };
  if (thermo) {
    // the hold's ceiling and release, and inside them the count's band: one more well under the ceiling, one less as it nears it
    const [limit, back, cool, warm] = thermo.unit === '°C' ? [TMAX, TMAX - 8, TMAX - 10, TMAX - 3] : [2, 1, 0, 1];
    let changed = Date.now();
    const count = (v, d) => {
      heat.active += d; changed = Date.now();
      heat.fewest = Math.min(heat.fewest, heat.active); heat.busiest = Math.max(heat.busiest, heat.active);
      console.log(`heat: ${v} ${thermo.unit}, ${heat.active} worker${heat.active === 1 ? '' : 's'}`);
    };
    const tick = async () => {
      const v = await thermo.read();
      if (v == null) return;
      heat.now = v; heat.peak = Math.max(heat.peak ?? v, v);
      if (!heat.hot && v >= limit) { heat.hot = true; heat.since = Date.now(); console.log(`heat: ${v} ${thermo.unit} >= ${limit}, workers holding`); }
      else if (heat.hot && v <= back) { heat.hot = false; heat.held += Date.now() - heat.since; console.log(`heat: ${v} ${thermo.unit}, resuming`); }
      if (!heat.adapt) return;
      const since = Date.now() - changed;
      if (v >= warm && heat.active > 1 && since >= 6000) count(v, -1);
      else if (v <= cool && heat.active < heat.most && since >= 20000) count(v, +1);
    };
    await tick();
    const governor = setInterval(tick, 2000).unref(); // unref: a render that throws still exits
    heat.stop = () => { clearInterval(governor); if (heat.hot) heat.held += Date.now() - heat.since; };
    const who = !adapt ? `${workers} workers` : `${workers < most ? `${workers} to ` : 'up to '}${most} workers by the chip's heat`;
    console.log(`${who}, ${QOS_LABEL}, governor at ${limit} ${thermo.unit}${heat.now != null ? ` (now ${heat.now})` : ''}`);
  } else console.log(`${workers} workers, ${QOS_LABEL}, no thermal governor${TMAX > 0 ? ' (no thermometer here)' : ''}`);
  return heat;
}
const workersDefault = () => Math.max(2, Math.round(cpus().length / 3));
const workersMost = () => Math.max(workersDefault(), Math.round(cpus().length * 0.6)); // the ceiling of the count the heat chooses
/** The moments in motion. A still at each checkpoint shows the film at rest; what crosses what happens between
 *  them. Between each two checkpoints (and the film's ends) two frames, by the speeds above (frame k of the range
 *  from F0: its time is (F0 + k) / fps): the one that moves fastest, and the last one still moving at half that
 *  speed. A spring is fastest early and arrives slowly, and a shape converging onto another meets it on the way
 *  in: the first frame alone shows the move, the second shows what it lands on. Neither counts when the peak is
 *  not a move (under MOVE, default 1), nor within 0.15 s of a checkpoint (which shows it already) or 0.1 s of each
 *  other. The page declares nothing. */
function motionMoments(speeds, F0, fps, times, dur, labels = []) {
  const MOVE = Number(process.env.MOVE || 1), NEAR = 0.15;
  const marks = times.map((t, i) => [t, labels[i] || '']).sort((a, b) => a[0] - b[0]);
  const edges = [[0, 'the start'], ...marks, [dur, 'the end']];
  const out = [];
  for (let i = 0; i + 1 < edges.length; i++) {
    const inside = [];
    for (let k = 0; k < speeds.length; k++) {
      const t = (F0 + k) / fps;
      if (t > edges[i][0] + NEAR && t < edges[i + 1][0] - NEAR) inside.push([k, t]);
    }
    if (!inside.length) continue;
    const [pk, pt] = inside.reduce((a, b) => (speeds[b[0]] > speeds[a[0]] ? b : a));
    if (speeds[pk] < MOVE) continue;
    const span = `${edges[i][1] || 'rest'} → ${edges[i + 1][1] || 'rest'}`;
    out.push({ t: +pt.toFixed(3), speed: speeds[pk], label: `in motion, speed ${speeds[pk].toFixed(1)}, ${span}` });
    const late = inside.filter(([k, t]) => t > pt && speeds[k] >= speeds[pk] / 2).at(-1);
    if (late && late[1] - pt >= 0.1) out.push({ t: +late[1].toFixed(3), speed: speeds[late[0]], label: `slowing, speed ${speeds[late[0]].toFixed(1)}, ${span}` });
  }
  return out;
}
/** PSNR of two PNG files, ffmpeg's own word for it: 'inf' when they are the same, else the dB. An answer ffmpeg did not give is an
 *  error, never a pass. A transparent capture is compared with its alpha plane too (gbrap), or a carried opacity goes unseen. */
const psnrOf = async (a, b) => {
  const fmt = ALPHA ? 'gbrap' : 'gbrp';
  const out = await ffmpeg(['-hide_banner', '-i', a, '-i', b, '-filter_complex', `[0]format=${fmt}[a];[1]format=${fmt}[b];[a][b]psnr`, '-f', 'null', '-'],
    { stdio: ['ignore', 'ignore', 'pipe'], anyExit: true });
  const m = /average:(inf|\d+(?:\.\d+)?)/.exec(out);
  if (!m) throw new Error(`ffmpeg gave no PSNR for ${a} and ${b}: ${out.trim().split('\n').slice(-2).join(' ')}`);
  return m[1];
};
const url = (extra) => {
  const h = [PAGE_HASH, extra].filter(Boolean).join('&');
  return pathToFileURL(PAGE).href + (h ? '#' + h : ''); // 'file://' + a Windows path is no address
};

const CDP = new WeakMap();
// Now and then, on a busy machine, a browser captured its page at its window's own size instead of
// the viewport asked for: 1920x993 (a 1080-high screen less the browser's bars), while the page
// itself said 1920x1080. The encode scaled those frames back up, a shade softer, and the render did
// not repeat. A PNG's size is in its header (IHDR), so a capture is checked once the page
// is ready, and the viewport set again; the reference frame and the subframes are checked later.
const pngSize = (buf) => [buf.readUInt32BE(16), buf.readUInt32BE(20)];
// Chrome keeps 16 WebGL contexts a page and, past that, loses the oldest, which draws nothing from
// then on: no exception, only a console warning. promo.html with 16 more contexts lost its card's
// (PSNR 11.8 dB against the right still) and the stills came out without it, exit 0. Every WebGL
// context the page makes is noted before its scripts run, and every capture checks them first.
function watchGL() {
  const refs = [], known = new WeakSet();
  for (const C of [HTMLCanvasElement, OffscreenCanvas]) {
    const get = C.prototype.getContext;
    C.prototype.getContext = function (type, ...rest) {
      const ctx = get.call(this, type, ...rest);
      if (ctx && /webgl/.test(type) && !known.has(ctx)) { known.add(ctx); refs.push(new WeakRef(ctx)); }
      return ctx;
    };
  }
  // [lost, all] among the contexts still alive: held weakly, so one the page lets go can still be freed
  window.__filmGL = () => { const live = refs.map((r) => r.deref()).filter(Boolean); return [live.filter((g) => g.isContextLost()).length, live.length]; };
}
function assertGL([lost, all]) {
  if (lost) throw new Error(`the page lost ${lost} of its ${all} WebGL contexts, and a lost one draws nothing, with no error: Chrome keeps 16 a page and drops the oldest past that. Each fx.js WebGL base (mesh, flow, blobs, aurora…) is one, and so is each canvas the page draws with WebGL: use fewer in one page, or a 2D base for some looks`);
}
/** Every file at a path, itself or all under it, sorted: a folder's order on disk is not a film's.
 *  Links are followed, and a linked folder is walked under its own name: `current -> a` pointed at
 *  `b` is other frames at the same paths, so it must count as itself, not as a folder already seen.
 *  Only a link back to a folder it sits in is not walked (it has no end); a link to nothing stops it. */
function filesUnder(at, above = []) {
  let st; try { st = statSync(at); } catch { throw new Error(`PROMO_META.inputs: ${at} is a link to nothing`); }
  if (!st.isDirectory()) return st.isFile() ? [at] : [];
  const real = realpathSync(at);
  if (above.includes(real)) return [];
  return readdirSync(at).filter((n) => !n.startsWith('.')).sort().flatMap((n) => filesUnder(join(at, n), [...above, real]));
}
// The local files a page asked for and got: what the chunk key hashes beside the page and its scripts.
const LOADED = new Set();
async function openPage(browser, meta, extraHash) {
  const w = meta?.width || 1920, h = meta?.height || 1080;
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  page.on('requestfinished', (r) => { try { if (r.url().startsWith('file:')) LOADED.add(fileURLToPath(r.url().split('#')[0].split('?')[0])); } catch { /* a file: URL that names no path */ } });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  const said = new Set(); // WebGL warnings once each: Chrome repeats some on every draw
  page.on('console', (m) => {
    if (m.type() === 'error') console.error('console:', m.text());
    else if (m.type() === 'warning' && /webgl/i.test(m.text()) && !said.has(m.text())) { said.add(m.text()); console.error('console:', m.text()); }
  });
  await page.addInitScript(watchGL);
  CDP.set(page, await page.context().newCDPSession(page));
  // ALPHA: what the canvas leaves clear stays clear in the capture, the page's own background too
  if (ALPHA) await CDP.get(page).send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (let i = 1; i <= 3; i++) {
    await page.goto(url(extraHash));
    if (ALPHA) await page.addStyleTag({ content: 'html,body{background:transparent!important}' });
    await page.evaluate(() => window.ready);
    const { data } = await CDP.get(page).send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
    const [pw, ph] = pngSize(Buffer.from(data, 'base64'));
    if (pw === w && ph === h) break;
    console.log(`a page captured at ${pw}x${ph}, not ${w}x${h}: ${i < 3 ? 'setting its viewport again' : 'left to the checks after it'}`);
    if (i < 3) await page.setViewportSize({ width: w, height: h });
  }
  return page;
}
// A lossless PNG like page.screenshot's, pixel for pixel (measured), but encoded for speed: a frame
// with grain is 2-3 MB of noise, which the default encoder took ~220 ms over, against ~60 ms.
// clip: CDP's, for a smaller picture (opts go to seek). The seek and the WebGL check are one round
// trip, so a context the seek pushed out (a look made on its first frame) stops it before the capture.
// A seek that fails is marked (e.seek): a video tells the page's own error from a browser's fault by it.
const shot = async (page, t, opts = {}, clip) => {
  assertGL(await page.evaluate(async ([tt, o]) => { await window.seek(tt, o); return window.__filmGL(); }, [t, opts]).catch((e) => { e.seek = true; throw e; }));
  const { data } = await CDP.get(page).send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, ...(clip && { clip }) });
  return Buffer.from(data, 'base64');
};
// What a video logs when a chunk fails, to see a pattern: whether the page still answers, its WebGL, the
// browser's GPU process (its pid at launch against now: gone, or started again), and the machine's free memory.
// Each question gets 3 s: a browser that has hung must not hold the retry up. (The timer is cleared: one left
// running kept a finished render from exiting until it fired.)
const within = (p, ms = 3000) => {
  let timer;
  return Promise.race([p, new Promise((r) => { timer = setTimeout(r, ms, null); })]).catch(() => null).finally(() => clearTimeout(timer));
};
const answers = async (page) => (await within(page.evaluate(() => true))) === true;
const gpuOf = async (browser) => {
  const s = await within(browser.newBrowserCDPSession());
  const info = s && await within(s.send('SystemInfo.getProcessInfo'));
  s?.detach().catch(() => {});
  return info ? info.processInfo.find((p) => p.type === 'GPU')?.id ?? 0 : null; // 0: none, null: not known
};
// (on a Mac os.freemem() counts only the pages nobody holds, a few per cent of a machine at rest: memory_pressure's
// figure is the one to read; on Linux Node's own is MemAvailable)
function memoryFree() {
  if (process.platform !== 'darwin') return Math.round(100 * freemem() / totalmem());
  return Number(/free percentage: (\d+)%/.exec(spawnSync('memory_pressure', ['-Q'], { encoding: 'utf8', timeout: 3000 }).stdout || '')?.[1]) || null;
}
// a write to ffmpeg's stdin that waits when the pipe is full
const feed = (ff, buf) => ff.stdin.write(buf) || new Promise((r) => ff.stdin.once('drain', r));
const ffmpeg = (argv, opts = {}) => new Promise((res, rej) => {
  const ff = spawn('ffmpeg', argv, { stdio: opts.stdio || ['ignore', 'inherit', 'inherit'] });
  if (opts.onSpawn) opts.onSpawn(ff);
  let err = '';
  if (ff.stderr) ff.stderr.on('data', (d) => (err += d));
  ff.on('close', (c) => (c === 0 || opts.anyExit ? res(err) : rej(new Error('ffmpeg exited ' + c))));
});
// One render of a cut at a time. Each cut (a page and its hash) keeps its chunks in its own folder,
// so a square cut rendered after the master leaves the master's kept chunks alone; two renders of
// the same cut at once would share that folder, and the second one's fresh start would delete the
// first one's chunks. The lock is the kernel's: macOS's open(2) takes O_EXLOCK, a lock held while the
// process lives and gone with it however it ends, so a killed render leaves nothing to take over and
// no two renders can both think they hold it. The file stays: unlinked at exit, a render that had
// looked it up just before could lock the old file while another made and locked a new one.
// Elsewhere the file holds the render's pid, made only if it is not there (wx): a file whose process
// is gone is taken over, and the render removes its own at exit.
const O_EXLOCK = 0x20; // <sys/fcntl.h>: open(2) is given the flags as they are, Node only lacks the name
function lockCut(file, cut) {
  const busy = () => new Error(`another render of ${cut} is running, and this one would delete its chunks: wait for it to finish`);
  if (process.platform === 'darwin') {
    // never closed: the lock lasts as long as the process
    try { openSync(file, fsc.O_RDWR | fsc.O_CREAT | fsc.O_NONBLOCK | O_EXLOCK); } catch (e) { throw e.code === 'EAGAIN' ? busy() : e; }
    return;
  }
  // a pid is the holder only while it lives and is not this process's own: a container starts every
  // render with the same pid, and a lock left by a render stopped with Ctrl-C would otherwise hold forever
  const alive = (pid) => { if (pid === process.pid) return false; try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  const mine = () => { try { if (readFileSync(file, 'utf8') === String(process.pid)) unlinkSync(file); } catch { /* gone */ } };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      writeFileSync(file, String(process.pid), { flag: 'wx' });
      process.on('exit', mine);
      for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => { mine(); process.exit(sig === 'SIGINT' ? 130 : 143); });
      return;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let pid = 0; try { pid = Number(readFileSync(file, 'utf8')); } catch { /* removed meanwhile */ }
      if (!pid) { const t = Date.now() + 300; while (Date.now() < t); try { pid = Number(readFileSync(file, 'utf8')); } catch { /* gone */ } } // made, not yet written
      if (pid && alive(pid)) throw new Error(`${busy().message} (process ${pid} holds ${file}; if no render is running, delete that file)`);
      try { unlinkSync(file); } catch { /* another render took it over first: the next attempt says so */ }
    }
  }
  throw busy();
}
// How fast each frame moves, from F0: the mean difference to the next one (0-255). Each frame is captured once at a quarter of its
// size, without jitter or grain, on `pages` pages of the first browser at once, and ffmpeg gives
// the mean absolute difference (0-255) between it and the next frame, taken per colour channel and weighted to luma
// afterwards (a red that turns a green of the same brightness is a change; on grey it is the plain difference): the speed across the interval
// its subframes span. Measured on reel.html against 16 and 48 subframes (no jitter, no grain,
// lossless): the two part below 52 dB PSNR from a speed of about 6, and agree to 61-68 dB under 2.
async function frameSpeeds(browser, meta, F0, F1, pages, heat) {
  const n = F1 - F0, per = Math.ceil(n / pages), clip = { x: 0, y: 0, width: meta.width, height: meta.height, scale: 0.25 };
  const parts = await Promise.all(Array.from({ length: Math.ceil(n / per) }, async (_, i) => {
    const a = F0 + i * per, b = Math.min(F1, a + per);
    const page = await openPage(browser, meta);
    let ff, out = '';
    // opaque: the colour difference, as luma. A transparent capture (ALPHA=1) takes the larger of that and the alpha's own
    // difference: black fading in over nothing changes only its alpha
    const graph = ALPHA ? 'format=gbrap,tblend=all_mode=difference,split[d][e];[d]format=gray[c];[e]alphaextract[al];[c][al]blend=all_mode=lighten,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-'
      : 'format=gbrp,tblend=all_mode=difference,format=gray,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-';
    // -reinit_filter 0: a transparent capture's PNGs are not all one pixel format (an empty frame is smaller), and ffmpeg
    // would restart the graph at each change and drop a frame's difference
    const closed = ffmpeg(['-v', 'error', ...(ALPHA ? ['-reinit_filter', '0'] : []), '-f', 'image2pipe', '-i', '-', ...(ALPHA ? ['-filter_complex'] : ['-vf']), graph, '-f', 'null', '-'],
    { stdio: ['pipe', 'pipe', 'inherit'], onSpawn: (p) => { ff = p; p.stdout.on('data', (d) => (out += d)); } });
    try {
      for (let f = a; f <= b; f++) { // b as well: the last frame's interval ends on it
        while (heat.hot) await sleep(500);
        await feed(ff, await shot(page, f / meta.fps, { loopcheck: true }, clip));
      }
    } catch (e) { // a capture that failed (a lost WebGL context): ffmpeg goes quietly, not with a pipe it calls broken
      ff.kill('SIGKILL'); closed.catch(() => {}); throw e;
    }
    ff.stdin.end(); await closed; await page.close();
    return [...out.matchAll(/YAVG=([\d.]+(?:e[-+]?\d+)?)/g)].map((m) => Number(m[1])); // 7.71605e-06: one pixel, one level
  }));
  const v = parts.flat();
  if (v.length !== n) throw new Error(`measuring how fast the frames move: ${v.length} speeds for ${n} frames`);
  return v;
}
// Which of them are fast: above FAST, or beside a frame that is (a move starts and stops between two captures)
async function fastFrames(browser, meta, F0, F1, pages, heat) {
  const v = await frameSpeeds(browser, meta, F0, F1, pages, heat);
  return v.map((x, i) => +(x > FAST || v[i - 1] > FAST || v[i + 1] > FAST)).join('');
}
// a soundtrack's loudness: loudnorm's first pass on the stretch the film uses, and the second pass's
// filter built from it (linear: one gain for the whole track, unless the true peak would pass AUDIO_TP)
const LUFS = Number(process.env.AUDIO_LUFS || -14), TP = Number(process.env.AUDIO_TP || -1.5); // TP: the true peak aimed at before the AAC encode, which raises it
// silencedetect rides in the same decode: the stretches under -60 dB for a second or more, in the
// film's seconds (an input -ss starts the clock at 0). One still silent at the end runs to len.
// src ends the input where the film ends (an input -t): under an output -t loudnorm read on past it
// and counted what it read, so five quiet seconds of a louder track measured -21 LUFS for -55, and
// sound the film does not have set its gain.
async function measureLoudness(src, len) {
  const r = await ffmpeg(['-hide_banner', '-nostats', ...src, '-vn',
    '-af', `silencedetect=n=-60dB:d=1,loudnorm=I=${LUFS}:TP=${TP}:LRA=11:print_format=json`, '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] });
  // the events are paired first, then held to the film, so an interval never ends past it
  const pairs = [];
  for (const [, k, v] of r.matchAll(/silence_(start|end): (-?[\d.]+(?:e[-+]?\d+)?)/g)) {
    if (k === 'start') pairs.push([Number(v), Infinity]); else if (pairs.at(-1)?.[1] === Infinity) pairs.at(-1)[1] = Number(v);
  }
  const silent = pairs.map(([a, b]) => [Math.max(0, a), Math.min(len, b)]).filter(([a, b]) => b > a);
  return { m: JSON.parse((r.match(/\{[^{}]*"input_i"[^{}]*\}/) || ['null'])[0]), silent };
}
const signed = (dB) => `${dB >= 0 ? '+' : ''}${dB.toFixed(1)} dB`;
function loudnessFilter(m) {
  if (!m || !Number.isFinite(Number(m.input_i))) return null; // silence, which audioCheck has said
  // at most +12 dB: a test sine at -56 LUFS came out at -14.5, its hiss raised 41 dB with it. A capped
  // target invalidates the first pass's offset, which was computed for LUFS, so it is dropped.
  const target = Math.min(LUFS, Number(m.input_i) + 12), capped = target < LUFS;
  if (capped) console.log(`audio: ${m.input_i} LUFS is quiet: raised 12 dB, to ${target.toFixed(1)}, not to ${LUFS}`);
  // linear=true is a wish: loudnorm leaves it, and rides the level, when the range it is asked for is
  // under the measured one, or when the measured one is 0 (what a stretch of a few seconds gives), with
  // peak to spare either way (measured, FFmpeg 9.0.2: a 20 LU track at LRA=11 came out at 16.4 LU). So
  // it is asked for the range the track has, and told of one that is not 0. What is left is the peak:
  // one gain that would pass the true-peak ceiling (AUDIO_TP, -1.5) is not applied, and that is said here, before the render. With
  // 3 s of sound or more loudnorm rides the level instead. With less it reaches the end inside its
  // first buffer and has nothing to ride: it gives the one gain the peak allows and stops short of the
  // target (measured: 2 s at -25.8 LUFS, true peak -3.9, came out at -23.4 for -16).
  const lra = Number(m.input_lra) || 0, gain = target - Number(m.input_i), peak = Number(m.input_tp) + gain;
  const fits = !(peak > TP), held = !fits && m.seconds < 3, applied = fits ? gain : held ? TP - Number(m.input_tp) : null;
  if (!fits) console.log(`audio: ${signed(gain)} to reach ${target.toFixed(1)} LUFS would put the true peak at ${peak.toFixed(1)} dBTP, over ${TP}: ${held
    ? `one gain of ${signed(applied)}, all the peak allows, which leaves it near ${(Number(m.input_i) + applied).toFixed(1)} LUFS (${m.seconds.toFixed(2)} s of sound is under the 3 s loudnorm needs to ride the level)`
    : 'not one gain, the level is ridden (loudnorm\'s dynamic mode), which changes the dynamics'}`);
  return {
    from: m.input_i, peak: m.input_tp, target, gain: applied, held, // gain: the one gain applied, null when the level is ridden
    filter: `loudnorm=I=${target.toFixed(1)}:TP=${TP}:LRA=${Math.min(50, Math.max(11, Math.ceil(lra)))}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${Math.max(0.1, lra)}:measured_thresh=${m.input_thresh}:offset=${capped ? 0 : m.target_offset}:linear=true`,
  };
}
// The soundtrack's beat against the page's, from AUDIO_AT on (beats.mjs, beside this file)
async function beatCheck(meta, pageBeats) {
  const AUDIO = process.env.AUDIO;
  if (!AUDIO || AUDIO === 'click') { console.log('beats: AUDIO=<track> names the track to measure'); return null; }
  let B;
  try { B = await import(new URL('./beats.mjs', import.meta.url)); } catch { console.log('beats: no beats.mjs beside render.mjs (copy it from the skill\'s scripts/): the beat is not measured'); return null; }
  // the whole track, not the film's stretch of it: an 8 s film on a house track's drumless intro
  // measured 126.96 BPM for 128, and its bars wrong; the whole track takes a second for five minutes
  const at = Number(process.env.AUDIO_AT || 0);
  let A;
  try { A = B.analyze(AUDIO); } catch (e) { console.log(`beats: ${e.message}`); return { ok: false, lines: [] }; }
  if (!pageBeats) {
    console.log(A.bpm ? `beats: the track is ${A.bpm} BPM${A.steady ? ', steady' : `, drifting (${A.drift} ms off one grid)`}; the page has no B(n) to measure: its cuts are its own`
      : `beats: the track has no beat to follow (${A.why})`);
    return null;
  }
  const r = B.check(A, pageBeats, at, meta.duration);
  for (const l of r.lines) console.log(l);
  return r;
}
// Whether a probed video stream carries alpha: ProRes 4444 decodes with an alpha plane; VP9 keeps its
// alpha beside the picture and says so in a tag (alpha_mode, ALPHA_MODE once remuxed). The same test
// is in deliver.mjs (neither script can import the other): change both.
const hasAlpha = (v) => /^(yuva|gbrap|rgba|bgra|argb|abgr)/.test(v.pix_fmt || '') || Object.entries(v.tags || {}).some(([k, x]) => k.toLowerCase() === 'alpha_mode' && x === '1');
// A file's streams and length, from ffprobe. A stream's frames: nb_frames, from the index of an .mp4
// or a .mov; with count, nb_read_packets, every packet read (a demux, no decode), for the formats
// that keep no count (.webm, .gif).
function probeFile(file, count = false) {
  const r = spawnSync('ffprobe', ['-v', 'error', ...(count ? ['-count_packets'] : []), '-show_entries',
    'stream=codec_type,width,height,nb_frames,nb_read_packets,color_primaries,color_transfer,color_space,pix_fmt:stream_tags=alpha_mode:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffprobe ${file}: ${r.error?.message || (r.stderr || '').trim() || 'exited ' + r.status}`);
  const j = JSON.parse(r.stdout);
  return { streams: j.streams || [], duration: Number(j.format?.duration) };
}
// The soundtrack, before the render: its faults used to show only in the finished film. No sound in
// the file, or a stretch that starts past its end, stops the render here; a track that ends before
// the film, or silence in the stretch, is said. Returns loudnorm's first pass on the stretch.
async function audioCheck(file, start, len, src) {
  const p = probeFile(file);
  if (!p.streams.some((s) => s.codec_type === 'audio')) throw new Error(`AUDIO=${file}: the file has no sound in it`);
  if (Number.isFinite(p.duration)) {
    if (start >= p.duration) throw new Error(`AUDIO_AT: the film's sound would start ${start.toFixed(2)} s into a track ${p.duration.toFixed(2)} s long, past its end`);
    const short = start + len - p.duration;
    if (short > 0.05) console.log(`audio: the track ends ${short.toFixed(2)} s before the film does, which is silent from there`);
  }
  const { m, silent } = await measureLoudness(src, len);
  const end = Number.isFinite(p.duration) ? Math.min(len, p.duration - start) : len; // where the track's samples stop
  if (silent.some(([a, b]) => a < 0.05 && b > end - 0.05)) console.log(`audio: the stretch the film uses (${start.toFixed(2)} to ${(start + len).toFixed(2)} s of the track) is silent: is AUDIO_AT right?`);
  else for (const [a, b] of silent) console.log(`audio: silent from ${a.toFixed(2)} to ${b.toFixed(2)} s of the film${a < 0.05 ? ' (the track starts there in silence: is AUDIO_AT right?)' : ''}`);
  return m && { ...m, seconds: end }; // seconds: how much sound loudnorm is given
}

// times as file names that sort: t04.50 in a short film, t004.50 once it runs past 100 s
const stillName = (t, dur) => `t${Number(t).toFixed(2).padStart(dur >= 100 ? 6 : 5, '0')}`;
const clock = (s) => { const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}:${String(r).padStart(2, '0')}`; };

// Off macOS a machine may have no GPU (a server, a CI runner): Chrome then draws WebGL in software only
// when allowed to, and the looks and cuts drawn by shaders need it. With a GPU the flag changes nothing.
// On macOS headless Chrome already draws on the GPU, through ANGLE on Metal, and the flags said to
// switch it on (--ignore-gpu-blocklist --use-angle=metal) change nothing: the same renderer, the same
// frames to the byte, the same time (measured, below GL=software in the header). So none is passed.
const GL = process.env.GL === 'software' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  : process.platform === 'darwin' ? [] : ['--enable-unsafe-swiftshader'];
// Google Chrome; else Edge on Windows, Chromium on Linux (Chrome has no arm64 build there); MANOVELLA_CHROME names any
async function launchChrome(opts = {}) {
  if (process.env.MANOVELLA_CHROME) return chromium.launch({ ...opts, executablePath: process.env.MANOVELLA_CHROME });
  try { return await chromium.launch({ ...opts, channel: 'chrome' }); } catch (e) {
    if (process.platform === 'win32') return chromium.launch({ ...opts, channel: 'msedge' }); // Edge: every Windows has it
    const alt = process.platform === 'linux' && ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'].find((p) => existsSync(p));
    if (!alt) throw e;
    return chromium.launch({ ...opts, executablePath: alt });
  }
}
// ---------------------------------------------------------------- selftest
// node render.mjs --selftest: a video's faults, on a page of its own (1 s, 160x90, 30 frames, 4 subframes, chunks of
// 6 frames) in a folder of its own, each render a run of this file as a user runs it. A renderer crashed once
// (CRASH_AT) is retried and the film is the same, frame for frame, as one rendered without; one that keeps crashing
// stops the render, naming the frame, its finished chunks kept; a range of the same page leaves them alone, and
// RESUME=1 then reuses them into the same film again; the page's own error stops it at once. WORKERS, QOS and
// TEMP_MAX are left as they are.
const TINY = `<!doctype html><style>html,body{margin:0;background:#000}canvas{display:block}</style>
<canvas id="c" width="160" height="90"></canvas><script>
window.PROMO_META = { width: 160, height: 90, fps: 30, duration: 1, loop: false };
const g = document.getElementById('c').getContext('2d'), bad = Number((/throw=(\\d+)/.exec(location.hash) || [])[1]);
window.seek = async (t) => {
  if (Math.floor(t * 30 + 1e-6) === bad) throw new Error('the page cannot draw frame ' + bad);
  g.fillStyle = 'rgb(' + Math.round(255 * t) + ',64,' + Math.round(255 * (1 - t)) + ')'; g.fillRect(0, 0, 160, 90);
  g.fillStyle = '#fff'; g.fillRect(Math.round(140 * t), 35, 20, 20);
};
window.ready = Promise.resolve();
</script>`;
async function selftest() {
  const dir = mkdtempSync(join(tmpdir(), 'manovella-render-')), page = join(dir, 'tiny.html');
  writeFileSync(page, TINY);
  // every setting this file reads is cleared from the renders' environment, read from its own source so a new one is
  // too, but the machine's own: the worker count, QoS and heat as the user left them, and which Chrome
  const keep = ['WORKERS', 'QOS', 'TEMP_MAX', 'MANOVELLA_CHROME'];
  const read = new Set([...readFileSync(fileURLToPath(import.meta.url), 'utf8').matchAll(/process\.env\.([A-Z0-9_]+)/g)].map((m) => m[1]).filter((k) => !keep.includes(k)));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !read.has(k)));
  const render = (out, more = {}) => {
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), 'video', join(dir, out)],
      { cwd: dir, env: { ...env, PAGE: page, SUB: '4', SUB_FAST: '0', CHUNK: '0.2', ...more }, encoding: 'utf8', timeout: 300000 });
    return { code: r.status, log: `${r.stdout || ''}${r.stderr || ''}${r.error ? r.error.message : ''}` };
  };
  const md5s = (f) => (existsSync(f) ? spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 'framemd5', '-'], { encoding: 'utf8' }).stdout : '')
    .split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(',').pop().trim());
  const segDir = join(dir, '.segments.noindex', 'tiny.html'), chunks = () => (existsSync(segDir) ? readdirSync(segDir).filter((n) => /^chunk-\d+\.mkv$/.test(n)).length : 0);
  let failed = 0;
  const check = (ok, what, r) => {
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
    if (!ok) { failed++; if (r) console.log(r.log.trim().split('\n').slice(-12).map((l) => `     | ${l}`).join('\n')); }
  };
  const t0 = Date.now();
  const ref = render('ref.mp4'), REF = md5s(join(dir, 'ref.mp4'));
  check(ref.code === 0 && REF.length === 30, `a render with no fault: ${REF.length} frames`, ref);
  const once = render('once.mp4', { CRASH_AT: '20' });
  check(once.code === 0 && /frame 20 \(0\.67 s\), subframe 1 of 4 failed: .+A fresh browser and the chunk again \(1\/3\)/.test(once.log) && /a chunk done again on a fresh browser once, failed at frame 20/.test(once.log),
    'a renderer crashed at frame 20: the chunk done again on a fresh browser, and the render finished', once);
  check(md5s(join(dir, 'once.mp4')).join() === REF.join(), '  the same 30 frames as the render with no fault', once);
  const stop = render('stop.mp4', { CRASH_AT: '29:9' }), kept = chunks();
  check(stop.code !== 0 && /frame 29 \(0\.97 s\), subframe 1 of 4 failed on 4 browsers in turn/.test(stop.log) && /RESUME=1 goes on from them/.test(stop.log) && !existsSync(join(dir, 'stop.mp4')),
    'a renderer that crashes at frame 29 every time: the render stopped after 4 browsers, naming the frame', stop);
  // the workers rendering then, and after (the heat may have added one meanwhile)
  // (WORKERS=1, or the heat down to one: none to shed)
  const [, were, now] = /one worker fewer from now on \((\d+) → (\d+)\)/.exec(stop.log) || [], one = !were && /on one worker from now on/.test(stop.log);
  check(one || (were > 1 && now === String(were - 1)), `  from the second failure on, one worker fewer: ${one ? 'one rendered already' : `${were} → ${now}`}`, stop);
  check(kept > 0, `  its finished chunks kept: ${kept}`, stop);
  const range = render('range.mp4', { FROM: '0', TO: '0.5' });
  // (its frames are not compared with the film's: a lossy encode of 15 frames is not one of 30)
  check(range.code === 0 && md5s(join(dir, 'range.mp4')).length === 15, 'a range of the same page beside the stopped one: its 15 frames', range);
  check(chunks() === kept, `  the stopped render's ${kept} chunks still there`, range);
  const resume = render('resume.mp4', { RESUME: '1' });
  check(resume.code === 0 && new RegExp(`\\(${kept} of \\d+ chunks reused\\)`).test(resume.log) && !/no chunks to resume from/.test(resume.log),
    `RESUME=1 after the range: ${kept} chunks reused`, resume);
  check(md5s(join(dir, 'resume.mp4')).join() === REF.join(), '  the same 30 frames as the render with no fault', resume);
  const bad = render('bad.mp4', { PAGE: `${page}#throw=12` });
  check(bad.code !== 0 && /frame 12 \(0\.40 s\), subframe 1 of 4 failed \(the page's own error/.test(bad.log) && !/A fresh browser and the chunk again/.test(bad.log),
    'the page\'s own error at frame 12: the render stopped at once, naming the frame', bad);
  console.log(failed ? `${failed} failed: the renders are in ${dir}` : `all passed in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (!failed) rmSync(dir, { recursive: true, force: true });
  return failed ? 1 : 0;
}
if (mode === '--selftest') process.exit(await selftest());

const browser = await launchChrome({ args: GL });
try {
  const probe = await openPage(browser);
  const META = await probe.evaluate(() => window.PROMO_META);
  const PRESETS = await probe.evaluate(() => (window.FX ? window.FX.PRESETS : null));
  const SCRIPTS = await probe.evaluate(() => [...document.scripts].map((s) => s.getAttribute('src')).filter(Boolean));
  // what the page had loaded once it was ready, taken here: a later pass that seeks (the fast frames)
  // loads more, and a resumed render skips that pass, so a list read later would differ between the two
  const OPENED = [...LOADED];
  // what draws the page's WebGL, said once when it has any: a GPU, or SwiftShader in software (slower, and
  // not the same pixels: about 51 to 62 dB from the GPU's). A page with a 3D shot answers on its own
  // renderer's context (space.js); any other is asked on a context made for the question, in the probe's
  // page, which is closed next.
  const DRAWS = META ? await probe.evaluate(() => {
    if (!window.__filmGL()[1]) return null;
    if (window.SPACE?.gpu) return String(window.SPACE.gpu());
    const gl = document.createElement('canvas').getContext('webgl2'), x = gl && gl.getExtension('WEBGL_debug_renderer_info');
    return gl ? String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : null;
  }) : null;
  if (DRAWS) console.log(`webgl: ${DRAWS}${/swiftshader|llvmpipe|software/i.test(DRAWS) ? ' (in software: no GPU is used, each frame takes several times longer)' : ''}`);
  // the page's beats, film seconds, where it has a B(n) (the templates' beat → seconds): for the beat check
  const PAGE_BEATS = META ? await probe.evaluate((dur) => {
    if (typeof B !== 'function') return null;
    const out = []; for (let n = 0; n < 20000; n++) { const t = B(n); if (!(t <= dur + 1e-6)) break; out.push(t); }
    return out;
  }, META.duration) : null;
  await probe.close();
  if (!META) throw new Error('the page does not expose window.PROMO_META');
  const { fps: FPS, duration: DUR } = META;
  const shutterIn = process.env.SHUTTER || META.shutter; // an empty SHUTTER= is unset, as for the other variables, not 0
  const SHUTTER = Number(shutterIn ?? 360);
  if (!(SHUTTER >= 0 && SHUTTER <= 360)) throw new Error(`SHUTTER is in degrees, 0 to 360: ${shutterIn}`);
  // subframe s of n in frame f, in seconds. Written so that at 360 it is (f*n + s) / (FPS*n) to the
  // last bit, the time it always was: a slow frame renders byte for byte as before.
  const phaseIn = process.env.SHUTTER_PHASE || META.shutterPhase; // an empty SHUTTER_PHASE= is unset
  const PHASE = Number(phaseIn ?? 0);
  if (!(PHASE >= -360 && PHASE <= 360)) throw new Error(`SHUTTER_PHASE is in degrees of a frame, -360 to 360: ${phaseIn}`);
  // a moment the phase puts outside the film: round the loop, or held at the end it passed
  const inFilm = (t) => (t >= 0 && t < DUR ? t : META.loop === false ? Math.min(Math.max(t, 0), DUR - 1e-6) : ((t % DUR) + DUR) % DUR);
  const subT = PHASE
    ? (f, s, n = SUB) => inFilm((f * n + s * SHUTTER / 360) / (FPS * n) + PHASE / 360 / FPS)
    : (f, s, n = SUB) => (f * n + s * SHUTTER / 360) / (FPS * n);

  const evenTimes = (n) => Array.from({ length: n }, (_, i) => ({ t: +((i + 0.5) * DUR / n).toFixed(2), label: '' }));
  const checkpointsOr = (n) => (META.checkpoints?.length ? META.checkpoints : evenTimes(n)); // the page's moments, or n even ones
  // The speeds of a range, kept in .speeds.noindex/ beside the page and reused while the page, the range and every
  // file it loads are as they were (sheet, layoutcheck and motioncheck each need them; one pass serves all three).
  // (one file a page and range: two checks of different ranges never read each other's)
  // (named by the cut, cut short, and a digest of the whole of it: two cuts that differ only past the sixtieth character are two files)
  const speedsFile = (name, F0, F1) => resolve(name || join(HERE, '.speeds.noindex', `${(basename(PAGE_FILE) + (PAGE_HASH && '#' + PAGE_HASH)).replace(/[^\w.-]+/g, '-').slice(0, 60)}.${createHash('sha1').update(PAGE_FILE + '#' + PAGE_HASH).digest('hex').slice(0, 8)}.${F0}-${F1}.json`));
  const writeAtomic = (file, text) => { mkdirSync(dirname(file), { recursive: true }); const tmp = `${file}.${process.pid}.tmp`; writeFileSync(tmp, text); renameSync(tmp, file); }; // a reader never sees half a file
  async function speedsOf(F0, F1, file) {
    const h = createHash('sha1');
    h.update('speeds-3'); h.update(PAGE_FILE + '#' + PAGE_HASH); h.update(readFileSync(PAGE));
    const files = new Set([...SCRIPTS.filter((x) => !/^[a-z]+:/i.test(x)).map((x) => resolve(HERE, x.split('#')[0].split('?')[0])), ...OPENED]);
    for (const name of META.inputs || []) for (const f of filesUnder(resolve(HERE, name))) files.add(f);
    for (const f of [...files].sort()) { try { const st = statSync(f); h.update(`${f}|${st.mtimeMs}|${st.size}`); } catch { h.update(f + '|gone'); } }
    // a transparent cut captures other pixels; and so does a page drawn in software, or by another renderer
    h.update(JSON.stringify({ F0, F1, FPS, DUR, w: META.width, h: META.height, ALPHA, ...(process.env.GL === 'software' && { GL: 'software' }), ...(DRAWS && { DRAWS }) }));
    const key = h.digest('hex').slice(0, 16);
    let kept = null;
    if (process.env.FRESH !== '1' && existsSync(file)) { try { kept = JSON.parse(readFileSync(file, 'utf8')); } catch { /* a half-written file: measure again */ } }
    if (kept?.key === key) { console.log(`speeds: ${file} is current (FRESH=1 measures again)`); return kept; }
    const workers = Number(process.env.WORKERS || workersDefault()), heat = await startHeat(workers);
    const speeds = await frameSpeeds(browser, META, F0, F1, workers, heat);
    heat.stop();
    const { checkpoints, holds, moves, blanks } = META;
    const got = { key, page: basename(PAGE_FILE) + (PAGE_HASH && '#' + PAGE_HASH), fps: FPS, duration: DUR, F0, F1, speeds: speeds.map((x) => +x.toFixed(4)), checkpoints, holds, moves, blanks, holdMax: META.holdMax, pause: META.pause, loop: META.loop !== false };
    writeAtomic(file, JSON.stringify(got));
    return got;
  }

  if (mode === 'stills') {
    const [out, ...times] = args;
    mkdirSync(out, { recursive: true });
    const page = await openPage(browser, META);
    for (const t of times) writeFileSync(join(out, stillName(t, DUR) + '.png'), await shot(page, Number(t)));
  } else if (mode === 'sheet') {
    const [out, nArg] = args;
    if (!out) throw new Error('usage: render.mjs sheet <outdir> [n]');
    const n = Number(nArg || 12);
    const points = nArg ? evenTimes(n) : checkpointsOr(n);
    // the busiest frame between each two checkpoints, which the stills at rest do not show
    let moments = [];
    if (process.env.MOTION !== '0') {
      const { speeds } = await speedsOf(0, Math.round(FPS * DUR), speedsFile(null, 0, Math.round(FPS * DUR)));
      moments = motionMoments(speeds, 0, FPS, points.map((q) => q.t), DUR, points.map((q) => q.label));
    }
    mkdirSync(out, { recursive: true });
    // a sheet made again into this folder (after a timing edit) drops the stills the last one listed and this one does not
    // (labels.json names them); no other file is touched
    const plan = [...points, ...moments].sort((a, b) => a.t - b.t), keep = new Set(plan.map((q) => stillName(q.t, DUR)));
    try { for (const k of Object.keys(JSON.parse(readFileSync(join(out, 'labels.json'), 'utf8')))) if (!keep.has(k) && /^[\w.-]+$/.test(k)) rmSync(join(out, k + '.png'), { force: true }); } catch { /* no sheet here before */ }
    const page = await openPage(browser, META);
    const labels = {};
    for (const { t, label } of plan) {
      const k = stillName(t, DUR);
      writeFileSync(join(out, k + '.png'), await shot(page, Number(t)));
      labels[k] = label || '';
    }
    writeFileSync(join(out, 'labels.json'), JSON.stringify(labels, null, 2));
    console.log(`${points.length} stills${moments.length ? ` and ${moments.length} in motion` : ''} → ${out} (then: node contact.mjs ${out} sheet.png 4)`);
  } else if (mode === 'looks') {
    const [out, tArg, ...only] = args;
    if (!out || tArg === undefined) throw new Error('usage: render.mjs looks <outdir> <t> [preset…]');
    if (!PRESETS) throw new Error('the page does not load fx.js');
    const names = only.length ? only : Object.keys(PRESETS);
    mkdirSync(out, { recursive: true });
    const labels = {};
    for (const [i, name] of names.entries()) {
      if (!PRESETS[name]) throw new Error(`no look preset '${name}' (${Object.keys(PRESETS).join(', ')})`);
      const page = await openPage(browser, META, 'look=' + name); // a look is read once, at load
      const key = `${String(i + 1).padStart(2, '0')}-${name}`; // the sheet keeps the presets' order
      writeFileSync(join(out, key + '.png'), await shot(page, Number(tArg)));
      labels[key] = PRESETS[name];
      await page.close();
    }
    writeFileSync(join(out, 'labels.json'), JSON.stringify(labels, null, 2));
    console.log(`${names.length} looks at t=${tArg}s → ${out} (then: node contact.mjs ${out} looks.png 4)`);
  } else if (mode === 'loopcheck') {
    // 0: a loop that closes to the pixel, or a page that is not a loop; 1: a loop whose seam differs (it used to
    // print the PSNR and end with 0); 2: nothing to compare
    if (META.loop === false) { console.log('not a loop (PROMO_META.loop is false): nothing to check'); }
    else if (Math.round(FPS * DUR) < 2) { console.log('a film of one frame has no seam: nothing compared'); process.exitCode = 2; }
    else {
      // Screenshots, the same path the video takes. Reading the canvas back with getImageData
      // flips Chrome to software raster after a few reads and reports false differences.
      const page = await openPage(browser, META);
      const dir = join(HERE, '.loopcheck.noindex');
      mkdirSync(dir, { recursive: true });
      // the last subframe is the last moment the render samples, which a shutter under 360 moves earlier
      const cases = { first: 0, lastSub: subT(Math.round(FPS * DUR) - 1, SUB - 1), lastFrame: (FPS * DUR - 1) / FPS };
      // grain is a new pattern every frame by design; seek leaves it out on request
      for (const [k, t] of Object.entries(cases)) writeFileSync(join(dir, k + '.png'), await shot(page, t, { loopcheck: true }));
      let open = 0;
      for (const k of ['lastSub', 'lastFrame']) {
        const db = await psnrOf(join(dir, 'first.png'), join(dir, k + '.png'));
        console.log(k, db === 'inf' ? 'identical (PSNR inf)' : 'differs (PSNR ' + db + ' dB)');
        if (db !== 'inf') open++;
      }
      rmSync(dir, { recursive: true, force: true });
      if (open) {
        console.log('the loop does not close: frame 0 and the film\'s last moment differ. Everything is at rest at the loop point (FILM.settle), or the page is not a loop: PROMO_META.loop = false');
        process.exitCode = 1;
      }
    }
  } else if (mode === 'seekcheck') {
    // Frame k drawn cold, on a page that has drawn nothing but its first frame, against frame k drawn right
    // after frame k-1 on a page that has been walking the film: a page that carries something from one frame
    // to the next (a scratch canvas, a cache a frame filled) draws the two differently. Same screenshots as
    // the render's, no jitter; the grain is a function of the frame, so it is in. Identical is the answer
    // (inf); SEEK_DB (default 100) leaves room for a rasteriser's last level on a few hundred pixels (the reel's
    // frame 227 measured 107), and a carried scratch canvas measured 77.7.
    const n = args[0] === undefined ? 12 : Number(args[0]), last = Math.round(FPS * DUR) - 1, limit = Number(process.env.SEEK_DB || 100);
    if (!Number.isInteger(n) || n < 1) throw new Error(`seekcheck takes a whole number of frames, 1 or more: ${args[0]}`);
    if (last < 1) throw new Error('a film of one frame has no frame that follows another: nothing for seekcheck to compare');
    const at = (t) => Math.min(last, Math.max(1, Math.round(t * FPS)));
    const named = [...new Set((META.checkpoints || []).map((c) => at(c.t)))].sort((a, b) => a - b);
    let frames = named.length > n ? Array.from({ length: n }, (_, i) => named[Math.floor(i * named.length / n)]) : named;
    for (let i = 0; frames.length < n && i < n; i++) frames.push(at((i + 0.5) * DUR / n));
    frames = [...new Set(frames)].sort((a, b) => a - b);
    // this run's own folder (another seekcheck's pictures are never touched)
    const root = join(HERE, '.seekcheck.noindex');
    mkdirSync(root, { recursive: true });
    const dir = mkdtempSync(join(root, 'run-'));
    const warm = await openPage(browser, META);
    let bad = 0;
    for (const k of frames) {
      await shot(warm, (k - 1) / FPS); // frame k-1, whose state the next one may inherit
      const after = await shot(warm, k / FPS);
      const fresh = await openPage(browser, META);
      const cold = await shot(fresh, k / FPS);
      await fresh.close();
      let db = Infinity;
      if (!after.equals(cold)) {
        writeFileSync(join(dir, `f${k}-after.png`), after); writeFileSync(join(dir, `f${k}-cold.png`), cold);
        const w = await psnrOf(join(dir, `f${k}-cold.png`), join(dir, `f${k}-after.png`));
        db = w === 'inf' ? Infinity : Number(w);
        if (db >= limit) { unlinkSync(join(dir, `f${k}-after.png`)); unlinkSync(join(dir, `f${k}-cold.png`)); }
      }
      const fail = db < limit;
      if (fail) bad++;
      console.log(`${fail ? 'FAIL' : 'ok  '} frame ${String(k).padStart(5)} (${(k / FPS).toFixed(2)} s)  cold against after frame ${k - 1}: PSNR ${db === Infinity ? 'inf' : db.toFixed(1) + ' dB'}${fail ? ` (under ${limit}: pictures in ${dir})` : ''}`);
    }
    if (!bad) { rmSync(dir, { recursive: true, force: true }); try { rmdirSync(root); } catch { /* another run's folder is in it */ } }
    console.log(bad ? `${bad} of ${frames.length} frames differ when drawn cold: the page carries state from one frame to the next (SKILL §4's scratch canvas)`
      : `${frames.length} frames, each the same cold and after the one before it`);
    if (bad) process.exitCode = 1;
  } else if (mode === 'speeds') {
    const FROM = Number(process.env.FROM || 0), TO = Number(process.env.TO || DUR);
    if (!(FROM >= 0 && TO <= DUR + 1e-9 && TO > FROM)) throw new Error(`FROM/TO must lie within 0..${DUR}`);
    const F0 = Math.round(FROM * FPS), F1 = Math.round(TO * FPS), file = speedsFile(args.find((a) => !a.startsWith('--')), F0, F1);
    if (F1 <= F0) throw new Error(`FROM=${FROM} TO=${TO} is no frame at ${FPS} fps: a range needs at least one`);
    const got = await speedsOf(F0, F1, file), { speeds } = got;
    if (args.includes('--moments')) { // the busiest frames between the page's checkpoints, or between 8 even times; worked out each time (MOVE may differ)
      const pts = checkpointsOr(8);
      got.moments = motionMoments(speeds, F0, FPS, pts.map((q) => q.t), DUR, pts.map((q) => q.label));
      writeAtomic(file, JSON.stringify(got));
    }
    console.log(`speeds of ${speeds.length} frames from ${(F0 / FPS).toFixed(2)} s: mean ${(speeds.reduce((a, b) => a + b, 0) / speeds.length).toFixed(2)}, max ${Math.max(...speeds).toFixed(1)}`);
    console.log(`speeds → ${file}`);
  } else if (mode === 'video') {
    const [outArg, workersArg] = args;
    if (!outArg) throw new Error('usage: render.mjs video <out.mp4|.mov|.webm|.gif> [workers]');
    const out = resolve(outArg), ext = extname(out).toLowerCase();
    if (!['.mp4', '.mov', '.webm', '.gif'].includes(ext)) throw new Error(`no output format for '${ext}': .mp4 .mov .webm .gif`);
    if (ALPHA && !['.mov', '.webm'].includes(ext)) throw new Error(`ALPHA=1 needs a .mov (ProRes 4444) or a .webm (VP9): ${ext} has no alpha channel`);
    // CHROMA=444 is H.264 High 4:4:4 Predictive in an .mp4: said here, before the capture, with the other format checks
    const CHROMA444 = String(process.env.CHROMA || META.chroma || '') === '444';
    if (CHROMA444 && ext !== '.mp4') throw new Error(`CHROMA=444 is for an .mp4 (H.264 High 4:4:4 Predictive), not ${ext}`);
    if (CHROMA444 && process.env.HEVC === '1') throw new Error('CHROMA=444 is H.264 (High 4:4:4 Predictive): leave HEVC=1 out');
    // each cut's chunks in a folder of their own; .noindex: Spotlight skips the folder. Chunks written
    // and deleted by the thousand kept mds and a dozen mdworkers busy after a render — heat on top
    // of the render's own
    // A cut's name is readable and bounded: a Studio page's hash runs to hundreds of bytes, past the
    // 255 of a file name, so a hash (or a long name) is cut short and a digest of the whole added
    const FROM = Number(process.env.FROM || 0), TO = Number(process.env.TO || DUR);
    if (!(FROM >= 0 && TO <= DUR + 1e-9 && TO > FROM)) throw new Error(`FROM/TO must lie within 0..${DUR}`);
    const F0 = Math.round(FROM * FPS), F1 = Math.round(TO * FPS), frames = F1 - F0, len = frames / FPS;
    if (frames <= 0) throw new Error(`FROM=${FROM} TO=${TO} is no frame at ${FPS} fps: a range needs at least one`);
    const id = basename(PAGE_FILE) + (PAGE_HASH && '#' + PAGE_HASH);
    // A draft (PREVIEW), a range (FROM/TO short of the whole film: its frames name it) and a render a check asks for
    // (CUT_TAG, motioncheck.mjs's) have a folder of their own: a fresh render clears its folder, which must never be the
    // kept chunks of a master that was stopped, or kept with KEEP=1 (a range is what is run beside a stopped master, to
    // look at a transition or find a failing frame: in the master's folder its fresh start deleted the master's chunks).
    // So has a render drawn in software on purpose, GL=software: it is a check of what another machine draws.
    const range = F0 !== 0 || F1 !== Math.round(DUR * FPS);
    const tag = [PREVIEW && 'preview', process.env.GL === 'software' && 'software', range && `range-${F0}-${F1}`, process.env.CUT_TAG].filter(Boolean).join('-');
    const cut = id.replace(/[^\w.-]+/g, '-').slice(0, 40) + (PAGE_HASH || id.length > 40 ? '-' + createHash('sha1').update(id).digest('hex').slice(0, 8) : '') + (tag && '.' + tag.replace(/[^\w-]+/g, '-'));
    const segRoot = join(HERE, '.segments.noindex'), segDir = join(segRoot, cut);
    mkdirSync(segRoot, { recursive: true });
    lockCut(join(segRoot, cut + '.lock'), cut);
    if (existsSync(join(segRoot, 'manifest.json'))) console.log(`${segRoot} holds the chunks of a render.mjs before 0.18.4, which are not reused: delete them`);
    // a fixed count, or (unset) the most the chip's heat may choose, from a third of the cores
    const fixed = Number(workersArg || process.env.WORKERS) || 0, workers = fixed || workersMost();
    const AUDIO = process.env.AUDIO, withAudio = AUDIO && ext !== '.gif';
    const beat = 60 / (META.bpm || 120), at = Number(process.env.AUDIO_AT || 0) + FROM;
    const src = !withAudio ? null : AUDIO === 'click' // a decaying ping on every beat, higher on each bar's first
      ? ['-f', 'lavfi', '-i', `aevalsrc='0.5*sin(2*PI*if(lt(mod(t+${FROM},${4 * beat}),${beat / 2}),1760,880)*t)*exp(-40*mod(t+${FROM},${beat}))':s=48000:d=${len}`]
      : ['-ss', String(at), '-t', String(len), '-i', AUDIO]; // the stretch the film uses and no more: what is measured, and what is muxed
    let norm = null;
    if (withAudio && AUDIO !== 'click') {
      // a track that is not there failed at the mux, after the whole render: now before it
      if (!existsSync(AUDIO)) throw new Error(`AUDIO=${AUDIO}: no such file`);
      const m = await audioCheck(AUDIO, at, len, src);
      if (process.env.AUDIO_NORM !== '0') norm = loudnessFilter(m);
      await beatCheck(META, PAGE_BEATS);
    }
    // at most CHUNK seconds, and never fewer chunks than workers: a 4 s range in one 5 s chunk kept
    // seven of eight workers idle (163 s, measured)
    const CHUNKF = Math.max(1, Math.min(Math.round(Number(process.env.CHUNK || 5) * FPS), Math.ceil(frames / workers)));
    const SCALE = Number(process.env.SCALE || (PREVIEW ? 0.5 : 1));

    const started = Date.now();
    let done = 0, doneSub = 0, lastLog = 0, since; // since: the workers' start, for the eta
    const heat = await startHeat(fixed || workersDefault(), fixed ? null : workers); // the thermal governor: how many workers render, and the hold above TEMP_MAX
    if (SUB > 1 && SHUTTER !== 360) console.log(`shutter ${SHUTTER}°: the ${SUB} subframes cover ${+(SHUTTER / 3.6).toFixed(1)}% of each frame`);
    if (PHASE) console.log(`shutter phase ${PHASE}°: it opens ${Math.abs(PHASE / 3.6).toFixed(1)}% of a frame ${PHASE < 0 ? 'before' : 'after'} the frame's moment`);

    // The chunk cache: keyed by the page and every script it loads, and the settings that change
    // the pixels. A resumed render with any of them different would splice two films together.
    const manifest = join(segDir, 'manifest.json');
    const prior = process.env.RESUME === '1' && existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : null;
    const refuse = () => new Error('RESUME=1, but the page, its scripts, a file it loads, the settings or what draws its WebGL (a GPU, GL=software) changed since those chunks: run without RESUME');
    // the fast frames, a '1' or '0' each: a resumed render's own, so its chunks match, or measured now.
    // A resume that cannot match is refused before the measuring, not after it
    if (prior && (prior.F0 !== F0 || prior.F1 !== F1 || (ADAPT && prior.fast == null))) throw refuse();
    let fast = null;
    if (ADAPT) {
      if (prior) fast = prior.fast;
      else {
        const t0 = Date.now();
        fast = await fastFrames(browser, META, F0, F1, heat.active, heat); // its frames are split in fixed parts: the count now
        const nf = fast.split('1').length - 1;
        console.log(`fast frames: ${nf} of ${frames} (${(100 * nf / frames).toFixed(1)}%) get ${SUB_FAST} subframes, the rest ${SUB}; measured in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
        if (nf > frames * 0.4 && frames >= 4 * FPS) console.log(`  that is most of the film: a look whose noise changes every frame reads as motion; FAST=${FAST * 2} raises the bar, SUB_FAST=0 turns it off`);
      }
    }
    const h = createHash('sha1');
    // The page at the path already resolved: resolved again against its own folder, a PAGE with a
    // directory in it (scripts/film/promo.html) named a file that does not exist, and its inline
    // code dropped out of the key. Same bytes in the same order as before for a bare file name.
    h.update(PAGE_FILE); h.update(readFileSync(PAGE));
    const hashed = new Set([PAGE]);
    for (const f of SCRIPTS.filter((s) => !/^[a-z]+:/i.test(s))) {
      const p = resolve(HERE, f.split('#')[0].split('?')[0]);
      h.update(f); if (existsSync(p)) h.update(readFileSync(p));
      hashed.add(p);
    }
    // The pictures, fonts and stylesheets too: a picture replaced between a stopped
    // render and RESUME=1 left the old one in the kept chunks and the new one in the rest, in a film
    // that passed every check. What the page loaded as it opened is known; what it loads while it
    // seeks (a frame a step) it names in PROMO_META.inputs, files or folders beside it. A page that
    // loads nothing but its scripts keeps the key it had, and the chunks it kept.
    const beside = (f) => relative(HERE, f);
    for (const f of OPENED.filter((x) => !hashed.has(x) && existsSync(x)).sort()) { h.update(beside(f)); h.update(readFileSync(f)); hashed.add(f); }
    for (const name of META.inputs || []) {
      const at = resolve(HERE, name);
      if (!existsSync(at)) throw new Error(`PROMO_META.inputs names ${name}, which is not beside the page (${at})`);
      for (const f of filesUnder(at).filter((x) => !hashed.has(x))) { h.update(beside(f)); h.update(readFileSync(f)); hashed.add(f); }
    }
    // the shutter and its phase only when they are not the default: chunks rendered before they existed are still good
    // what drew the chunks: GL=software, and what draws the page's WebGL. A stopped render resumed in the other
    // mode would splice a GPU's frames with software's, 51 to 62 dB apart. (Chunks of a page with WebGL kept
    // before this was in the key are refused once.)
    h.update(JSON.stringify({ PAGE_HASH, SUB, JITTER: !!JITTER, ...(SHUTTER !== 360 && { SHUTTER }), ...(PHASE && { PHASE }), ...(ADAPT && { SUB_FAST, fast }), ...(ALPHA && { ALPHA }), ...(process.env.GL === 'software' && { GL: 'software' }), ...(DRAWS && { DRAWS }), F0, F1, CHUNKF, META }));
    const key = h.digest('hex').slice(0, 16);
    if (prior) {
      if (prior.key !== key) throw refuse();
    } else {
      if (process.env.RESUME === '1') console.log('RESUME=1: no chunks to resume from, rendering from the start');
      rmSync(segDir, { recursive: true, force: true });
    }
    mkdirSync(segDir, { recursive: true });
    writeFileSync(manifest, JSON.stringify({ key, page: PAGE_FILE, SUB, F0, F1, fast }));

    // chunks cut where the frames turn fast or slow, a chunk having one count: CHUNKF frames at most,
    // fewer when fast, so that no chunk holds more subframes than a slow one (one fast chunk of 18
    // frames took a worker 3x as long as the rest, which waited: 51 s for 1 s of film)
    const isFast = (f) => fast?.[f - F0] === '1';
    const fastF = Math.max(1, Math.round(CHUNKF * SUB / SUB_FAST));
    const chunks = [];
    for (let f = F0; f < F1;) {
      const q = isFast(f), most = q ? fastF : CHUNKF, k = chunks.length, sub = q ? SUB_FAST : SUB;
      let e = f + 1;
      while (e < F1 && e - f < most && isFast(e) === q) e++;
      chunks.push({ k, f0: f, f1: e, sub, subs: (e - f) * sub, file: join(segDir, `chunk-${String(k).padStart(4, '0')}.mkv`) });
      f = e;
    }
    // A chunk left by a stopped render is reused only whole: the concat gives each chunk its exact
    // length, so a short one would come out as frozen frames that pass the file check.
    const whole = (c) => {
      if (!existsSync(c.file)) return false;
      let got = NaN;
      try { got = Number(probeFile(c.file, true).streams.find((x) => x.codec_type === 'video')?.nb_read_packets); } catch {}
      if (got === c.f1 - c.f0) return true;
      console.log(`chunk ${c.k}: ${Number.isNaN(got) ? 'unreadable' : `${got} frames of ${c.f1 - c.f0}`}, rendered again`);
      rmSync(c.file, { force: true });
      return false;
    };
    // the longest first, so the last to finish is a short one (the sort is stable: ties keep k's order)
    const todo = chunks.filter((c) => !whole(c)).sort((a, b) => b.subs - a.subs);
    const reused = chunks.length - todo.length;
    const need = todo.reduce((a, c) => a + c.f1 - c.f0, 0), needSub = todo.reduce((a, c) => a + c.subs, 0);
    const log = (force) => {
      const now = Date.now();
      if (!force && now - lastLog < 3000) return;
      lastLog = now;
      const el = (now - started) / 1000, eta = doneSub ? (now - since) / 1000 * (needSub - doneSub) / doneSub : 0; // by subframes: a fast frame is SUB_FAST/SUB as long
      const t = heat.now != null ? `, ${heat.now} ${heat.unit}${heat.hot ? ' (holding)' : ''}${heat.adapt ? `, ${heat.active} workers` : ''}` : '';
      console.log(`${done}/${need} frames${reused ? ` (+${reused} chunks reused)` : ''}, ${el.toFixed(0)}s, eta ${eta.toFixed(0)}s${t}`);
    };
    // A reference frame, drawn here before the workers start: each worker's browser must draw it
    // to the byte, or it is launched again. On a busy machine about one render in four had a browser
    // that drew every frame a shade differently (PSNR 53 dB), so the same render run twice differed.
    // The cause found was a capture at the window's own size, which openPage now sets
    // right; this stays as the check of last resort, for whatever else could make a browser differ.
    const digest = (buf) => createHash('sha1').update(buf).digest('hex');
    const refT = (F0 + F1) / 2 / FPS, refO = JITTER ? { jitter: JITTER[0] } : {};
    let REF = null;
    if (todo.length) { const p = await openPage(browser, META); REF = digest(await shot(p, refT, refO)); await p.close(); }
    let next = 0;
    since = Date.now();
    // worker i renders while i < heat.active; one the chip cannot take now waits, before its browser is launched or
    // between frames, and once no chunk is left to hand out it finishes its own (so a render never waits on a chunk
    // held by a worker that is waiting) or, never launched, ends
    const benched = (i) => i >= heat.active && next < todo.length;
    // and after a shed, a worker renders only while fewer than `cap` of the workers before it hold a chunk unfinished:
    // the first ones always go on, so a held chunk is always done
    const holding = [], waits = (i) => benched(i) || holding.slice(0, i).filter(Boolean).length >= heat.cap;
    // a browser per worker: a browser encodes its screenshots on one thread, so eight pages in
    // one browser took turns — 223 ms a frame with grain, 22 ms with a browser each (measured).
    // gpu: its GPU process's pid at launch, which a failed chunk's log compares with the one then.
    // its page's context first: a browser whose page had crashed took 16 s to close, 0.5 s that way; each step
    // bounded, so a context that never closes still has its browser closed
    const retire = async (own, page) => { if (page) await within(page.context().close(), 5000); await within(own.close(), 10000); };
    const launch = async () => {
      for (let attempt = 1; ; attempt++) {
        const own = await launchChrome({ args: GL });
        let page, same;
        try { page = await openPage(own, META); same = digest(await shot(page, refT, refO)) === REF; } catch (e) { await retire(own, page); throw e; }
        if (same || attempt === 3) {
          if (!same) console.log('a worker\'s browser still draws the reference frame differently after 3 launches: rendering on, but this render may not repeat to the byte');
          return { own, page, gpu: await gpuOf(own) };
        }
        console.log(`a worker's browser drew the reference frame differently: launching it again (${attempt}/3)`);
        await own.close();
      }
    };
    // A chunk that fails is done again (the header says what is retried, and CRASH_AT): one capture Chrome could not
    // take stopped a 9:16 master 80 minutes in, and stopped it again when resumed, at the same frames, with three
    // 1080x1920 pages rendering that stretch at once, while each chunk rendered alone, or two at a time: hence the
    // worker fewer from a chunk's second failure. A failed chunk never gets its final name, so a redone one starts clean.
    const RETRIES = 3, crash = /^(\d+)(?::(\d+))?$/.exec(process.env.CRASH_AT || ''), crashF = crash ? Number(crash[1]) : -1, crashN = Number(crash?.[2] || 1);
    let crashes = 0;
    const retried = []; // the frames a chunk failed at and was done again
    const renderChunk = async (i, page, c, at) => {
      const tmp = c.file.replace(/\.mkv$/, '.tmp.mkv'), n = c.sub, J = jitterFor(n);
      let ff;
      // each chunk starts on a frame boundary, so tmix never mixes across chunks
      const blend = `tmix=frames=${n},select='eq(mod(n\\,${n})\\,${n - 1})',setpts=N/${FPS}/TB`;
      // ALPHA: averaged premultiplied, so an edge covered in some subframes keeps its colour, in 16
      // bits, so a pixel covered in one subframe of 48 keeps it too; kept as FFV1, which holds alpha
      const [vf, codec] = ALPHA ? [`format=gbrap16le,premultiply=inplace=1,${blend},unpremultiply=inplace=1`, ['-c:v', 'ffv1', '-pix_fmt', 'gbrap16le']]
        : [blend, ['-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast']];
      const closed = ffmpeg(['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS * n), '-i', '-',
        '-vf', vf, '-r', String(FPS), ...codec, tmp],
      { stdio: ['pipe', 'inherit', 'inherit'], onSpawn: (p) => (ff = p) });
      try {
        for (let f = c.f0; f < c.f1; f++) {
          while (heat.hot || waits(i)) await sleep(500); // between frames only: a frame's subframes stay together
          at.f = f;
          if (f === crashF && crashes < crashN) { // (the command never answers: the page's crash does)
            crashes++; const crashed = new Promise((r) => page.once('crash', r));
            CDP.get(page).send('Page.crash').catch(() => {}); await within(crashed, 10000);
          }
          for (let s = 0; s < n; s++) {
            at.s = s;
            const buf = await shot(page, subT(f, s, n), { ...(J && { jitter: J[s] }), frame: f / FPS });
            // a subframe at another size never reaches the blend
            const [pw, ph] = pngSize(buf);
            if (pw !== META.width || ph !== META.height) throw new Error(`a subframe came out ${pw}x${ph}, not ${META.width}x${META.height}`);
            await feed(ff, buf);
          }
          at.frames++; done++; doneSub += n; log();
        }
        ff.stdin.end();
        await closed.catch((e) => { e.encoder = true; throw e; });
      } catch (e) { // ffmpeg goes, with what it had: nothing written to it is left to fail later as a broken pipe. Its file
        // is removed once it has gone (Windows refuses a file a process still holds), and a refusal never hides this error
        ff.stdin.destroy(); ff.kill('SIGKILL'); await closed.catch(() => {});
        try { rmSync(tmp, { force: true }); } catch { /* the next attempt writes over it (-y) */ }
        throw e;
      }
      renameSync(tmp, c.file); // only a finished chunk has the final name, so RESUME never trusts half of one
    };
    // what the failed chunk's log says beside the error (`within` above: a hung browser holds nothing up)
    // gpu: a WebGL context lost, or the GPU process gone or started again, so a seek that threw may not be the page's own
    const stateOf = async ({ own, page, gpu }, alive) => {
      const [gl, now] = await Promise.all([alive ? within(page.evaluate(() => window.__filmGL())) : null, gpuOf(own)]), mem = memoryFree();
      const g = now == null || gpu == null ? 'its GPU process not known' : !now ? `its GPU process (${gpu}) gone` : now === gpu ? `its GPU process (${gpu}) running` : `its GPU process started again (${gpu}, now ${now})`;
      return { gpu: gl?.[0] > 0 || (now != null && gpu != null && now !== gpu),
        text: `page ${alive ? 'answering' : 'not answering'}${gl?.[1] ? `, ${gl[0]} of its ${gl[1]} WebGL contexts lost` : ''}, ${g}${mem != null ? `, ${mem}% of the memory free` : ''}${heat.now != null ? `, ${heat.now} ${heat.unit}` : ''}` };
    };
    await Promise.all(Array.from({ length: Math.min(heat.most, todo.length) }, async (_, i) => {
      let b = null; // launched for its first chunk, and again for a chunk done again
      try {
        for (;;) {
          while (benched(i)) await sleep(500);
          if (next >= todo.length) break;
          const c = todo[next++];
          holding[i] = true;
          for (let attempt = 1; ; attempt++) {
            const at = { f: c.f0, s: 0, frames: 0 };
            try {
              if (!b) { while (waits(i)) await sleep(500); b = await launch(); }
              await renderChunk(i, b.page, c, at);
              holding[i] = false;
              break;
            } catch (e) {
              done -= at.frames; doneSub -= at.frames * c.sub;
              const alive = !!b && await answers(b.page), st = b ? await stateOf(b, alive) : null, state = st?.text;
              // a page's own error: its seek threw while it answers and its GPU is fine (a WebGL look's own code throws on a lost context)
              const whose = e.encoder ? 'the encoder\'s error' : e.seek && alive && !st.gpu ? 'the page\'s own error' : null;
              const where = `worker ${i + 1}, chunk ${c.k}: ${b ? `frame ${at.f} (${(at.f / FPS).toFixed(2)} s), subframe ${at.s + 1} of ${c.sub}` : 'a fresh browser\'s launch'}`;
              if (b) await retire(b.own, b.page);
              b = null;
              const why = String(e.message).split('\n')[0].trim();
              if (whose || attempt > RETRIES) {
                throw new Error(`${where} failed${whose ? ` (${whose}, which a fresh browser would repeat)` : ` on ${attempt} browsers in turn`}: ${why}${state ? ` (${state})` : ''}. `
                  + `The finished chunks are kept: RESUME=1 goes on from them${whose ? '' : `. \`render.mjs stills <dir> ${+(at.f / FPS).toFixed(3)}\` shows whether the page draws that frame on its own`}`, { cause: e });
              }
              const fewer = attempt >= 2 && heat.shed();
              retried.push(at.f);
              console.log(`${where} failed: ${why}${state ? ` (${state})` : ''}. A fresh browser and the chunk again (${attempt}/${RETRIES})${fewer ? `, with one worker fewer from now on (${fewer[0]} → ${fewer[1]})` : attempt >= 2 ? ', on one worker from now on' : ''}`);
            }
          }
        }
      } finally { await b?.own.close(); }
    }));
    log(true);
    if (retried.length) console.log(`${retried.length === 1 ? 'a chunk done again on a fresh browser once' : `chunks done again on a fresh browser ${retried.length} times`}, failed at frame${retried.length === 1 ? '' : 's'} ${retried.join(', ')}`);
    heat.stop();

    const list = join(segDir, 'list.txt');
    // each chunk's exact length: the concat demuxer otherwise takes the Matroska one, rounded to the
    // millisecond, and short chunks (cut where frames turn fast) added up to 245 frames for 240
    writeFileSync(list, chunks.map((c) => `file '${c.file}'\nduration ${(c.f1 - c.f0) / FPS}`).join('\n'));
    // chapters inside the range, shifted to it: ffmetadata for the container, and a YouTube list
    const chaps = (META.chapters || []).filter((c) => c.t < TO && c.t >= FROM - 1e-9).map((c, i, a) => ({ ...c, s: c.t - FROM, e: (a[i + 1] ? a[i + 1].t : TO) - FROM }));
    let metaFile = null;
    if (chaps.length && (ext === '.mp4' || ext === '.mov')) {
      metaFile = join(segDir, 'chapters.txt');
      writeFileSync(metaFile, ';FFMETADATA1\n' + chaps.map((c) => `[CHAPTER]\nTIMEBASE=1/1000\nSTART=${Math.round(c.s * 1000)}\nEND=${Math.round(c.e * 1000)}\ntitle=${c.title.replace(/[=;#\\\n]/g, ' ')}\n`).join(''));
    }
    // the output's size, worked out once: the scale filters are given it, and the file is checked against it
    const even = (x) => Math.trunc(x / 2) * 2, fit = (x) => (SCALE !== 1 ? even(x * SCALE) : x);
    const gf = Number(process.env.GIF_FPS || 30), gw = Number(process.env.GIF_W || 960);
    const [outW, outH] = ext === '.gif' ? [gw, Math.round(gw * META.height / (2 * META.width)) * 2] : [fit(META.width), fit(META.height)];
    const scale = SCALE !== 1 ? `scale=${outW}:${outH}:flags=lanczos,` : '';
    const tags = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
    // the scale filter drops the primaries and the transfer from the frames, and ProRes, VP9 and x265
    // write what the frames say, not the options: .mov and .webm came out 'unknown' without this
    const colr = 'setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv';
    // ALPHA: ProRes 4444 (profile 4, a 16-bit alpha) and VP9's 4:2:0 with alpha; a scaled film is
    // resized on premultiplied colour too, or its edges pick up the black of the clear pixels beside them
    const [movFmt, movProfile, webmFmt] = ALPHA ? ['yuva444p10le', '4', 'yuva420p'] : ['yuv422p10le', '3', 'yuv420p'];
    const resize = ALPHA && scale ? `format=gbrap16le,premultiply=inplace=1,${scale}unpremultiply=inplace=1,` : scale;
    let venc;
    if (ext === '.gif') {
      venc = ['-filter_complex', `fps=${gf},scale=${outW}:${outH}:flags=lanczos,split[a][b];[a]palettegen=stats_mode=full:max_colors=256[p];[b][p]paletteuse=dither=sierra2_4a`, '-loop', '0'];
    } else if (ext === '.mov') {
      venc = ['-vf', `${resize}scale=out_color_matrix=bt709:out_range=tv,format=${movFmt},${colr}`,
        '-c:v', 'prores_ks', '-profile:v', movProfile, '-vendor', 'apl0', ...tags];
    } else if (ext === '.webm') {
      venc = ['-vf', `${resize}scale=out_color_matrix=bt709:out_range=tv,format=${webmFmt},${colr}`,
        '-c:v', 'libvpx-vp9', '-crf', PREVIEW ? '32' : '18', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', PREVIEW ? '5' : '2', ...tags];
    } else if (process.env.HEVC === '1') {
      venc = ['-vf', `${scale}scale=out_color_matrix=bt709:out_range=tv,format=yuv420p10le,${colr}`,
        '-c:v', 'libx265', '-preset', PREVIEW ? 'fast' : 'slow', '-crf', PREVIEW ? '24' : '16', '-tag:v', 'hvc1',
        '-x265-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited:log-level=error', ...tags];
    } else {
      venc = ['-vf', `${scale}scale=out_color_matrix=bt709:out_range=tv,format=${CHROMA444 ? 'yuv444p' : 'yuv420p'},${colr}`,
        '-c:v', 'libx264', '-preset', PREVIEW ? 'veryfast' : 'slow', '-crf', PREVIEW ? '20' : '14', '-profile:v', CHROMA444 ? 'high444' : 'high', ...tags,
        // the scale filter drops the primaries/transfer tags, so write them into the bitstream
        '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1'];
    }
    const encoded = withAudio ? join(segDir, 'video' + ext) : out;
    await ffmpeg(['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list,
      ...(metaFile && !withAudio ? ['-i', metaFile, '-map', '0:v', '-map_metadata', '1', '-map_chapters', '1'] : []),
      ...venc, ...(ext === '.gif' ? [] : ['-r', String(FPS)]), ...(ext === '.mp4' || ext === '.mov' ? ['-movflags', '+faststart'] : []), encoded]);
    if (withAudio) {
      // A loop rendered whole goes round with its sound, and a fade at its end is a hole every time it
      // comes back: 3 ms at each end there, against a click at the seam. A film that ends, or a range
      // of one, fades in over 20 ms and out over its last 0.6 s.
      const seam = META.loop !== false && F0 === 0 && F1 === Math.round(DUR * FPS);
      const [fadeIn, fadeOut] = seam ? [0.003, 0.003] : [0.02, 0.6];
      let af = `afade=t=in:d=${fadeIn},afade=t=out:st=${Math.max(0, len - fadeOut)}:d=${fadeOut}`;
      if (norm) af = `${norm.filter},aresample=48000,${af}`; // loudnorm works at 192 kHz: back to 48
      await ffmpeg(['-y', '-loglevel', 'error', '-i', encoded, ...src,
        ...(metaFile ? ['-i', metaFile, '-map_metadata', '2', '-map_chapters', '2'] : []),
        '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
        ...(ext === '.webm' ? ['-c:a', 'libopus', '-b:a', '160k'] : ['-c:a', 'aac', '-b:a', '192k']), '-ac', '2', '-ar', '48000',
        '-af', af,
        '-t', String(len), ...(ext === '.webm' ? [] : ['-movflags', '+faststart']), out]);
      if (norm) { // what the file carries, measured on it: the filter's own report is a promise, not a check
        const r = await ffmpeg(['-hide_banner', '-nostats', '-i', out, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] });
        const I = (r.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop()?.match(/-?[\d.]+/)[0], P = (r.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop()?.match(/-?[\d.]+/)[0];
        console.log(`audio: ${norm.from} LUFS (true peak ${norm.peak} dBTP) → ${I ?? '?'} LUFS in the file (true peak ${P ?? '?'} dBTP); target ${norm.target.toFixed(1)}, ${norm.gain === null ? 'the level ridden, not one gain' : `one gain of ${signed(norm.gain)}${norm.held ? ', held by the peak' : ''}`}`);
      }
    }
    // The file against what was asked, read back from it: a render that ended early, came out at the
    // wrong size or lost its sound used to end here all the same, with exit 0
    const gif = ext === '.gif', got = probeFile(out, !['.mp4', '.mov'].includes(ext));
    const v = got.streams.find((s) => s.codec_type === 'video'), n = Number(v?.nb_read_packets ?? v?.nb_frames);
    // a GIF's frames are the fps filter's, which may round one in or out at either end
    const wantN = gif ? Math.round(len * gf) : frames, outFps = gif ? gf : FPS;
    const bad = [];
    if (!v) bad.push('no video in it');
    else {
      if (v.width !== outW || v.height !== outH) bad.push(`${v.width}x${v.height}, not ${outW}x${outH}`);
      if (Math.abs(n - wantN) > (gif ? 1 : 0)) bad.push(`${n} frames, not ${wantN}`);
      const tags = [v.color_primaries, v.color_transfer, v.color_space];
      if (!gif && tags.some((x) => x !== 'bt709')) bad.push(`colour tagged ${tags.join('/')}, not bt709`);
      if (ALPHA && !hasAlpha(v)) bad.push(`no alpha in it (${v.pix_fmt})`);
      // the pixel format the settings ask for: 4:2:0 for H.264 (what every player takes), 4:4:4 for CHROMA=444
      if (ext === '.mp4' && process.env.HEVC !== '1' && v.pix_fmt !== (CHROMA444 ? 'yuv444p' : 'yuv420p')) bad.push(`${v.pix_fmt}, not ${CHROMA444 ? 'yuv444p (CHROMA=444)' : 'yuv420p'}`);
    }
    if (!(Math.abs(got.duration - len) <= 1 / outFps + 0.02)) bad.push(`${got.duration} s long, not ${len}`);
    if (withAudio && !got.streams.some((s) => s.codec_type === 'audio')) bad.push('no sound in it, though AUDIO was given');
    // ALPHA with a page that paints its whole frame gives a film whose alpha is solid: said, not refused
    // (a film may open on a full-frame scene), from the first frame's least alpha
    if (ALPHA && !bad.length) {
      const a = spawnSync('ffmpeg', ['-v', 'error', ...(ext === '.webm' ? ['-c:v', 'libvpx-vp9'] : []), '-i', out, '-frames:v', '1',
        '-vf', 'alphaextract,format=gray,signalstats,metadata=print:key=lavfi.signalstats.YMIN:file=-', '-f', 'null', '-'], { encoding: 'utf8' });
      if (Number(/YMIN=(\d+)/.exec(a.stdout)?.[1]) === 255) console.log('warning: ALPHA=1, but its first frame is opaque all over: does the page draw its backdrop? (#look=transparent draws none)');
    }
    if (bad.length) throw new Error(`${out} is not what was asked: ${bad.join('; ')}. The chunks are kept in ${segDir}; if one of them is at fault, RESUME=1 would reuse it: render again without it`);
    console.log(`checked: ${v.width}x${v.height}, ${n} frames, ${got.duration.toFixed(2)} s${gif ? '' : ', BT.709'}${ALPHA ? ', with alpha' : ''}${withAudio ? ', with sound' : ''}${CHROMA444 ? ', 4:4:4 (a master: deliver the default 4:2:0 file)' : ''}`);
    if (process.env.KEEP !== '1') rmSync(segDir, { recursive: true, force: true });
    console.log(`done in ${((Date.now() - started) / 1000).toFixed(0)}s → ${out}${reused ? ` (${reused} of ${chunks.length} chunks reused)` : ''}`);
    if (heat.peak != null) console.log(`heat: peak ${heat.peak} ${heat.unit}, workers held ${(heat.held / 1000).toFixed(0)}s${heat.adapt ? `, ${heat.fewest === heat.busiest ? heat.fewest : `${heat.fewest} to ${heat.busiest}`} workers` : ''}`);
    if (chaps.length) {
      console.log('chapters, for a YouTube description (it wants the first at 0:00 and each at least 10 s):');
      for (const c of chaps) console.log(`${clock(c.s)} ${c.title}`);
    }
  } else if (mode === 'beats') {
    // 0 only when the page's beats were measured against the track's and land: a run that compared nothing
    // (no AUDIO, no beats.mjs, a page with no B(n), a track with no beat) is exit 2, as for the other checks
    const r = await beatCheck(META, PAGE_BEATS);
    if (!r || (r.ok && !r.n)) { console.log('beats: nothing measured'); process.exitCode = 2; }
    else if (!r.ok) process.exitCode = 1;
  } else {
    console.error('usage: render.mjs stills <dir> t… | sheet <dir> [n] | looks <dir> <t> [preset…] | loopcheck | seekcheck [n] | speeds [out.json] | video <out> [workers] | beats | --selftest');
    process.exitCode = 2;
  }
} finally {
  await browser.close();
}
