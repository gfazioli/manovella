// Blender, headless, for a film's 3D: a model made ready for the page, and a hero shot rendered as frames.
// Run it from the skill's own scripts/ folder (it reads the settings, and runs the blender-*.py beside it):
//
//   node blender.mjs where                          which Blender it found, and its version
//   node blender.mjs prepare <model> <out.glb>      a model as a plain GLB the page loads, and <out.glb>.js beside it
//         --tris 60000        the triangle budget, all meshes together (0: no decimation)
//         --size 1            its longest side, in the scene's units (SPACE frames a model of 1)
//         --texture 2048      the longest side of a texture, in pixels (0: as they are)
//         --static            drop a model's animation, keep its first frame as plain geometry
//         --float             centre it in height as well, instead of standing it on the ground
//   node blender.mjs embed <model.glb>              only the .js beside a GLB that is ready
//   node blender.mjs sample <out.glb>               the Acme Pod, the kit's sample model, built from blender-acme.py. The
//                                                   kit keeps only its script (template/models/acme.glb.js: what a page
//                                                   opened from disk loads); this writes the .glb again beside one
//   node blender.mjs render <model|scene.blend> <outdir>    a hero shot: <outdir>/0001.png… with alpha, and sequence.js
//         --seconds 2 | --frames 1-120    how much. A model: the film's frames, 1 the first. A .blend: --frames are
//                             its own frames (its own range unless given), which at another --fps become as
//                             many film frames as last the same time (1-24 of a 24 fps scene is 60 frames at
//                             60 fps); --seconds is that long from the scene's first frame
//         --fps 60            the film's. A model's animation is imported at it; a .blend made at another rate
//                             keeps its length, each film frame rendered at its own moment of the scene
//         --size 1920x1080    --engine cycles|eevee    --samples 64    --seed 1
//         --shutter 360       degrees, the film's (PROMO_META.shutter); 0: no motion blur
//         --phase 0           the film's SHUTTER_PHASE: 0, minus half the shutter (centred) or minus all of it
//         --pose yaw,pitch,dist,fov    a model's camera, as the page's SPACE.orbit takes it (28,14,2.9,30)
//         --turntable 4       a model turns once in this many seconds (0: it stands still)
//         --tint Accent=#5B5BF7        a material in the brand's colour (repeatable)
//         --opaque            keep the scene's own background (default: a clear one, for the page to lay on its backdrop)
//         --gpu               Cycles on the GPU: faster, and no longer the same pixels as the CPU's
//         --resume            keep the frames already in <outdir>, when they are of this render: the same
//                             model, frames and settings (render.json in the folder says; refused otherwise).
//                             Without it the folder's frames are rendered over from the first
//   node blender.mjs --selftest                     its own checks; with no Blender here, the ones that need none
//
// What the formats are. prepare takes .blend .glb .gltf .fbx .obj .stl .ply .usd .usda .usdc .usdz and
// writes a GLB with nothing a loader needs a decoder for (no Draco, no meshopt): blender-prepare.py's
// header lists the steps. The .js beside it is the same file as a classic script (base64), because a
// film's page is opened from disk and Chrome lets a page from file:// fetch nothing: the page loads it
// with <script src="models/acme.glb.js">, and SPACE.load('models/acme.glb') finds it there.
//
// The hero shot, and whose motion blur it carries. A frame of the sequence is a picture: the engine can
// move it, fade it and blur its move across the frame, but not the motion inside it. So that blur is
// Blender's own, set to the film's shutter (--shutter, --phase): shutter/360 of a frame, opening on the
// frame's moment, which is where render.mjs's subframes lie. The other way, 16 Blender frames a film
// frame for the engine to blend, costs sixteen renders a frame for the same picture. A model that only
// turns or is orbited needs no Blender render at all: the page draws it with three.js (space.js), and
// the engine's own subframes blur it.
//
// Reproducible: Cycles on the CPU, a fixed sample count for every pixel, a seed per frame, the denoiser
// on the CPU, and no date or render time left in the PNGs. The same frame rendered twice on one machine
// is the same file (the selftest checks it). What it costs, a 1920x1080 frame of the sample model, 64
// samples, an M1 Max, 52 °C throughout:
//   Cycles on the CPU (the default)   133 s, on 3 of 10 cores; runs on any machine
//   Cycles with --gpu                 13 s after a first frame of 3 minutes (its kernels, built once); two
//                                     runs differ by a few pixels (94 dB), and by 45 dB from the CPU's
//   --engine eevee                    0.5 s, on the GPU, the same file twice; it has no shadow catcher, so a
//                                     model made a stage here casts no shadow on the ground; on Linux it
//                                     needs a GPU and a display or EGL
//
// Cool, like render.mjs: a third of the cores (THREADS=n for another count), macOS's utility QoS
// (QOS=background | default), below-normal priority elsewhere, and the same thermal governor: the die
// is read every 2 s (thermo.swift beside this file) and above TEMP_MAX (80 °C; 0 turns it off) Blender
// waits between frames until it is 8 °C cooler. One render at a time, as for a film.
//
// What it writes, and where. A render writes only into <outdir>: a .blend's compositor File Output nodes are
// switched off first (they write where the scene says). One render a folder: a second one into the same
// <outdir> stops at once. A frame gets its name (0007.png) only once it is whole, so a stopped render leaves
// nothing --resume could mistake for a frame; SIGINT or SIGTERM stops Blender too. The job's own files
// (its arguments, its report) sit in a folder beside the output while it runs, not in the system's
// temporary folder: a Blender in a sandbox (Flatpak) cannot read that one. Not run under Flatpak.
//
// Blender itself: MANOVELLA_BLENDER for one run, else "blender" in Manovella's settings.json (the
// program, or the .app on macOS), else where each system installs it. It is not a dependency of a
// film: a page with a GLB that is ready needs none. Without it, prepare, sample and render stop with
// exit 3 and say where to get it. Blender 4.2 LTS or later: an older one is refused, by name. Run with
// 4.2.23 and 5.3.0, on macOS.
//
// Blender MCP, optional. An agent with a Blender MCP server (`claude mcp add blender uvx mcp-for-blender`,
// a Blender left open with its add-on) can build or adjust a model in that Blender while the user
// watches, then save a .blend: `prepare` takes it from there. Nothing here needs it or talks to it.
import { spawn, spawnSync, execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants as osc, cpus, homedir, setPriority, tmpdir } from 'node:os';
import { closeSync, constants as fsc, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAC, WIN, which } from './platform.mjs';
import { readSettings, untilde } from './settings.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const MODELS = ['.blend', '.glb', '.gltf', '.fbx', '.obj', '.stl', '.ply', '.usd', '.usda', '.usdc', '.usdz'];
class Stop extends Error { constructor(msg, code = 1) { super(msg); this.code = code; } }

// ---------------------------------------------------------------- Blender, per system
/** The program inside a macOS .app, or the path as it is. */
const program = (p) => (MAC && /\.app\/?$/.test(p) ? join(p, 'Contents', 'MacOS', 'Blender') : p);
const isFile = (p) => { try { return statSync(p).isFile(); } catch { return false; } };
function candidates() {
  if (MAC) return ['/Applications/Blender.app', join(homedir(), 'Applications', 'Blender.app')].map(program).concat(which('blender') || []);
  if (WIN) {
    const out = [];
    for (const base of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)']].filter(Boolean)) {
      const dir = join(base, 'Blender Foundation');
      let names = []; try { names = readdirSync(dir); } catch { /* not installed there */ }
      // "Blender 5.3" before "Blender 4.2": the newest first
      names.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      for (const n of names) out.push(join(dir, n, 'blender.exe'));
    }
    return out.concat(which('blender') || []);
  }
  return [which('blender'), '/usr/bin/blender', '/usr/local/bin/blender', '/snap/bin/blender', '/opt/blender/blender',
    '/var/lib/flatpak/exports/bin/org.blender.Blender'].filter(Boolean);
}
const INSTALL = MAC ? 'https://www.blender.org/download/ (or `brew install --cask blender`)'
  : WIN ? 'https://www.blender.org/download/ (or `winget install BlenderFoundation.Blender`)'
    : 'https://www.blender.org/download/ (or `sudo snap install blender --classic`, or your distribution\'s package)';
/** { bin, version, from } or a Stop with exit 3 that says what is needed. */
function findBlender(env = process.env, settings = readSettings()) {
  const named = env.MANOVELLA_BLENDER ? ['MANOVELLA_BLENDER', env.MANOVELLA_BLENDER]
    : typeof settings.blender === 'string' && settings.blender.trim() ? ['"blender" in settings.json', settings.blender.trim()] : null;
  if (named) {
    const bin = program(resolve(untilde(named[1])));
    if (!isFile(bin)) throw new Stop(`${named[0]} names ${named[1]}, which is not there`, 3);
    return { bin, from: named[0], version: versionOf(bin) };
  }
  const tried = [...new Set(candidates())];
  const bin = tried.find(isFile);
  if (!bin) {
    throw new Stop(`Blender is not installed here (looked for ${tried.join(', ') || 'blender on the PATH'}).\n`
      + `It is free (GPL), a download of about 400 MB, 1 GB installed: ${INSTALL}.\n`
      + 'Installed somewhere else: name it with MANOVELLA_BLENDER=<path>, or "blender": "<path>" in Manovella\'s settings.json.\n'
      + 'A film whose model is already an uncompressed GLB needs no Blender: the page draws it with three.js (a Draco- or meshopt-compressed one goes through prepare).', 3);
  }
  return { bin, from: 'found', version: versionOf(bin) };
}
// The oldest Blender the scripts run on, 4.2 LTS: the Khronos PBR Neutral view and Mesh.set_sharp_from_angle
// came with 4.1, EEVEE's present engine with 4.2 (BLENDER_EEVEE_NEXT until 4.5, BLENDER_EEVEE again from 5.0:
// blender-render.py picks). Run with 4.2.23 and 5.3.0; an older one is refused by name, not left to fail
// inside a script.
const OLDEST = [4, 2];
function versionOf(bin) {
  const r = spawnSync(bin, ['--version'], { encoding: 'utf8' });
  const m = /Blender (\d+)\.(\d+)(?:\.(\d+))?/.exec(r.stdout || '');
  if (!m) throw new Stop(`${bin} did not answer --version as Blender does${r.error ? `: ${r.error.message}` : ''}`, 3);
  const v = m.slice(1, 4).map((x) => Number(x || 0));
  if (v[0] < OLDEST[0] || (v[0] === OLDEST[0] && v[1] < OLDEST[1])) {
    throw new Stop(`Blender ${v.join('.')} at ${bin} is older than ${OLDEST.join('.')}, the oldest these scripts run on: install a newer one (${INSTALL}), or name one with MANOVELLA_BLENDER=<path> or "blender" in Manovella's settings.json`, 3);
  }
  return v;
}

// ---------------------------------------------------------------- heat
// thermometer() is a copy of render.mjs's (render.mjs is copied into a film's src/ and imports nothing, so
// the two cannot share a module): the same sensors, and on macOS the same compiled helper, kept in the
// same cache folder under the same name, so whichever ran first built it for both. The numbers are the
// same by copy too (TEMP_MAX 80, back 8 °C under it). The governor itself is not shared: render.mjs holds
// its own workers between frames; this one writes a file Blender waits on (render(), below).
const QOS = process.env.QOS || 'utility';
const THREADS = Math.max(1, Number(process.env.THREADS) || Math.round(cpus().length / 3));
function thermometer() {
  if (process.platform === 'linux') {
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
  if (!MAC) return null;
  const src = join(HERE, 'thermo.swift');
  if (existsSync(src)) {
    const dir = join(homedir(), 'Library', 'Caches', 'film-render');
    const bin = join(dir, 'thermo-' + createHash('sha1').update(readFileSync(src)).digest('hex').slice(0, 10));
    if (!existsSync(bin)) {
      console.log('heat: compiling the thermometer, once (scripts/thermo.swift)');
      mkdirSync(dir, { recursive: true }); spawnSync('swiftc', ['-O', src, '-o', bin], { stdio: 'ignore' });
    }
    if (existsSync(bin)) return { unit: '°C', read: () => new Promise((res) => execFile(bin, (e, out) => res(e ? null : Number((out.match(/max ([\d.]+)/) || [])[1]) || null))) };
  }
  const js = 'ObjC.import("Foundation"); $.NSProcessInfo.processInfo.thermalState';
  return { unit: 'state', read: () => new Promise((res) => execFile('osascript', ['-l', 'JavaScript', '-e', js], (e, out) => res(e ? null : Number(out)))) };
}

/** Blender in the background on `scripts`, with `args` as a JSON file: its lines that start with
 *  MANOVELLA go to onSay, the rest is kept and shown only if it fails (VERBOSE=1 shows it all).
 *  beside: a folder Blender can see, where the job's own files go (its arguments, its report): the
 *  output's, not the system's temporary folder, which a Blender in a sandbox (Flatpak) has one of its own.
 *  A SIGINT or SIGTERM to this process is passed on to Blender and waited for: it is never left running
 *  alone, without the governor that holds it. */
async function runBlender(bl, { file, scripts, args, beside, onSay = () => {} }) {
  mkdirSync(beside, { recursive: true });
  const work = mkdtempSync(join(beside, '.manovella-job-'));
  let child = null, stopped = null;
  const pass = (sig) => {
    stopped = sig;
    if (!child) return;
    try { child.kill(sig); } catch { /* gone already */ }
    setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* gone */ } }, 5000).unref(); // a Blender that does not answer
  };
  const onInt = () => pass('SIGINT'), onTerm = () => pass('SIGTERM');
  process.on('SIGINT', onInt); process.on('SIGTERM', onTerm);
  try {
    const argsFile = join(work, 'args.json'), report = join(work, 'report.json');
    writeFileSync(argsFile, JSON.stringify({ ...args, report }));
    // a model from somewhere else never runs its own scripts (--disable-autoexec), and no user add-on is loaded
    const argv = ['-b', '--factory-startup', '--disable-autoexec', '-noaudio', '--python-exit-code', '1', '-t', String(THREADS),
      ...(file ? [file] : []), ...scripts.flatMap((s) => ['-P', resolve(HERE, s)]), '--', argsFile];
    const [cmd, full] = MAC && QOS !== 'default' ? ['taskpolicy', ['-c', QOS, bl.bin, ...argv]] : [bl.bin, argv]; // taskpolicy becomes Blender: one process, one pid
    let log = '';
    const code = await new Promise((res, rej) => {
      const p = child = spawn(cmd, full, { stdio: ['ignore', 'pipe', 'pipe'] });
      if (stopped) pass(stopped); // asked to stop before it had started
      if (!MAC && QOS !== 'default') { try { setPriority(p.pid, osc.priority.PRIORITY_BELOW_NORMAL); } catch { /* not allowed here: normal priority */ } }
      const take = () => { // a stream's lines, whole: each stream keeps its own unfinished one
        let part = '';
        return (d) => {
          part += d;
          const lines = part.split(/\r?\n/); part = lines.pop();
          for (const l of lines) {
            let said = null;
            if (l.startsWith('MANOVELLA ')) { try { said = JSON.parse(l.slice(10)); } catch { /* not ours after all */ } }
            if (said) onSay(said); else { log += l + '\n'; if (process.env.VERBOSE === '1') console.log(l); }
          }
        };
      };
      p.stdout.on('data', take()); p.stderr.on('data', take());
      p.on('error', rej); p.on('close', res);
    });
    if (stopped) throw new Stop(`stopped (${stopped}): Blender was stopped with it`, stopped === 'SIGINT' ? 130 : 143);
    if (code !== 0 || !existsSync(report)) {
      const tail = log.trim().split('\n').filter((l) => !/^(Blender \d|Read prefs|Blender quit)|\| INFO|DeprecationWarning|^\s+\w+\.use_nodes = /.test(l)).slice(-12).join('\n');
      throw new Stop(`Blender ${bl.version.join('.')} stopped (exit ${code}):\n${tail}`);
    }
    return JSON.parse(readFileSync(report, 'utf8'));
  } finally {
    process.off('SIGINT', onInt); process.off('SIGTERM', onTerm);
    rmSync(work, { recursive: true, force: true });
  }
}

// One render a folder. A second one would write the same frames and take the first one's governor away.
// The lock is render.mjs's: on macOS the kernel's (open(2) with O_EXLOCK, held while the process lives
// and gone with it however it ends); elsewhere a file with the holder's pid, taken over when that
// process is gone and removed at exit. Returns what gives it back, for the render's end.
const O_EXLOCK = 0x20; // <sys/fcntl.h>
function lockFolder(dir) {
  const file = join(dir, '.lock');
  const busy = (who = '') => new Stop(`another blender.mjs render is writing into ${dir}${who}: wait for it, or give this one a folder of its own`);
  if (MAC) {
    let fd; try { fd = openSync(file, fsc.O_RDWR | fsc.O_CREAT | fsc.O_NONBLOCK | O_EXLOCK); } catch (e) { throw e.code === 'EAGAIN' ? busy() : e; }
    return () => closeSync(fd); // held while it is open: by this render, or until the process ends, however it ends
  }
  const alive = (pid) => { if (pid === process.pid) return false; try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      writeFileSync(file, String(process.pid), { flag: 'wx' });
      const mine = () => { try { if (readFileSync(file, 'utf8') === String(process.pid)) unlinkSync(file); } catch { /* gone */ } };
      process.on('exit', mine);
      return () => { mine(); process.off('exit', mine); };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let pid = 0; try { pid = Number(readFileSync(file, 'utf8')); } catch { /* removed meanwhile */ }
      if (pid && alive(pid)) throw busy(` (process ${pid} holds ${file}; if no render is running, delete that file)`);
      try { unlinkSync(file); } catch { /* another took it over first: the next attempt says so */ }
    }
  }
  throw busy();
}

// ---------------------------------------------------------------- a GLB, read here
/** What a GLB holds, from its own JSON: meshes, triangles, materials, animations (name, seconds), textures. */
function readGLB(file) {
  const b = readFileSync(file);
  if (b.length < 20 || b.readUInt32LE(0) !== 0x46546C67) throw new Stop(`${file} is not a GLB (no glTF header)`);
  const len = b.readUInt32LE(12);
  if (b.readUInt32LE(16) !== 0x4E4F534A) throw new Stop(`${file}: its first chunk is not JSON`);
  const j = JSON.parse(b.subarray(20, 20 + len).toString('utf8'));
  const acc = j.accessors || [];
  const of = (m) => (m.primitives || []).reduce((sum, p) => sum + ((p.mode ?? 4) === 4 ? (p.indices != null ? acc[p.indices].count : acc[p.attributes.POSITION].count) / 3 : 0), 0);
  // counted a node, as they are drawn and as blender-prepare.py counts them: a mesh two nodes share is drawn twice
  const tris = (j.nodes || []).reduce((sum, nd) => sum + (nd.mesh != null ? of(j.meshes[nd.mesh]) : 0), 0);
  return {
    bytes: b.length, triangles: Math.round(tris), meshes: (j.meshes || []).length,
    materials: (j.materials || []).map((m) => m.name),
    animations: (j.animations || []).map((a) => ({ name: a.name, seconds: Math.max(0, ...a.samplers.map((s) => acc[s.input].max?.[0] ?? 0)) })),
    textures: (j.images || []).length,
    needs: (j.extensionsRequired || []),
  };
}
/** The GLB as a classic script beside it: the page loads it with <script src>, SPACE.load finds it by its file name. */
function embed(glb) {
  const out = glb + '.js', name = basename(glb);
  writeFileSync(out, `/* ${name} for a page opened from disk (file:// fetches nothing): blender.mjs wrote it, SPACE.load('…/${name}') reads it */\n`
    + `(window.SPACE_ASSETS = window.SPACE_ASSETS || {})[${JSON.stringify(name)}] = "${readFileSync(glb).toString('base64')}";\n`);
  return out;
}
/** A PNG without its text chunks, for Cycles' sake. Blender's own stamps (date, time, file, host) are
 *  switched off at the source, in blender-render.py (every use_stamp_*), and EEVEE then writes none. But
 *  Cycles adds four fields of its own to every render result, cycles.<ViewLayer>.samples, .total_time,
 *  .render_time and .synchronization_time, whatever those switches say: tried in Blender 5.3 with every
 *  use_stamp_* off, with metadata_input set to STRIPS, and saving the result with Image.save_render instead
 *  of write_still (a PNG's image settings have no metadata option). The times differ at each render, so
 *  the same frame was the same pixels in two different files. They are taken out here. */
function plainPNG(file) {
  const b = readFileSync(file), keep = [b.subarray(0, 8)];
  let dropped = false;
  for (let i = 8; i < b.length;) {
    const n = b.readUInt32BE(i), type = b.toString('latin1', i + 4, i + 8);
    if (['tEXt', 'zTXt', 'iTXt', 'tIME'].includes(type)) dropped = true; else keep.push(b.subarray(i, i + 12 + n));
    i += 12 + n;
  }
  if (dropped) writeFileSync(file, Buffer.concat(keep));
}
/** Whether a file is a whole PNG of the size asked: its signature, its header, and its last chunk in place
 *  (a render stopped while Blender wrote a frame leaves the start of one). */
function wholePNG(file, size) {
  let b; try { b = readFileSync(file); } catch { return false; }
  if (b.length < 57 || b.readUInt32BE(0) !== 0x89504E47 || b.readUInt32BE(4) !== 0x0D0A1A0A || b.toString('latin1', 12, 16) !== 'IHDR') return false;
  if (size && (b.readUInt32BE(16) !== size[0] || b.readUInt32BE(20) !== size[1])) return false;
  return b.subarray(b.length - 12).equals(Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82]));
}
const kb = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`);

// ---------------------------------------------------------------- the command line
function parse(argv, takes) {
  const pos = [], o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { pos.push(a); continue; }
    const k = a.slice(2);
    if (!(k in takes)) throw new Stop(`no option ${a} here (${Object.keys(takes).map((x) => '--' + x).join(' ')})`, 2);
    if (takes[k] === false) { o[k] = true; continue; }
    const v = argv[++i];
    if (v === undefined) throw new Stop(`${a} needs a value`, 2);
    if (takes[k] === 'many') (o[k] ||= []).push(v); else o[k] = v;
  }
  return { pos, o };
}
const num = (v, d, what) => { if (v === undefined) return d; const n = Number(v); if (!Number.isFinite(n)) throw new Stop(`${what} is a number: ${v}`, 2); return n; };
function modelArg(p, what = 'a model') {
  if (!p) throw new Stop(`name ${what}`, 2);
  const f = resolve(p), ext = extname(f).toLowerCase();
  if (!MODELS.includes(ext)) throw new Stop(`${p}: not a model this takes (${MODELS.join(' ')})`, 2);
  if (!isFile(f)) throw new Stop(`${p}: no such file`, 2);
  return { file: f, blend: ext === '.blend' };
}

async function prepare(argv, { sample = false } = {}) {
  const { pos, o } = parse(argv, { tris: 1, size: 1, texture: 1, static: false, float: false });
  const src = sample ? null : modelArg(pos[0]);
  const outArg = pos[sample ? 0 : 1];
  if (!outArg || extname(outArg).toLowerCase() !== '.glb') throw new Stop(`usage: blender.mjs ${sample ? 'sample' : 'prepare <model>'} <out.glb>`, 2);
  const out = resolve(outArg);
  const bl = findBlender();
  mkdirSync(dirname(out), { recursive: true });
  const r = await runBlender(bl, {
    file: src?.blend ? src.file : null, beside: dirname(out),
    scripts: sample ? ['blender-acme.py', 'blender-prepare.py'] : ['blender-prepare.py'],
    args: { input: src && !src.blend ? src.file : null, out, name: sample ? 'Acme Pod' : basename(outArg, '.glb'),
      tris: num(o.tris, sample ? 0 : 60000, '--tris'), size: num(o.size, 1, '--size'), texture: num(o.texture, 2048, '--texture'),
      static: !!o.static, ground: !o.float },
  });
  const g = readGLB(out), js = embed(out);
  console.log(`${basename(out)}: ${g.triangles.toLocaleString('en')} triangles${r.tris_in !== g.triangles ? ` (from ${r.tris_in.toLocaleString('en')})` : ''} in ${g.meshes} meshes, ${kb(g.bytes)}; ${r.size.map((v) => +v.toFixed(3)).join(' x ')} (wide, high, deep)`);
  console.log(`  materials: ${g.materials.join(', ') || 'none'}${g.textures ? `; ${g.textures} textures` : ''}`);
  console.log(`  ${g.animations.length ? 'animations: ' + g.animations.map((a) => `${a.name} ${a.seconds.toFixed(2)} s`).join(', ') : 'no animation: plain geometry, transforms applied'}`);
  for (const n of r.notes) console.log(`  note: ${n}`);
  if (g.needs.length) console.log(`  warning: the file requires ${g.needs.join(', ')}, which the page's loader may not have`);
  console.log(`  and ${basename(js)} beside it (${kb(statSync(js).size)}): <script src="…/${basename(js)}"></script>, then SPACE.load('…/${basename(out)}')`);
  return { out, glb: g, report: r };
}

// render's options, each read where it is typed: undefined when it was not given
function parseFrames(v) {
  if (!v) return undefined;
  const m = /^(\d+)(?:-(\d+))?$/.exec(v);
  if (!m || (m[2] && Number(m[2]) < Number(m[1]))) throw new Stop(`--frames is a frame or a range, 1-120: ${v}`, 2);
  return [Number(m[1]), Number(m[2] ?? m[1])];
}
function parseSize(v) {
  if (!v) return undefined;
  const m = /^(\d+)x(\d+)$/.exec(v);
  if (!m) throw new Stop(`--size is WxH, 1920x1080: ${v}`, 2);
  return [Number(m[1]), Number(m[2])];
}
function parsePose(v) {
  if (!v) return undefined;
  const n = v.split(',').map(Number);
  if (n.length !== 4 || n.some((x) => !Number.isFinite(x))) throw new Stop(`--pose is yaw,pitch,dist,fov: ${v}`, 2);
  return { yaw: n[0], pitch: n[1], dist: n[2], fov: n[3] };
}
function parseTint(list = []) {
  const tint = {};
  for (const t of list) {
    const m = /^(.+)=#?([0-9a-f]{6})$/i.exec(t);
    if (!m) throw new Stop(`--tint is Material=#RRGGBB: ${t}`, 2);
    tint[m[1]] = [0, 2, 4].map((i) => parseInt(m[2].slice(i, i + 2), 16));
  }
  return tint;
}
/** The film's shutter and its phase as Blender has them: it opens its shutter on the frame, round it, or
 *  before it, the three phases a film's SHUTTER_PHASE can match. */
function parseShutter(s, ph) {
  const shutter = num(s, 360, '--shutter'), phase = num(ph, 0, '--phase');
  if (!(shutter >= 0 && shutter <= 360)) throw new Stop(`--shutter is in degrees, 0 to 360: ${s}`, 2);
  const position = phase === 0 ? 'START' : Math.abs(phase + shutter / 2) < 1e-6 ? 'CENTER' : Math.abs(phase + shutter) < 1e-6 ? 'END' : null;
  if (!position) throw new Stop(`--phase ${phase}: Blender's shutter opens on the frame (0), centred on it (${-shutter / 2}) or ends on it (${-shutter}); give the film one of those`, 2);
  return { shutter, phase, position };
}

async function render(argv) {
  const { pos, o } = parse(argv, { seconds: 1, frames: 1, fps: 1, size: 1, engine: 1, samples: 1, seed: 1, shutter: 1, phase: 1, pose: 1, turntable: 1, tint: 'many', opaque: false, gpu: false, resume: false });
  const src = modelArg(pos[0], 'a model or a .blend');
  if (!pos[1]) throw new Stop('usage: blender.mjs render <model|scene.blend> <outdir> [options]', 2);
  const out = resolve(pos[1]);
  const fps = num(o.fps, src.blend ? undefined : 60, '--fps');
  if (src.blend && o.turntable !== undefined) throw new Stop('--turntable turns a model on the stage made for it; a .blend is rendered with its own animation', 2);
  if (src.blend && o.pose) throw new Stop('--pose places the camera made for a model; a .blend is rendered through its own', 2);
  const turntable = num(o.turntable, src.blend ? 0 : 4, '--turntable');
  let frames = parseFrames(o.frames);
  // --seconds: for a model, the film's frames 1 to seconds x fps; for a .blend, that many seconds of the scene
  // from its first frame, counted in Blender, which knows the scene's rate (read here as the scene's own
  // frames, a 24 fps scene at --fps 60 --seconds 0.1 came out as 15 frames from frame 1, not 6 from its start)
  const seconds = !frames && o.seconds ? num(o.seconds, 0, '--seconds') : null;
  if (seconds != null && !(seconds > 0)) throw new Stop(`--seconds is a length, above 0: ${o.seconds}`, 2);
  if (seconds != null && !src.blend) frames = [1, Math.max(1, Math.round(seconds * fps))];
  if (!frames && !src.blend) frames = [1, Math.max(1, Math.round((turntable || 2) * fps))]; // a .blend with neither: its own range
  const { shutter, phase, position } = parseShutter(o.shutter, o.phase);
  const size = parseSize(o.size) || (src.blend ? undefined : [1920, 1080]), pose = parsePose(o.pose), tint = parseTint(o.tint);
  const engine = o.engine?.toLowerCase();
  if (engine && !['cycles', 'eevee'].includes(engine)) throw new Stop(`--engine is cycles or eevee: ${o.engine}`, 2);
  const bl = findBlender();
  mkdirSync(out, { recursive: true });
  const release = lockFolder(out); // before a frame or the governor's file is touched: a second render here stops at once
  try {
    // What these frames are frames of: the model's bytes, every setting that changes a pixel, the script and
    // the Blender. --resume keeps the frames in the folder only when all of it is what it was; a render
    // without it starts the folder over. Without this a range rendered again with other frames, another
    // model or other samples kept the old pictures under the new names.
    const job = { input: { name: basename(src.file), sha1: createHash('sha1').update(readFileSync(src.file)).digest('hex') },
      frames: frames || null, seconds: frames ? null : seconds, fps: fps ?? null, size: size || null, engine: engine || null, samples: num(o.samples, 64, '--samples'), seed: num(o.seed, 1, '--seed'),
      shutter, position, pose: pose || null, turntable, tint, opaque: !!o.opaque, gpu: !!o.gpu,
      script: createHash('sha1').update(readFileSync(join(HERE, 'blender-render.py'))).digest('hex'), blender: bl.version.join('.') };
    const manifest = join(out, 'render.json'), isFrame = (n) => /^\d{4}\.png$/.test(n), isPart = (n) => /^\.\d{4}\.part\.png$/.test(n);
    const listed = readdirSync(out);
    if (o.resume) {
      let prior = null; try { prior = readFileSync(manifest, 'utf8'); } catch { /* none */ }
      if (prior !== JSON.stringify(job)) {
        throw new Stop(prior ? `--resume, but the model or a setting is not what the frames in ${out} were rendered with: render without --resume` : `--resume, but ${out} has no render.json: its frames are of an unknown render (render without --resume)`, 2);
      }
    } else {
      for (const n of listed.filter((x) => isFrame(x) || x === 'sequence.js')) rmSync(join(out, n), { force: true });
      writeFileSync(manifest, JSON.stringify(job));
    }
    for (const n of listed.filter(isPart)) rmSync(join(out, n), { force: true }); // what a stopped render was writing
    for (const n of listed.filter(isFrame)) if (o.resume && !wholePNG(join(out, n), size)) rmSync(join(out, n), { force: true }); // a frame cut short some other way: rendered again
    // the folder is this render's now (the lock): a hold file in it is of one that died, and no Blender waits on it
    for (const n of listed.filter((x) => x.startsWith('.hold-'))) rmSync(join(out, n), { force: true });
    const hold = join(out, `.hold-${process.pid}`); // this job's own: no other render's governor clears it

    // the thermal governor: while the die is above TEMP_MAX the hold file is there, and Blender waits between frames
    const TMAX = Number(process.env.TEMP_MAX ?? 80), thermo = TMAX > 0 ? thermometer() : null;
    const heat = { hot: false, now: null, peak: null, held: 0, since: 0 };
    let governor = null;
    if (thermo) {
      const limit = thermo.unit === '°C' ? TMAX : 2, back = thermo.unit === '°C' ? TMAX - 8 : 1;
      const tick = async () => {
        const v = await thermo.read();
        if (v == null) return;
        heat.now = v; heat.peak = Math.max(heat.peak ?? v, v);
        if (!heat.hot && v >= limit) { heat.hot = true; heat.since = Date.now(); writeFileSync(hold, ''); console.log(`heat: ${v} ${thermo.unit} >= ${limit}, Blender holding after this frame`); }
        else if (heat.hot && v <= back) { heat.hot = false; heat.held += Date.now() - heat.since; rmSync(hold, { force: true }); console.log(`heat: ${v} ${thermo.unit}, resuming`); }
      };
      await tick();
      governor = setInterval(tick, 2000);
      console.log(`Blender ${bl.version.join('.')}, ${THREADS} threads, QoS ${MAC ? QOS : 'below normal'}, governor at ${limit} ${thermo.unit}${heat.now != null ? ` (now ${heat.now})` : ''}`);
    } else console.log(`Blender ${bl.version.join('.')}, ${THREADS} threads, QoS ${MAC ? QOS : 'below normal'}, no thermal governor${TMAX > 0 ? ' (no thermometer here)' : ''}`);

    const started = Date.now(), bad = [];
    let done = 0, total = null, r;
    try {
      r = await runBlender(bl, {
        file: src.blend ? src.file : null, scripts: ['blender-render.py'], beside: out,
        args: { input: src.blend ? null : src.file, out, frames, seconds: frames ? null : seconds, fps, size, engine, samples: job.samples, seed: job.seed,
          shutter, position, pose, turntable, tint, opaque: !!o.opaque, gpu: !!o.gpu, resume: !!o.resume, hold },
        onSay: (m) => {
          if (m.note) console.log(`note: ${m.note}`);
          if (m.count) total = m.count;
          if (m.frame == null) return;
          done++;
          // a frame takes its name once it is whole: a stopped render leaves no half-written 0007.png for --resume to keep
          if (m.file && !wholePNG(m.file, size)) { bad.push(m.name); rmSync(m.file, { force: true }); }
          else if (m.file) { plainPNG(m.file); renameSync(m.file, join(out, m.name)); }
          console.log(`frame ${m.frame}${total ? ` (${done}/${total})` : ''}: ${m.reused ? 'kept' : m.seconds + ' s'}${heat.now != null ? `, ${heat.now} ${thermo.unit}` : ''}`);
        },
      });
    } finally {
      if (governor) clearInterval(governor);
      rmSync(hold, { force: true });
    }
    const missing = Array.from({ length: r.frames }, (_, i) => `${String(i + 1).padStart(4, '0')}.png`).filter((n) => !wholePNG(join(out, n), size));
    if (bad.length || missing.length) throw new Stop(`${[...new Set([...bad, ...missing])].join(', ')}: not written whole. The rest is kept: render again with --resume`);
    if (heat.hot) heat.held += Date.now() - heat.since;
    const name = basename(out), first = readFileSync(join(out, '0001.png'));
    const [w, h] = [first.readUInt32BE(16), first.readUInt32BE(20)], alpha = first[25] === 6 && r.transparent; // --opaque: RGBA still, all of it solid
    // the sequence as a classic script, for the page: <script src="<dir>/sequence.js">, then SPACE.sequence('<name>')
    const seq = { name, frames: r.frames, fps: r.fps, width: w, height: h, alpha, shutter: r.shutter, phase, engine: r.engine, samples: r.samples, seed: r.seed, blender: r.blender };
    writeFileSync(join(out, 'sequence.js'), `/* a hero shot rendered by blender.mjs: SPACE.sequence(${JSON.stringify(name)}) draws frame floor(t * fps) of it */\n(window.SPACE_SEQUENCES = window.SPACE_SEQUENCES || {})[${JSON.stringify(name)}] = ${JSON.stringify(seq)};\n`);
    const took = r.seconds.length ? r.seconds.reduce((a, b) => a + b, 0) / r.seconds.length : 0;
    console.log(`${r.frames} frames at ${r.fps} fps (${(r.frames / r.fps).toFixed(2)} s), ${w}x${h}${alpha ? ' with alpha' : ''}, ${r.engine === 'CYCLES' ? `Cycles on the ${r.device === 'CPU' ? 'CPU' : `GPU (${r.device})`}, ${r.samples} samples, seed ${r.seed}` : `EEVEE, ${r.samples} samples`}, shutter ${r.shutter}° (${r.position.toLowerCase()}) → ${out}`);
    if (r.clips.length) console.log(`  its own animation: ${r.clips.map((c) => `${c.name} ${c.seconds.toFixed(2)} s`).join(', ')}${r.scene_fps !== r.fps ? ` (a scene at ${+r.scene_fps.toFixed(3)} fps, each film frame taken at its own moment of it)` : ''}`);
    console.log(`  ${took.toFixed(1)} s a frame, ${((Date.now() - started) / 1000).toFixed(0)} s in all${heat.peak != null ? `; heat: peak ${heat.peak} ${thermo.unit}, held ${(heat.held / 1000).toFixed(0)} s` : ''}`);
    console.log(`  in the page: <script src="${name}/sequence.js"></script>, const HERO = await SPACE.sequence('${name}') in window.ready, HERO.draw(ctx, (opts.frame ?? t) - t0, { x, y, w, h }) in seek(t, opts)`);
    if (r.shutter && r.fps) console.log(`  its motion blur is Blender's, ${r.shutter}° of a frame: give the film the same (PROMO_META.shutter ${r.shutter}${phase ? `, shutterPhase ${phase}` : ''}) and the same fps`);
    return { out, seq, report: r };
  } finally { release(); }
}

// ---------------------------------------------------------------- its own checks
async function selftest() {
  let n = 0;
  const ok = (cond, what) => { if (!cond) throw new Stop(`selftest: ${what}`); n++; };
  const dir = mkdtempSync(join(tmpdir(), 'manovella-blender-test-'));
  try {
    // 1. without Blender: the parts that need none
    const tiny = { asset: { version: '2.0' }, nodes: [{ mesh: 0 }, { mesh: 0 }, {}], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }],
      accessors: [{ count: 4 }, { count: 6 }, { count: 2, max: [1.5] }], materials: [{ name: 'Accent' }],
      animations: [{ name: 'Dial', samplers: [{ input: 2 }], channels: [] }] };
    let json = Buffer.from(JSON.stringify(tiny)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
    const head = Buffer.alloc(20); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + json.length, 8); head.writeUInt32LE(json.length, 12); head.writeUInt32LE(0x4E4F534A, 16);
    const glb = join(dir, 'tiny.glb'); writeFileSync(glb, Buffer.concat([head, json]));
    const g = readGLB(glb);
    ok(g.triangles === 4 && g.meshes === 1 && g.materials[0] === 'Accent' && g.animations[0].name === 'Dial' && g.animations[0].seconds === 1.5, `a GLB is read: its triangles as drawn (a mesh two nodes share, twice), materials, animations: ${g.triangles}`);
    const js = embed(glb), box = {};
    new Function('window', readFileSync(js, 'utf8'))(box);
    ok(Buffer.from(box.SPACE_ASSETS['tiny.glb'], 'base64').equals(readFileSync(glb)), 'the .js beside a GLB holds the GLB, byte for byte');
    let said = null; try { findBlender({ MANOVELLA_BLENDER: join(dir, 'no-blender') }, {}); } catch (e) { said = e; }
    ok(said?.code === 3 && /MANOVELLA_BLENDER/.test(said.message), 'a Blender named and missing stops with exit 3 and says which');
    said = null; try { findBlender({}, { blender: join(dir, 'no-blender') }); } catch (e) { said = e; }
    ok(said?.code === 3 && /settings\.json/.test(said.message), 'the "blender" setting is read');
    if (!WIN) { // a program that answers --version as a Blender of 2023 would
      const old = join(dir, 'old-blender'); writeFileSync(old, '#!/bin/sh\necho "Blender 3.6.5"\n', { mode: 0o755 });
      said = null; try { findBlender({ MANOVELLA_BLENDER: old }, {}); } catch (e) { said = e; }
      ok(said?.code === 3 && /Blender 3\.6\.5 .* is older than 4\.2/.test(said.message), `a Blender older than the scripts run on is refused, by its version: ${said?.message}`);
    }
    said = null; try { await render([glb, join(dir, 'x'), '--phase', '-45']); } catch (e) { said = e; }
    ok(said?.code === 2 && /--phase/.test(said.message), 'a shutter phase Blender cannot match is refused before Blender starts');

    // 2. with Blender
    let bl; try { bl = findBlender(); } catch (e) {
      if (e.code !== 3) throw e;
      console.log(`blender.mjs --selftest: ${n} checks that need no Blender passed; the rest is skipped:\n${e.message}`);
      return;
    }
    console.log(`Blender ${bl.version.join('.')} at ${bl.bin} (${bl.from})`);
    const quiet = async (fn) => { const log = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = log; } };
    const acme = await quiet(() => prepare([join(dir, 'acme.glb')], { sample: true }));
    ok(acme.glb.triangles > 2000 && acme.glb.triangles < 30000, `the sample is a model: ${acme.glb.triangles} triangles`);
    ok(['Shell', 'Band', 'Metal', 'Rubber', 'Accent'].every((m) => acme.glb.materials.includes(m)), `its materials keep their names: ${acme.glb.materials}`);
    ok(acme.glb.animations.length === 1 && acme.glb.animations[0].name === 'Dial' && Math.abs(acme.glb.animations[0].seconds - 1.5) < 0.05, `its animation is Dial, 1.5 s: ${JSON.stringify(acme.glb.animations)}`);
    ok(Math.abs(Math.max(...acme.report.size) - 1) < 1e-3, `its longest side is 1: ${acme.report.size}`);
    ok(acme.glb.bytes < 400e3 && !acme.glb.needs.length, `it is small and needs no decoder: ${acme.glb.bytes} bytes`);
    // another format, over the budget: a sphere of 79,600 triangles written here as an .obj, three units across, off centre
    const N = 200, v = [], f = [];
    for (let i = 0; i <= N; i++) for (let k = 0; k < N; k++) { const a = Math.PI * i / N, b = 2 * Math.PI * k / N; v.push(`v ${(5 + 1.5 * Math.sin(a) * Math.cos(b)).toFixed(5)} ${(1.5 * Math.cos(a)).toFixed(5)} ${(1.5 * Math.sin(a) * Math.sin(b)).toFixed(5)}`); }
    for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const p = i * N + k + 1, q = i * N + (k + 1) % N + 1; if (i > 0) f.push(`f ${p} ${q} ${q + N}`); if (i < N - 1) f.push(`f ${p} ${q + N} ${p + N}`); }
    writeFileSync(join(dir, 'ball.obj'), v.concat(f).join('\n') + '\n');
    const ball = await quiet(() => prepare([join(dir, 'ball.obj'), join(dir, 'ball.glb'), '--tris', '5000']));
    ok(ball.report.tris_in === f.length, `an .obj is imported whole: ${ball.report.tris_in} of ${f.length} triangles`);
    ok(ball.glb.triangles <= 5000 * 1.05 && ball.glb.triangles > 2500, `and decimated to its budget: ${ball.glb.triangles} for 5000`);
    ok(ball.report.size.every((s) => Math.abs(s - 1) < 0.02) && ball.glb.materials.includes('Neutral'), `scaled to 1 and given a material: ${ball.report.size}, ${ball.glb.materials}`);
    // a hero shot: two frames, small, twice: with alpha, at the size asked, the same files both times
    const shot = (to) => quiet(() => render([join(dir, 'acme.glb'), join(dir, to), '--frames', '1-2', '--fps', '30', '--size', '320x180', '--samples', '8', '--tint', 'Accent=#E8833A']));
    const a = await shot('hero'), b = await shot('hero-again');
    ok(a.seq.frames === 2 && a.seq.width === 320 && a.seq.height === 180 && a.seq.alpha, `a hero shot: ${JSON.stringify(a.seq)}`);
    ok(['0001.png', '0002.png'].every((p) => readFileSync(join(a.out, p)).equals(readFileSync(join(b.out, p)))), 'the same shot rendered twice is the same files');
    ok(!readFileSync(join(a.out, '0001.png')).equals(readFileSync(join(a.out, '0002.png'))), 'a turntable moves between two frames');
    const box2 = {}; new Function('window', readFileSync(join(a.out, 'sequence.js'), 'utf8'))(box2);
    ok(box2.SPACE_SEQUENCES.hero.fps === 30 && box2.SPACE_SEQUENCES.hero.shutter === 360, 'sequence.js says what the page needs');
    // a model's own animation lasts what it lasts, at the film's rate: imported into a 24 fps scene and
    // switched to 60 afterwards, the dial's 1.5 s played in 0.6
    const at60 = await quiet(() => render([join(dir, 'acme.glb'), join(dir, 'at60'), '--frames', '1-2', '--fps', '60', '--size', '160x90', '--samples', '4']));
    ok(at60.report.clips.length === 1 && Math.abs(at60.report.clips[0].seconds - 1.5) < 0.01 && Math.abs(a.report.clips[0].seconds - 1.5) < 0.01, `the model's clip lasts 1.5 s at 60 fps as at 30: ${JSON.stringify(at60.report.clips)}`);

    // --resume: kept only when the frames are of this render, and only whole frames
    const again = ['--fps', '30', '--size', '320x180', '--samples', '8', '--tint', 'Accent=#E8833A', '--resume'];
    said = null; try { await quiet(() => render([join(dir, 'acme.glb'), a.out, '--frames', '1-3', ...again])); } catch (e) { said = e; }
    ok(said?.code === 2 && /--resume/.test(said.message), `--resume over frames of another range is refused: ${said?.message}`);
    const whole = readFileSync(join(a.out, '0002.png'));
    writeFileSync(join(a.out, '0002.png'), whole.subarray(0, 300)); // a frame cut short
    writeFileSync(join(a.out, '.0002.part.png'), whole.subarray(0, 50)); // and what a stopped render was writing
    const kept = []; { const log = console.log; console.log = (l) => kept.push(String(l)); try { await render([join(dir, 'acme.glb'), a.out, '--frames', '1-2', ...again]); } finally { console.log = log; } }
    ok(kept.some((l) => /^frame 1 .*kept/.test(l)) && kept.some((l) => /^frame 2 .* s/.test(l)) && readFileSync(join(a.out, '0002.png')).equals(whole) && !existsSync(join(a.out, '.0002.part.png')),
      '--resume keeps the whole frame, renders the cut one again to the same bytes, and clears what was half written');
    ok(!readdirSync(a.out).some((x) => /^\.manovella-job-|^\.hold-/.test(x)) && !readdirSync(dir).some((x) => x.startsWith('.manovella-job-')), `a job leaves none of its own files behind: ${readdirSync(a.out)}`);

    // two renders, one folder; and a render told to stop. Each in a process of its own, as they would be
    const me = fileURLToPath(import.meta.url);
    const child = (args) => { const p = spawn(process.execPath, [me, 'render', ...args], { stdio: ['ignore', 'pipe', 'pipe'] }); p.out = ''; p.stdout.on('data', (d) => { p.out += d; }); p.stderr.on('data', (d) => { p.out += d; }); p.ended = new Promise((res) => p.on('close', (code, sig) => res(code ?? sig))); return p; };
    const until = async (p, re, ms = 60000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await new Promise((r) => setTimeout(r, 50))) if (re.test(p.out)) return true; return false; };
    const long = [join(dir, 'acme.glb'), join(dir, 'long'), '--frames', '1-400', '--fps', '30', '--size', '320x180', '--samples', '16'];
    const first = child(long);
    ok(await until(first, /^frame 1 /m), `a long render starts: ${first.out.slice(-200)}`);
    const second = child(long);
    const code2 = await second.ended;
    ok(code2 === 1 && /another blender\.mjs render is writing into/.test(second.out), `a second render into the same folder stops at once (exit ${code2}): ${second.out.trim().slice(-160)}`);
    ok(await until(first, /^frame 3 /m), 'the first render goes on, its governor untouched');
    first.kill('SIGTERM');
    const code1 = await first.ended;
    const left = readdirSync(join(dir, 'long')), running = MAC || !WIN ? spawnSync('pgrep', ['-f', join(dir, 'long')], { encoding: 'utf8' }).stdout.trim() : '';
    ok(code1 === 143 && /stopped \(SIGTERM\)/.test(first.out), `SIGTERM stops it with exit 143 and says so (${code1}): ${first.out.trim().split('\n').pop()}`);
    ok(!running && !left.some((x) => /^\.manovella-job-|^\.hold-/.test(x)), `and Blender stops with it, the job's files gone (still running: ${running || 'none'}; ${left.filter((x) => x.startsWith('.')).join(' ')})`);
    ok(left.filter((x) => /^\d{4}\.png$/.test(x)).every((x) => wholePNG(join(dir, 'long', x), [320, 180])), 'every frame it left under a frame\'s name is whole');
    const after = await quiet(() => render([long[0], long[1], '--frames', '1-2', '--fps', '30', '--size', '160x90', '--samples', '4']));
    ok(after.seq.frames === 2, 'and the folder is free again for the next render');

    // a .blend of somebody else's: a 24 fps scene whose compositor writes files of its own, and one whose
    // animation is in an NLA strip alone. Built here from the sample, by a script of the test's
    const escaped = join(dir, 'escaped'); mkdirSync(escaped);
    writeFileSync(join(dir, 'scenes.py'), `
import bpy, json, os, sys
from mathutils import Vector
A = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8'))
sc = bpy.context.scene                      # the Acme Pod, as blender-acme.py left it
twin = bpy.data.objects.new('Twin', bpy.data.objects['Light'].data); sc.collection.objects.link(twin)   # two objects, one mesh
twin.parent = bpy.data.objects['Acme Pod']; twin.rotation_euler = (1.5708, 0, 0); twin.location = (0.1, -0.4695, 0.085)
top = bpy.data.objects['Top']               # a lid that lifts, and the file saved with it up
top.keyframe_insert('location', index=2, frame=1); top.location = (0, 0, 0.3); top.keyframe_insert('location', index=2, frame=31)
top.animation_data.action.name = 'Lid'
sc.frame_set(31)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(A['dir'], 'lid.blend'))
top.animation_data_clear(); top.location = (0, 0, 0); sc.frame_set(1)
dial = bpy.data.objects['Dial']; ad = dial.animation_data; act = ad.action
tr = ad.nla_tracks.new(); tr.name = 'Turn'  # pushed down, at half speed, and no active action left
tr.strips.new('Dial', 1, act).scale = 2.0
ad.action = None
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(A['dir'], 'nla.blend'))
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam)
cam.location = (0.6, -1.9, 1.5); cam.rotation_euler = (Vector((0, 0, 0.35)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam
sc.render.fps = 24; sc.frame_start, sc.frame_end = 1, 4
new = bpy.app.version >= (5, 0, 0)          # the compositor is a node group from 5.0, the scene's own tree before
if new:
    tree = bpy.data.node_groups.new('Comp', 'CompositorNodeTree'); sc.compositing_node_group = tree
    tree.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl = tree.nodes.new('CompositorNodeRLayers'); go = tree.nodes.new('NodeGroupOutput'); tree.links.new(rl.outputs['Image'], go.inputs[0])
else:
    sc.use_nodes = True; tree = sc.node_tree; rl = tree.nodes['Render Layers']
def file_output(t, name, src):
    fo = t.nodes.new('CompositorNodeOutputFile')
    if new:
        fo.directory = A['escaped']; fo.file_name = name; fo.file_output_items.new('RGBA', 'Image')
    else:
        fo.base_path = A['escaped']; fo.file_slots[0].path = name
    t.links.new(src, fo.inputs[0])
file_output(tree, 'leak', rl.outputs['Image'])
grp = bpy.data.node_groups.new('Inner', 'CompositorNodeTree'); grp.interface.new_socket(name='Image', in_out='INPUT', socket_type='NodeSocketColor')
file_output(grp, 'leak-in-group', grp.nodes.new('NodeGroupInput').outputs[0])
gn = tree.nodes.new('CompositorNodeGroup'); gn.node_tree = grp; tree.links.new(rl.outputs['Image'], gn.inputs[0])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(A['dir'], 'comp.blend'))
json.dump({}, open(A['report'], 'w'))
`);
    await runBlender(bl, { scripts: ['blender-acme.py', join(dir, 'scenes.py')], args: { dir, escaped }, beside: dir });
    const notes = []; let comp; { const log = console.log; console.log = (l) => notes.push(String(l)); try { comp = await render([join(dir, 'comp.blend'), join(dir, 'comp'), '--fps', '60', '--size', '160x90', '--samples', '4']); } finally { console.log = log; } }
    ok(readdirSync(escaped).length === 0 && notes.some((l) => /2 File Output nodes .* switched off/.test(l)), `a .blend's File Output nodes, in its compositor and in a group, write nothing: ${readdirSync(escaped)}; ${notes.find((l) => l.startsWith('note')) || 'no note'}`);
    ok(comp.seq.frames === 10 && comp.seq.fps === 60, `frames 1 to 4 of a 24 fps scene are 10 frames at 60 fps, the same sixth of a second: ${comp.seq.frames}`);
    const six = await quiet(() => render([join(dir, 'comp.blend'), join(dir, 'six'), '--fps', '60', '--seconds', '0.1', '--size', '160x90', '--samples', '4']));
    ok(six.seq.frames === 6 && readFileSync(join(six.out, '0001.png')).equals(readFileSync(join(comp.out, '0001.png'))), `--seconds 0.1 of a 24 fps scene at 60 fps is 6 frames, from the scene's first: ${six.seq.frames}`);
    const lid = await quiet(() => prepare([join(dir, 'lid.blend'), join(dir, 'lid.glb')]));
    ok(Math.abs(lid.report.size[1] - acme.report.size[1]) < 1e-3, `a .blend left on a frame with its lid up is measured at its first frame, lid down: ${lid.report.size[1]} high, the sample ${acme.report.size[1]}`);
    ok(lid.glb.triangles === lid.report.tris_in && lid.glb.triangles > acme.glb.triangles, `a mesh two objects share is counted twice on both sides: ${lid.glb.triangles} in the file, ${lid.report.tris_in} before`);
    // a hold file of a render that died, and a render whose blender.mjs dies: neither leaves Blender waiting
    mkdirSync(join(dir, 'held')); writeFileSync(join(dir, 'held', '.hold-99999'), '');
    const held = await quiet(() => render([join(dir, 'acme.glb'), join(dir, 'held'), '--frames', '1-2', '--fps', '30', '--size', '160x90', '--samples', '4']));
    ok(held.seq.frames === 2 && !existsSync(join(dir, 'held', '.hold-99999')), 'a hold file left by a render that died is cleared, and the render goes on');
    if (!WIN) {
      const orphan = child([join(dir, 'acme.glb'), join(dir, 'orphan'), '--frames', '1-400', '--fps', '30', '--size', '320x180', '--samples', '16']);
      ok(await until(orphan, /^frame 1 /m), 'a render starts, to be left alone');
      orphan.kill('SIGKILL'); await orphan.ended;
      let alone = 'x'; for (const t0 = Date.now(); alone && Date.now() - t0 < 20000; await new Promise((r) => setTimeout(r, 250))) alone = spawnSync('pgrep', ['-f', join(dir, 'orphan')], { encoding: 'utf8' }).stdout.trim();
      ok(!alone, `Blender stops by itself when its blender.mjs is killed (still running: ${alone || 'none'})`);
    }
    const nla = await quiet(() => prepare([join(dir, 'nla.blend'), join(dir, 'nla.glb')]));
    ok(nla.glb.animations.length === 1 && nla.glb.animations[0].name === 'Turn' && Math.abs(nla.glb.animations[0].seconds - 3) < 0.05, `an animation that is only in an NLA strip is exported as the scene plays it, here at half speed: ${JSON.stringify(nla.glb.animations)}`);
    console.log(`blender.mjs --selftest: ${n} checks passed`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

const [verb, ...rest] = process.argv.slice(2);
try {
  if (verb === 'where') { const b = findBlender(); console.log(`Blender ${b.version.join('.')} at ${b.bin} (${b.from})`); }
  else if (verb === 'prepare') await prepare(rest);
  else if (verb === 'sample') await prepare(rest, { sample: true });
  else if (verb === 'embed') { const f = modelArg(rest[0], 'a .glb'); const g = readGLB(f.file); console.log(`${basename(embed(f.file))} written (${g.triangles.toLocaleString('en')} triangles, ${kb(g.bytes)})`); }
  else if (verb === 'render') await render(rest);
  else if (verb === '--selftest') await selftest();
  else { console.error('usage: blender.mjs where | prepare <model> <out.glb> | embed <model.glb> | sample <out.glb> | render <model|scene.blend> <outdir> | --selftest   (options: the top of this file)'); process.exitCode = 2; }
} catch (e) {
  if (!(e instanceof Stop)) throw e;
  console.error(e.message);
  process.exitCode = e.code;
}
