// The last step of a film: the finished files leave the work folder for a folder of their own,
// and the work folder goes to the Trash once the film is out and its source is safe.
//
//   node deliver.mjs <folder> <file>[=<name>] …        copy the finished videos and their covers into <folder>
//   node deliver.mjs trash <work> --kit <dir>           move the work folder to the Trash, once every source
//                                                      file in it is committed and pushed under <dir>
//   node deliver.mjs trash <work> [--kit <dir>] --discard
//                                                      the same, when the user has seen what would be lost
//                                                      and said it can go
//   … trash <work> --root <dir>                        a film begun before the work root changed: the root
//                                                      it is in (the guard below holds against that one)
//   node deliver.mjs <folder> <file> … --for x          the same, after checking each video against a platform's
//                                                      limits (TARGETS below): every limit with its measured
//                                                      number, and nothing is copied when one is not met
//   node deliver.mjs check <file> … --for x             only the check, for a file not to be delivered yet
//   node deliver.mjs check <file> --for x --fix <out>   and a copy of it with its audio fixed, when loudness and true peak are all that fail
//   node deliver.mjs --selftest                         drives every refusal on a scratch tree
//
// Two folders, by convention: <work root>/<name>-work/ holds everything made along the way (the
// source in src/, stills, sheets, drafts, the renders) and <name>/ only what gets used: each format
// and aspect of the film, its covers, its chapter list. The second goes where the user's
// instructions keep finished media, else to the work root; the first is thrown away once the film
// is released. The work root is ~/Downloads unless workRoot in Manovella's settings.json says
// otherwise (settings.mjs; FILM_DOWNLOADS, for a test, wins over both).
//
// deliver:
//   - Videos (.mp4 .mov .webm .gif) are probed: size, fps, duration, frames, codec, colour tags. A
//     video with chapters gets <name>-chapters.txt beside it, ready for a YouTube description.
//   - Covers (.png .jpg) go through ImageOptim when /Applications/ImageOptim.app is installed
//     (optional: headless, waited for, quit only if it was not
//     already open; without it they land as rendered), then each is compared with its original: same dimensions, the SSIM printed, a
//     warning under 0.995 (a gradient can band in a 256-colour palette) and over 2 MB (YouTube
//     refuses a thumbnail that size). OPTIM=0 skips it, for an image whose pixels must not change:
//     asked, never assumed.
//   - Text files (.txt .srt .vtt), a tutorial's subtitles among them, are copied byte for byte, named like the film.
//   - <file>=<name> delivers under another name: stills/t00.00.png=acme-2.4-poster.png
//   - Files are cloned (APFS: no extra space), never moved and never overwritten. Everything is
//     checked before anything is copied: a name already delivered with other content, a draft
//     (draft, preview or wip in the name), a folder inside the work folder (it would go to the
//     Trash with it) are refused. What was delivered is recorded in <work>/.delivered.json, so a
//     second run skips it and trash knows which renders left.
// --for <target>: the limits are MEASURED ON THE FINISHED FILE, never taken from the settings that made it
//   (AAC raises a peak that render.mjs held at -1.5 dBTP before the encode). Each limit prints with its
//   number, `ok` or `FAIL`, and the setting that would meet it; exit 1 when one is not met. A target is a
//   row of TARGETS: another platform joins by adding one (its video rules, its GIF rules).
//   A video that fails on loudness, true peak or frame rate ALONE is not sent back to the render: its delivered copy is
//   fixed. The audio goes through a two-pass loudnorm aimed at the target's own limits (-14 LUFS, the peak a dB under -2,
//   since AAC raises it); a frame rate over the limit is written at 30 fps (a 60 fps film, which render.mjs makes by
//   default, loses every other frame: X takes 40 at most); the video stream is otherwise copied bit for bit, and every
//   other stream (subtitles, chapters, metadata) is carried over. The result is measured on the file against every
//   rule and that measurement decides (the peak aimed lower and done again, up to three times). The render's own file
//   is never touched. A resolution, shape, bitrate, length or size over the limit is only said: it takes a new render.
//   x     X video, the ordinary upload to x.com (TARGETS says which pages and when read): H.264 High, yuv420p, at most 40 fps,
//         32x32 to 1920x1200 (1200x1900 upright), 1:2.39 to 2.39:1, at most 25 Mbps, 140 s and 512 MB, AAC, faststart
//         (moov before mdat), -14 LUFS (within 1 LU), true peak at or under -2 dBTP. X GIF: at most 15 MB, 1280x1080, 350 frames,
//         300 million pixels (width x height x frames).
// trash:
//   - Only a folder inside the work root whose name ends in -work and which holds a film page (an
//     .html setting PROMO_META): a delivery folder never does.
//   - Source: every .html .js .mjs .cjs .swift .py .sh .css .svg .md .json in it, and every other
//     file in a page's own folder, whatever it is (a picture, a font, a track: what the page
//     draws is its source too), outside node_modules and dot folders (package*.json and
//     labels.json are the tools' own). Each must be under --kit <dir> with the same bytes, at the
//     same path relative to the page or anywhere else, in a commit some remote branch contains. A
//     file the kit's .gitignore ignores is generated: skipped. So is what the tools write to be
//     looked at and can write again: folders named stills*, sheet*, looks*, poster*, drafts*, and
//     contact*.png, sheet*.png, looks*.png (code in them is still source).
//   - Renders: every video in it that is not a draft must have been delivered, and its delivered
//     copy must still be where it went, with the same bytes.
//   - A loose file at the top of the folder that is none of those (a poster, notes, a track) must
//     have been delivered too, or it is listed as kept nowhere.
//   - The other folders beside the source are listed with how many files and how much they hold,
//     and not checked: look at that line before the folder goes.
//   - What would be lost is listed and refused, unless --discard. DRY=1 checks and reports and
//     moves nothing. The move is /usr/bin/trash (macOS 15+), Finder before that; on Linux `gio trash`,
//     else trash-cli's trash-put; on Windows the Recycle Bin, through PowerShell.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, constants, copyFileSync, linkSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, platform, tmpdir } from 'node:os';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const VIDEO = ['.mp4', '.mov', '.webm', '.gif'];
const IMAGE = ['.png', '.jpg', '.jpeg'];
const TEXT = ['.txt', '.srt', '.vtt']; // copied byte for byte: never optimised or probed (a tutorial's subtitle files ride beside its film)
const SOURCE = ['.html', '.js', '.mjs', '.cjs', '.swift', '.py', '.sh', '.css', '.svg', '.md', '.json'];
const TOOLS_OWN = ['package.json', 'package-lock.json', 'labels.json'];
const DRAFT = /draft|preview|\bwip\b/i;
// What render.mjs and contact.mjs write to be looked at, and write again from the source: by folder, or by name
const REVIEW_DIR = /^(stills|sheets?|looks|posters?|drafts)/i, REVIEW_FILE = /^(contact|sheet|looks).*\.png$/i;
// the work root: FILM_DOWNLOADS (a test's), else workRoot in Manovella's settings.json, else ~/Downloads. Read
// here rather than imported from settings.mjs, whose workRoot() it mirrors: this file is copied into a film's
// src/ on its own (the guide's by-hand start), and an import of a sibling would stop it there.
function workRoot() {
  const home = homedir(), ex = (p) => resolve(p === '~' ? home : /^~[\\/]/.test(p) ? join(home, p.slice(2)) : p);
  if (process.env.FILM_DOWNLOADS) return ex(process.env.FILM_DOWNLOADS);
  const env = process.env; // the settings' folder, as scripts/platform.mjs has it (not imported: see above)
  const prefs = env.STUDIO_PREFS ? ex(env.STUDIO_PREFS)
    : platform() === 'darwin' ? join(home, 'Library', 'Application Support', 'manovella')
      : platform() === 'win32' ? join(env.APPDATA || join(home, 'AppData', 'Roaming'), 'manovella')
        : join(env.XDG_CONFIG_HOME || join(home, '.config'), 'manovella');
  try {
    const w = JSON.parse(readFileSync(join(prefs, 'settings.json'), 'utf8')).workRoot;
    if (typeof w === 'string' && w.trim() && statSync(ex(w.trim())).isDirectory()) return ex(w.trim());
  } catch { /* no file, or no such folder: the default */ }
  // the Downloads folder: on Linux the desktop's own, which a localised one names otherwise (~/Scaricati)
  if (platform() === 'linux') { // (resolved: a folder switched off is said as the home with a slash)
    const x = spawnSync('xdg-user-dir', ['DOWNLOAD'], { encoding: 'utf8' }), dir = x.status === 0 && x.stdout.trim() ? resolve(x.stdout.trim()) : home;
    if (dir !== home) return dir;
  }
  return join(home, 'Downloads');
}
const WORK_ROOT = workRoot();
const DRY = process.env.DRY === '1';

// A refusal is thrown and said at the command's boundary (the bottom of this file), so every try/finally on the way up runs:
// a failed mux leaves no temporary folder behind
class Refusal extends Error {}
const fail = (msg) => { throw new Refusal(msg); };
const run = (cmd, argv, opts = {}) => spawnSync(cmd, argv, { encoding: 'utf8', ...opts });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
const inside = (a, b) => a === b || a.startsWith(b + sep); // a is b, or under it
// a path under another, as git writes it (with /) on every system: what is said and what git is asked
const relTo = (from, to) => relative(from, to).split(sep).join('/');
const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
// A path printed as a command to paste, quoted when it has a space or a quote in it (in double quotes
// on Windows, whose shells take no single ones); and the line that opens a folder there.
const WIN = platform() === 'win32';
const q = (p) => (/^[\w@%+=:,./~-]+$/.test(p) ? p : WIN ? `"${p}"` : `'${p.replace(/'/g, `'\\''`)}'`);
const openLine = (p) => (WIN ? `explorer "${p}"` : `${platform() === 'darwin' ? 'open' : 'xdg-open'} ${q(p)}`); // explorer: the same in cmd, PowerShell and Git Bash
const clock = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = Math.floor(s % 60);
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(r).padStart(2, '0')}`;
};
// a folder's size on disk: du's, or the files' sizes added up where there is no du (Windows)
const kb = (dir) => {
  const k = Number((run('du', ['-sk', dir]).stdout || '').split('\t')[0]);
  if (k) return k * 1024;
  const all = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? all(join(d, e.name)) : e.isFile() ? statSync(join(d, e.name)).size : 0), 0);
  try { return all(dir); } catch { return 0; }
};
function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.isFile()) out.push(p);
  }
  return out;
}
/** The film's work folder a file came from: its nearest ancestor named *-work. */
function workOf(file) {
  for (let d = dirname(file); d !== dirname(d); d = dirname(d)) if (basename(d).endsWith('-work')) return d;
  return null;
}
const readManifest = (work) => {
  const f = join(work, '.delivered.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : [];
};
function probe(file) {
  const r = run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', '-show_chapters', file]);
  if (r.status !== 0) fail(`${file}: ffprobe cannot read it (${r.stderr.trim() || 'is ffmpeg installed?'})`);
  return JSON.parse(r.stdout);
}
const dims = (file) => { const v = probe(file).streams[0]; return `${v.width}×${v.height}`; };
// Whether a probed video stream carries alpha: ProRes 4444 decodes with an alpha plane; VP9 keeps its
// alpha beside the picture and says so in a tag (alpha_mode, ALPHA_MODE once remuxed). The same test
// is in render.mjs (neither script can import the other): change both.
const hasAlpha = (v) => /^(yuva|gbrap|rgba|bgra|argb|abgr)/.test(v.pix_fmt || '') || Object.entries(v.tags || {}).some(([k, x]) => k.toLowerCase() === 'alpha_mode' && x === '1');

// ------------------------------------------------------------------ targets
// What a platform accepts, as rules over what is measured on the file: { label, limit (said), value(f) the number
// or text shown, ok(f), fix (the setting that meets it, said when it does not) }. f is measure()'s answer.
// A rule marked `audio`, `fps` or `copy` (faststart: any remux writes it) is one a copy can be fixed for (checkTarget, fixCopy): the rest can only be re-rendered.
//
// X: what `--for x` covers is the ordinary upload to x.com (the compose box, and the apps), at the limits of an account
// without a paid plan. Read on 2026-11-28 from https://help.x.com/en/using-x/x-videos, "What are the limitations on video
// resolutions and aspect ratios that can be uploaded on the web?": "Minimum resolution: 32 x 32. Maximum resolution:
// 1920 x 1200 (and 1200 x 1900). Aspect ratios: 1:2.39 - 2.39:1 range (inclusive). Maximum frame rate: 40 fps. Maximum
// bitrate: 25 Mbps"; and, on the same page, "videos up to 140 seconds long with a maximum file size of 512MB" without a
// paid plan (Premium and the Plus, Premium, Super and Ultra plans: under 4 hours, up to 16GB). Media Studio is another
// method, which differs and is NOT covered: https://help.x.com/en/using-x/media-studio-faqs (read the same day) says it
// is "only valid for Media Studio" and lists 8 GB, .MP4 or .MOV, 1920x1080 at most (1280x720 recommended), H264, 60 FPS
// at most, 5-8 mbps recommended, stereo/mono AAC (LC). The H.264 High, yuv420p, faststart and -14 LUFS / -2 dBTP rules
// are not on either page: they are the delivery practice this kit holds a video to (what plays everywhere, at the
// loudness platforms normalise to, with room for the AAC encode's peaks). The GIF limits (15 MB, 1280x1080, 350
// frames, 300 million pixels) are X's developer documentation's for media uploads, as quoted by the article these
// ideas came from, not re-read here; Media Studio's page lists 15 MB and 2048x2048 for a GIF.
const MB15 = 15 * 1000 * 1000; // X's "15 MB": counted in megabytes of 10^6 bytes, the way a platform's own limit is (its tightest reading)
const TARGETS = {
  x: {
    name: 'X',
    // What a copy that fails on loudness and true peak ALONE is re-encoded to (audio only, the video stream copied): the
    // limits' own numbers, the peak aimed a dB under its limit because AAC raises it; `ok` judges what is measured on the result
    fix: { lufs: -14, tp: -3, fps: 30, ok: (l) => Math.abs(l.I + 14) <= 1 && l.TP <= -2 },
    video: [
      { label: 'video codec', limit: 'H.264 High', value: (f) => `${f.codec}${f.profile ? ` ${f.profile}` : ''}`, ok: (f) => f.codec === 'h264' && f.profile === 'High', fix: 'render an .mp4 with the default H.264 (no HEVC=1, no CHROMA=444)' },
      { label: 'pixel format', limit: 'yuv420p', value: (f) => f.pix_fmt, ok: (f) => f.pix_fmt === 'yuv420p', fix: 'render without CHROMA=444: 4:4:4 is a master, not a deliverable' },
      { label: 'frame rate', limit: 'at most 40 fps', value: (f) => `${+f.fps.toFixed(3)} fps`, ok: (f) => f.fps <= 40 + f.fpsSlack + 1e-6, fps: true, // the slack is the rounding of the timestamps to the time base, measured (presentationRate)
        fix: 'the delivered copy is written at 30 fps (every other frame of a 60 fps film); for a file not delivered: check <file> --for x --fix <out>' },
      { label: 'resolution', limit: 'at least 32x32; at most 1920x1200 (1200x1900 upright)', value: (f) => `${f.width}x${f.height}`,
        ok: (f) => f.width >= 32 && f.height >= 32 && (f.width >= f.height ? f.width <= 1920 && f.height <= 1200 : f.width <= 1200 && f.height <= 1900), fix: 'render at SCALE= a size inside it (a 3840x2160 page at SCALE=0.5), or a smaller page' },
      { label: 'aspect ratio', limit: '1:2.39 to 2.39:1 as displayed (width x pixel aspect / height)', value: (f) => `${(f.dw / f.dh).toFixed(2)}:1`, ok: (f) => f.dw / f.dh <= 2.39 + 1e-6 && f.dh / f.dw <= 2.39 + 1e-6, fix: 'a page of another shape (X refuses anything wider than 2.39:1 or taller than 1:2.39)' },
      { label: 'video bitrate', limit: 'at most 25 Mbps', value: (f) => (f.vbitrate == null ? 'unknown' : `${(f.vbitrate / 1e6).toFixed(1)} Mbps`), ok: (f) => f.vbitrate == null || f.vbitrate <= 25e6, fix: 'a higher CRF in a copy of the encode (render.mjs uses 14), or a lower resolution' },
      { label: 'duration', limit: 'at most 140 s (an account without a paid plan)', value: (f) => `${f.duration.toFixed(1)} s`, ok: (f) => f.duration <= 140 + 1e-6, fix: 'a shorter film or a FROM/TO range; paid plans take longer (X: 4 hours at 1080p), which --for x does not assume' },
      { label: 'file size', limit: 'at most 512 MB (an account without a paid plan)', value: (f) => `${(f.bytes / 1e6).toFixed(1)} MB`, ok: (f) => f.bytes <= 512e6, fix: 'a shorter film or a lower resolution' },
      { label: 'audio codec', limit: 'AAC, when there is sound', value: (f) => f.audio ? f.audio.codec : 'no audio track', ok: (f) => !f.audio || f.audio.codec === 'aac', fix: 'render with AUDIO= to .mp4 (AAC); .webm carries Opus' },
      { label: 'faststart', limit: 'moov before mdat', value: (f) => (f.faststart === null ? 'not an MP4 or MOV' : f.faststart ? 'moov first' : 'mdat first'), ok: (f) => f.faststart === true, copy: true, fix: 'ffmpeg -i in.mp4 -c copy -movflags +faststart out.mp4 (render.mjs does it)' },
      { label: 'loudness', limit: '-14 LUFS, within 1 LU', value: (f) => (f.loud ? `${f.loud.I.toFixed(1)} LUFS` : 'no audio'), ok: (f) => !f.audio || (f.loud && Math.abs(f.loud.I + 14) <= 1), audio: true, fix: 'the delivered copy is fixed by itself (deliver --for x); for a file not delivered: check <file> --for x --fix <out>' },
      { label: 'true peak', limit: 'at most -2 dBTP, on the encoded file', value: (f) => (f.loud ? `${f.loud.TP.toFixed(1)} dBTP` : 'no audio'), ok: (f) => !f.audio || (f.loud && f.loud.TP <= -2), audio: true, fix: 'fixed with the loudness: AAC raises the peak a render aims at, so the copy is re-encoded through loudnorm aimed lower' },
    ],
    gif: [
      { label: 'size', limit: 'at most 15 MB', value: (f) => `${(f.bytes / 1e6).toFixed(2)} MB`, ok: (f) => f.bytes <= MB15, fix: 'a lower GIF_W, a lower GIF_FPS or a shorter FROM/TO' },
      { label: 'width', limit: 'at most 1280', value: (f) => f.width, ok: (f) => f.width <= 1280, fix: 'GIF_W=1280 or less' },
      { label: 'height', limit: 'at most 1080', value: (f) => f.height, ok: (f) => f.height <= 1080, fix: 'a lower GIF_W (the height follows the page\'s ratio)' },
      { label: 'frames', limit: 'at most 350', value: (f) => f.frames, ok: (f) => f.frames <= 350, fix: 'a lower GIF_FPS or a shorter FROM/TO' },
      { label: 'pixels in all', limit: 'at most 300 million (width x height x frames)', value: (f) => `${(f.width * f.height * f.frames / 1e6).toFixed(1)} million`, ok: (f) => f.width * f.height * f.frames <= 300e6, fix: 'a lower GIF_W, a lower GIF_FPS or a shorter FROM/TO' },
    ],
  },
};
const targetOf = (name) => TARGETS[String(name || '').toLowerCase()] || fail(`--for ${name}: not a target (${Object.keys(TARGETS).join(', ')})`);

/** Whether an MP4/MOV's `moov` box comes before its `mdat` (a player can start before the file has all arrived):
 *  the top-level boxes read by their sizes, nothing but their headers. null when it is not an ISO file. */
function faststart(file) {
  const fd = openSync(file, 'r'), total = statSync(file).size, h = Buffer.alloc(16);
  try {
    for (let at = 0, n = 0; at + 8 <= total && n < 64; n++) {
      readSync(fd, h, 0, 16, at);
      let size = h.readUInt32BE(0); const type = h.toString('latin1', 4, 8);
      if (n === 0 && type !== 'ftyp') return null;
      if (type === 'moov') return true;
      if (type === 'mdat') return false;
      if (size === 1) size = Number(h.readBigUInt64BE(8)); else if (size === 0) size = total - at;
      if (size < 8) return null;
      at += size;
    }
  } finally { closeSync(fd); }
  return null;
}
/** The ids of the tracks the file's chapters are kept in: the `chap` references of its `trak`s' `tref` boxes. A Set (empty when there are
 *  none), or null when the file is not an ISO one or its `moov` cannot be read. */
function chapterRefs(file) {
  const total = statSync(file).size, h = Buffer.alloc(16), fd = openSync(file, 'r'), ids = new Set();
  const visit = (b, from, to) => {
    for (let at = from; at + 8 <= to;) {
      const size = b.readUInt32BE(at), type = b.toString('latin1', at + 4, at + 8);
      if (size < 8) return;
      if (type === 'trak' || type === 'tref') visit(b, at + 8, Math.min(to, at + size));
      else if (type === 'chap') for (let q = at + 8; q + 4 <= Math.min(to, at + size); q += 4) ids.add(b.readUInt32BE(q));
      at += size;
    }
  };
  try {
    for (let at = 0, n = 0; at + 8 <= total && n < 64; n++) {
      readSync(fd, h, 0, 16, at);
      let size = h.readUInt32BE(0), head = 8; const type = h.toString('latin1', 4, 8);
      if (n === 0 && type !== 'ftyp') return null;
      if (size === 1) { size = Number(h.readBigUInt64BE(8)); head = 16; } else if (size === 0) size = total - at;
      if (type === 'moov') {
        if (size > 1 << 28 || size < head) return null;
        const b = Buffer.alloc(size - head); readSync(fd, b, 0, b.length, at + head); visit(b, 0, b.length);
        return ids;
      }
      if (size < 8) return null;
      at += size;
    }
  } finally { closeSync(fd); }
  return null;
}
/** What a finished file is, measured on it: the numbers the targets' rules read. */
function measure(file) {
  const p = probe(file), v = p.streams.find((s) => s.codec_type === 'video'), a = p.streams.find((s) => s.codec_type === 'audio');
  if (!v) fail(`${file}: no video in it`);
  // a GIF is what the file holds, not what it is called: an MP4 renamed .gif is refused, a GIF without the extension is held to a GIF's limits
  const gif = v.codec_name === 'gif';
  if (!gif && extname(file).toLowerCase() === '.gif') fail(`${file}: named .gif and holds ${v.codec_name}, not a GIF`);
  const rate = (r) => { const [n, d] = String(r || '0/1').split('/').map(Number); return d ? n / d : n; };
  // the track a muxer writes for the file's chapters (QuickTime's text track, 'text' as its tag, seen as data or as a subtitle): not a
  // stream of its own to keep or refuse, the chapters themselves are carried by -map_chapters
  // It is found by the reference the file makes to it (a `tref`/`chap` box, in the track that has the chapters), never by its tag: in a MOV an
  // ordinary mov_text subtitle is tagged 'text' too. A file whose boxes cannot be read, with chapters and a text-tagged stream, is not told
  // apart safely: its repair is refused.
  const refs = (p.chapters || []).length ? chapterRefs(file) : new Set();
  const chapterTrack = (x) => !!refs && refs.has(Number(x.id));
  const ambiguous = !refs && p.streams.some((x) => x.codec_tag_string === 'text');
  const audios = p.streams.filter((x) => x.codec_type === 'audio');
  if (audios.length > 1) fail(`${file}: ${audios.length} audio streams, and only the first is measured or repaired. Re-export with a single audio track, or deliver without --for`);
  const sar = (() => { const [n, d] = String(v.sample_aspect_ratio || '1:1').split(':').map(Number); return n > 0 && d > 0 ? n / d : 1; })();
  // as displayed: a display matrix (or the old rotate tag) of 90 or 270 degrees turns the picture, so its width is the coded height
  const rot = Number((v.side_data_list || []).find((d) => d.rotation !== undefined)?.rotation ?? v.tags?.rotate ?? 0), turned = Math.abs(rot % 180) === 90;
  const [cw, ch] = turned ? [v.height, v.width] : [v.width, v.height];
  const f = { sar, dw: turned ? v.height : v.width * sar, dh: turned ? v.width * sar : v.height, rotation: rot, color: { space: v.color_space, primaries: v.color_primaries, trc: v.color_transfer, range: v.color_range }, ambiguous, streams: p.streams.map((x) => (chapterTrack(x) ? 'chapters' : x.codec_type)), keep: p.streams.filter((x) => !chapterTrack(x) && ['video', 'audio', 'subtitle'].includes(x.codec_type)).map((x) => x.index), gif, duration: Number(p.format.duration) || 0, vbitrate: Number(v.bit_rate) || (Number(p.format.bit_rate) ? Number(p.format.bit_rate) : null), bytes: statSync(file).size, width: cw, height: ch, codec: v.codec_name, profile: v.profile, pix_fmt: v.pix_fmt,
    // the rate it is PRESENTED at, from its packets' timestamps, when they can be read; the stream's own fields (an average, a
    // nominal rate: r_frame_rate is 60/1 for a clip that alternates 33 and 50 ms) only as the fallback
    ...(() => { const pr = gif ? null : presentationRate(file); return pr ? { fps: pr.rate, fpsSlack: pr.slack } : { fps: Math.max(rate(v.avg_frame_rate), rate(v.r_frame_rate)), fpsSlack: 0 }; })(), audio: a ? { codec: a.codec_name } : null, faststart: gif ? null : faststart(file), loud: a ? loudOf(file) : null, frames: null };
  // a GIF's frames, counted by reading its packets (its nb_frames is not in the header): only a GIF's rules ask
  if (gif) f.frames = Number(run('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file]).stdout.trim()) || Number(v.nb_frames) || 0;
  return f;
}
/** The highest rate a file is PRESENTED at, from its packets' timestamps: { rate, slack } or null. rate is the larger of the average
 *  (frames over the time they span) and the shortest interval between two frames (what a variable-rate file, a screen recording or an
 *  edited phone video, can reach while its average stays low), the interval taken a tick longer than measured: timestamps are rounded
 *  to the stream's time base, so an interval is good to one tick. slack is the average's own rounding, two ticks over the span, as
 *  a rate: a 40 fps file whose timestamps read 40.0x is within it, a 40.1 fps one is not. null when there are not two timestamps. */
function presentationRate(file) {
  const r = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=time_base:packet=pts_time,dts_time', '-of', 'json', file], { maxBuffer: 1 << 28 });
  let j; try { j = JSON.parse(r.stdout); } catch { return null; }
  const [tn, td] = String(j.streams?.[0]?.time_base || '1/1000').split('/').map(Number), tick = tn / td;
  const t = (j.packets || []).map((p) => Number(p.pts_time ?? p.dts_time)).filter(Number.isFinite).sort((a, b) => a - b);
  const gaps = []; for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > 1e-6) gaps.push(t[i] - t[i - 1]);
  if (!gaps.length) return null;
  const span = t[t.length - 1] - t[0], avg = (t.length - 1) / span, min = Math.min(...gaps);
  return { rate: Math.max(avg, 1 / (min + tick)), slack: (2 * tick * avg) / span };
}
/** EBU R128 on a file's audio as it carries it, the true peak with it (4x oversampled): { I, TP } or null. */
function loudOf(file) {
  const x = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], { maxBuffer: 1 << 26 });
  if (x.status !== 0) fail(`${file}: ffmpeg could not measure its loudness: ${(x.stderr || x.error?.message || '').trim().split('\n').slice(-2).join(' ')}`);
  const r = x.stderr || '';
  const I = (r.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop()?.match(/-?[\d.]+/)[0], TP = (r.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop()?.match(/-?[\d.]+/)[0];
  return I != null && TP != null ? { I: Number(I), TP: Number(TP) } : null;
}
/** A copy of `file` that meets what a copy can be fixed for, written to `out` and measured: every stream is carried over
 *  (subtitles, chapters, metadata) and only what failed is touched. `need.audio`: the audio goes through a two-pass
 *  loudnorm to the target's loudness and true peak (the peak aimed lower and the pass done again, up to three times, while
 *  the result measured on `out` still misses). `need.fps`: the video is re-encoded at fix.fps (H.264 High, yuv420p, CRF 14,
 *  BT.709 as render.mjs writes it); otherwise it is copied bit for bit. The source is read and never written.
 *  Returns what was measured on `out`'s audio (null without audio). */
function fixCopy(file, out, fix, need) {
  let tp = fix.tp, got = null;
  const video = need.fps
    ? ['-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '14', '-vf', `fps=${fix.fps}`, '-r', String(fix.fps),
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1']
    : [];
  for (let attempt = 0; attempt < (need.audio ? 3 : 1); attempt++) {
    let audio = [];
    if (need.audio) {
      const first = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-map', '0:a:0', '-af', `loudnorm=I=${fix.lufs}:TP=${tp}:LRA=11:print_format=json`, '-f', 'null', '-'], { maxBuffer: 1 << 26 });
      const m = JSON.parse((first.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/) || ['null'])[0]);
      if (!m) fail(`${file}: loudnorm measured nothing (silence?): ${first.stderr.split('\n').slice(-3).join(' ').trim()}`);
      const af = `loudnorm=I=${fix.lufs}:TP=${tp}:LRA=${Math.min(50, Math.max(11, Math.ceil(Number(m.input_lra) || 0)))}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000`;
      audio = ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-af', af];
    }
    const r = run('ffmpeg', ['-y', '-v', 'error', '-i', file, ...need.keep.flatMap((i) => ['-map', `0:${i}`]), '-map_metadata', '0', '-map_chapters', '0', '-c', 'copy', ...video, ...audio, '-movflags', '+faststart', out], { maxBuffer: 1 << 26 });
    if (r.status !== 0) fail(`${file}: the copy could not be written: ${r.stderr.trim()}`);
    got = need.audio ? loudOf(out) : null;
    if (!need.audio || (got && fix.ok(got))) return got;
    if (got) tp -= Math.max(0.5, got.TP - (fix.tp + 1) + 0.5); // the peak AAC gave back, taken off the aim
  }
  return got;
}
/** Why a copy of this file cannot be repaired, in what Manovella never makes: [] when it can. The repair re-encodes the frame
 *  rate and re-tags the colour as render.mjs writes it, and carries streams over, so it refuses what it would change wrongly. */
function repairBlockers(f, need) {
  const why = [];
  if (Math.abs(f.sar - 1) > 1e-3) why.push(`non-square pixels (sample aspect ${f.sar.toFixed(3)}): re-export with square pixels, or deliver without --for`);
  if (need.fps && (['space', 'primaries', 'trc'].some((k) => f.color[k] !== 'bt709') || f.color.range === 'pc')) why.push(`colour tagged ${[f.color.space, f.color.primaries, f.color.trc].map((x) => x || 'none').join('/')}${f.color.range === 'pc' ? ', full range' : ''}, not BT.709 limited: re-encoding the frame rate would re-tag it. Re-export as BT.709 (render.mjs does), or deliver without --for`);
  const n = (t) => f.streams.filter((x) => x === t).length;
  if (n('data') || n('attachment')) why.push('data or attachment streams the copy would drop: re-export without them, or deliver without --for');
  if (f.ambiguous) why.push('its chapter track cannot be told from a subtitle (the file\'s boxes could not be read): re-export it as an .mp4 with render.mjs, or deliver without --for');
  if (n('video') > 1) why.push('more than one video stream (a cover picture?): re-export with one, or deliver without --for');
  return why;
}
/** One file against a target: prints each limit with its number. Returns { unmet: [what is not met], file }.
 *  When what fails is only what a copy can be fixed for (loudness and true peak, the frame rate) and `fixTo` names a file,
 *  a fixed copy is written there (fixCopy) and measured again against every rule, and that measurement decides; `file` is
 *  then the copy. */
function checkTarget(file, target, fixTo = null) {
  const f = measure(file), rules = target[f.gif ? 'gif' : 'video'];
  console.log(`${target.name} ${f.gif ? 'GIF' : 'video'}: ${basename(file)}`);
  const w = Math.max(...rules.map((r) => r.label.length)), res = rules.map((r) => ({ r, ok: r.ok(f) })), failed = res.filter((x) => !x.ok);
  for (const { r, ok } of res) console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${r.label.padEnd(w)}  ${String(r.value(f)).padEnd(16)} (limit: ${r.limit})${ok ? '' : `\n        to meet it: ${r.fix}`}`);
  const need = { audio: failed.some((x) => x.r.audio), fps: failed.some((x) => x.r.fps), keep: f.keep };
  const mine = () => failed.map(({ r }) => `${basename(file)}: ${r.label} ${r.value(f)}, ${r.limit}`);
  if (fixTo && target.fix && failed.length && failed.every((x) => x.r.audio || x.r.fps || x.r.copy) && (f.audio || !need.audio)) {
    const blockers = repairBlockers(f, need);
    if (blockers.length) return { unmet: [...mine(), ...blockers.map((b) => `${basename(file)}: cannot be repaired: ${b}`)], file };
    console.log(`  fixing the copy: ${[need.audio && `audio through loudnorm to ${target.fix.lufs} LUFS (peak aimed at ${target.fix.tp} dBTP)`, need.fps && `video re-encoded at ${target.fix.fps} fps`].filter(Boolean).join(', ')}; every other stream carried over, ${basename(file)} untouched`);
    // written under a name of its own and moved into place only once it passes: a copy that fails is never left where the
    // wanted one goes (it would also block the next try)
    const work = mkdtempSync(join(dirname(fixTo), '.fixing-')), tmp = join(work, `copy${extname(fixTo)}`); // a name nobody can predict, in a folder of its own
    let left;
    try { // the whole repair is inside the cleanup: a mux that fails, or a measure that cannot read the copy, throws through here
      fixCopy(file, tmp, target.fix, need);
      const g = measure(tmp), again = rules.map((r) => ({ r, ok: r.ok(g) }));
      for (const { r, ok } of again.filter((x) => failed.some((y) => y.r === x.r) || !x.ok)) console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${r.label.padEnd(w)}  ${String(r.value(g)).padEnd(16)} (limit: ${r.limit}) measured on the fixed copy`);
      left = again.filter((x) => !x.ok).map(({ r }) => `${basename(file)} (fixed): ${r.label} ${r.value(g)}, ${r.limit}`);
      if (!left.length) {
        // published without replacing: a hard link fails if the name has appeared meanwhile (a copy that fails the same way, where links are not made)
        try { linkSync(tmp, fixTo); } catch (e) { if (e.code === 'EEXIST') fail(`${fixTo} appeared while the copy was made: nothing was written over it`); copyFileSync(tmp, fixTo, constants.COPYFILE_EXCL); }
      }
    } finally { rmSync(work, { recursive: true, force: true }); }
    return { unmet: left, file: fixTo };
  }
  return { unmet: mine(), file };
}

// ------------------------------------------------------------------ deliver
async function deliver(folderArg, specs, target = null) {
  if (!folderArg || !specs.length) usage();
  const folder = resolve(folderArg);
  if (basename(folder).endsWith('-work')) fail(`${basename(folder)} ends in -work, the name of a folder that is thrown away`);
  const items = specs.map((s) => {
    const i = s.lastIndexOf('=');
    const renamed = i > 0 && !s.slice(i + 1).includes('/');
    return { from: resolve(renamed ? s.slice(0, i) : s), name: renamed ? s.slice(i + 1) : basename(s) };
  });
  // Every check first: nothing is copied unless everything can be.
  const names = new Set();
  const manifests = new Map();
  for (const it of items) {
    const ext = extname(it.name).toLowerCase();
    if (!existsSync(it.from) || !statSync(it.from).isFile()) fail(`${it.from}: no such file`);
    if (extname(it.from).toLowerCase() !== ext) fail(`${it.name}: a new name keeps the format (${extname(it.from)})`);
    it.kind = VIDEO.includes(ext) ? 'video' : IMAGE.includes(ext) ? 'image' : TEXT.includes(ext) ? 'text' : null;
    if (!it.kind) fail(`${it.name}: not something to deliver (${[...VIDEO, ...IMAGE, ...TEXT].join(' ')})`);
    if (DRAFT.test(it.name)) fail(`${it.name}: a draft is not delivered. Render the master, or rename the file if it is one`);
    if (names.has(it.name)) fail(`${it.name}: named twice`);
    if (!it.name.startsWith(basename(folder))) fail(`${it.name} does not start with ${basename(folder)}: the film gets a folder of its own, named after it`);
    names.add(it.name);
    it.work = workOf(it.from);
    const home = it.work || dirname(it.from);
    if (inside(folder, home)) fail(`${folder} is inside ${home}, where the film was made: it would go to the Trash with it`);
    if (inside(it.from, folder)) fail(`${it.from} is already inside ${folder}`);
    it.to = join(folder, it.name);
    it.sourceSha = sha(it.from);
    if (it.work && !manifests.has(it.work)) manifests.set(it.work, readManifest(it.work));
    if (existsSync(it.to)) {
      const was = (manifests.get(it.work) || []).find((e) => e.to === it.to);
      const now = sha(it.to);
      if (now !== it.sourceSha && !(was && was.sourceSha === it.sourceSha && was.sha === now)) {
        fail(`${it.to} is already delivered, with other content. Deliver the new cut under a new name (-v2), or move the old one to the Trash first`);
      }
      it.skip = true;
    }
    if (it.kind === 'video') {
      it.probe = probe(it.from);
      const ch = it.probe.chapters || [];
      if (ch.length) {
        const text = ch.map((c) => `${clock(Number(c.start_time))} ${c.tags?.title || ''}`.trim()).join('\n') + '\n';
        const to = join(folder, it.name.replace(/\.[^.]+$/, '') + '-chapters.txt');
        if (names.has(basename(to))) fail(`${basename(to)}: named twice`);
        names.add(basename(to));
        if (existsSync(to) && readFileSync(to, 'utf8') !== text) fail(`${to} is already delivered, with other content`);
        it.chapters = { to, text, list: ch };
      }
    }
  }

  // Covers are optimised on a staged copy before they land, so a folder on a synced drive
  // receives the final bytes once and its trash never gets the originals.
  const images = items.filter((it) => !it.skip && it.kind === 'image');
  const stage = mkdtempSync(join(tmpdir(), 'deliver-stage-'));
  let optim = null;
  try {
    // A platform's limits, measured on each video as it is: one not met stops everything before a copy is made. A video
    // that fails on loudness and true peak alone is delivered as a fixed copy (audio re-encoded, video copied, measured
    // again), staged like a cover: the render's own file is never touched.
    if (target) {
      if (!items.some((it) => it.kind === 'video')) fail(`--for ${target.name}: nothing to check, no video among the files`);
      const unmet = [];
      for (const it of items.filter((x) => x.kind === 'video')) {
        // a video already delivered (maybe without --for) is not trusted: the copy that is there is what gets checked, and
        // never changed: a copy that fails is refused, and the way out is a new name
        if (it.skip) {
          const r = checkTarget(it.to, target);
          unmet.push(...r.unmet.map((u) => `${u} (already delivered, as it is: deliver the new cut under a new name, -v2)`));
          continue;
        }
        const r = checkTarget(it.from, target, join(stage, it.name));
        if (r.file !== it.from) { it.staged = r.file; it.repaired = true; }
        unmet.push(...r.unmet);
      }
      if (unmet.length) { rmSync(stage, { recursive: true, force: true }); fail(`${unmet.length} limit(s) of ${target.name} not met, nothing was copied:\n  ${unmet.join('\n  ')}`); }
      console.log(`all of ${target.name}'s limits are met\n`);
    }
    for (const it of images) copyFileSync(it.from, (it.staged = join(stage, it.name)), constants.COPYFILE_FICLONE);
    if (images.length) optim = await imageOptim(images.map((i) => i.staged));
    mkdirSync(folder, { recursive: true });
    for (const it of items) {
      if (!it.skip) {
        const src = it.staged || it.from;
        copyFileSync(src, it.to, constants.COPYFILE_FICLONE | constants.COPYFILE_EXCL);
        if (sha(it.to) !== sha(src)) fail(`${it.to}: the copy differs from ${src}`);
      }
      if (it.chapters) writeFileSync(it.chapters.to, it.chapters.text);
    }
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }

  console.log(`delivered → ${folder}`);
  for (const it of items) {
    const size = statSync(it.to).size;
    const tag = it.skip ? '  (already there)' : '';
    if (it.kind === 'video') {
      const P = probe(it.to); // what was delivered, not what it was made from: a repaired copy is another file
      const v = P.streams.find((s) => s.codec_type === 'video');
      const audio = P.streams.some((s) => s.codec_type === 'audio');
      const [n, d] = String(v.avg_frame_rate || v.r_frame_rate).split('/').map(Number);
      const fps = d ? n / d : n;
      const dur = Number(P.format.duration);
      const frames = v.nb_frames ? Number(v.nb_frames) : null;
      const tags = [v.color_primaries, v.color_transfer, v.color_space].filter(Boolean);
      const bits = (v.pix_fmt || '').match(/(10|12)le$/)?.[1], alpha = hasAlpha(v); // ProRes 4444 decodes 12-bit
      console.log(`  ${it.name}  ${v.width}×${v.height}  ${+fps.toFixed(3)} fps  ${dur.toFixed(2)} s  ${frames ?? '?'} frames  ${v.codec_name}` +
        `${bits ? ` ${bits}-bit` : ''}${alpha ? ' alpha' : ''}  ${tags.length ? tags[0] : 'untagged'}  ${audio ? 'audio' : 'no audio'}  ${mb(size)}${tag}`);
      if (frames != null && Math.abs(frames - Math.round(fps * dur)) > 1) console.log(`    warning: ${frames} frames in ${dur.toFixed(2)} s at ${fps} fps`);
      if (extname(it.name) !== '.gif' && !(tags.length === 3 && tags.every((t) => t === 'bt709'))) {
        console.log(`    warning: colour tags ${tags.join('/') || 'missing'}, not BT.709: players will guess the colours`);
      }
      if (it.chapters) {
        const c = it.chapters.list;
        console.log(`  ${basename(it.chapters.to)}  ${c.length} chapters, for a YouTube description`);
        if (Number(c[0].start_time) !== 0) console.log('    warning: YouTube wants the first chapter at 0:00');
        const short = c.filter((x) => Number(x.end_time) - Number(x.start_time) < 10);
        if (short.length) console.log(`    warning: YouTube wants each chapter 10 s or longer (${short.map((x) => x.tags?.title || x.id).join(', ')})`);
      }
    } else if (it.kind === 'image' && !it.skip) {
      const before = statSync(it.from).size;
      const a = dims(it.from), b = dims(it.to);
      const ssim = optim === 'ImageOptim' ? ssimOf(it.from, it.to) : null;
      console.log(`  ${it.name}  ${b}  ${mb(before)} → ${mb(size)}${ssim != null ? `  SSIM ${ssim.toFixed(4)}` : ''}`);
      if (a !== b) fail(`${it.to}: ${a} became ${b} in ImageOptim`);
      if (ssim != null && ssim < 0.995) console.log('    warning: look at it before using it: a gradient can band in a palette');
      if (size > 2 * 1048576) console.log('    warning: over 2 MB, which YouTube refuses for a thumbnail');
    } else {
      console.log(`  ${it.name}  ${mb(size)}${tag}`);
    }
  }
  if (optim) console.log(`covers: ${optim}`);
  for (const [work, entries] of manifests) {
    const mine = items.filter((it) => it.work === work);
    const kept = entries.filter((e) => !mine.some((it) => it.to === e.to));
    // repaired: the delivered file is NOT the render's bytes (frame rate, audio re-encoded): it does not stand for the render
    const now = mine.map((it) => ({ name: it.name, from: it.from, to: it.to, sourceSha: it.sourceSha, sha: sha(it.to), ...((it.repaired ?? entries.find((e) => e.to === it.to)?.repaired) ? { repaired: true } : {}) }));
    writeFileSync(join(work, '.delivered.json'), JSON.stringify([...kept, ...now], null, 2) + '\n');
  }
  console.log(`\n  ${openLine(folder)}`);
  for (const work of manifests.keys()) {
    console.log(`\nthe work folder stays, ${mb(kb(work))}: ${work}\n  once the film is out: node deliver.mjs trash ${q(work)} --kit <repo>/scripts/film`);
  }
  if (items.some((it) => !it.work)) console.log('\nnote: some files came from outside a *-work folder, so nothing records that they were delivered');
}

async function imageOptim(files) {
  const app = '/Applications/ImageOptim.app';
  if (process.env.OPTIM === '0') return 'as rendered (OPTIM=0)';
  if (process.platform !== 'darwin' || !existsSync(app)) return 'as rendered: ImageOptim is not installed';
  const wasOpen = run('pgrep', ['-x', 'ImageOptim']).status === 0;
  run('open', ['-g', '-a', app, ...files]);
  const queue = () => {
    const r = run('osascript', ['-e', 'tell application "ImageOptim" to do queuecount command']);
    if (r.status !== 0) fail(`ImageOptim does not answer: ${r.stderr.trim()}`);
    return r.stdout.trim();
  };
  await sleep(3000); // the files reach the queue after open returns
  const t0 = Date.now();
  for (let zeros = 0; zeros < 2;) {
    if (Date.now() - t0 > 600e3) fail('ImageOptim did not finish in 10 minutes');
    zeros = queue() === '0' ? zeros + 1 : 0;
    if (zeros < 2) await sleep(zeros ? 3000 : 2000);
  }
  if (!wasOpen) run('osascript', ['-e', 'quit app "ImageOptim"']);
  return 'ImageOptim';
}
function ssimOf(a, b) {
  const r = run('ffmpeg', ['-hide_banner', '-i', a, '-i', b, '-lavfi', '[0]format=rgb24[x];[1]format=rgb24[y];[x][y]ssim', '-f', 'null', '-']);
  const m = r.stderr.match(/All:([\d.]+)/);
  return m ? Number(m[1]) : null;
}

// ------------------------------------------------------------------ trash
/** The folder to the Trash, never deleted outright: macOS's trash or Finder, Linux's gio or trash-cli,
 *  Windows' Recycle Bin (the path given through the environment, so no quoting reaches PowerShell). */
function toTrash(dir) {
  if (platform() === 'darwin') {
    return existsSync('/usr/bin/trash') ? run('/usr/bin/trash', [dir])
      : run('osascript', ['-e', `tell application "Finder" to delete (POSIX file ${JSON.stringify(dir)})`]);
  }
  // started from outside the folder (Windows will not move a folder a process stands in), and this process stepped out of it too
  const outside = dirname(dir);
  try { if (inside(process.cwd(), dir)) process.chdir(outside); } catch { /* the move says what went wrong */ }
  if (WIN) {
    // first a rename there and back, which fails at once on a folder in use, where the move would raise a dialog
    try { renameSync(dir, `${dir}.moving`); renameSync(`${dir}.moving`, dir); } catch (e) {
      return { status: 1, stderr: `${e.code}: a shell or a program whose current folder is inside it keeps it: step out of it, then run this again` };
    }
    const r = run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Add-Type -AssemblyName Microsoft.VisualBasic; '
      + "[Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($env:MANOVELLA_TRASH, 'OnlyErrorDialogs', 'SendToRecycleBin')"],
    { cwd: outside, env: { ...process.env, MANOVELLA_TRASH: dir } });
    if (r.status !== 0) r.stderr = `${(r.stderr || '').trim()}\n  (a shell or a program whose current folder is inside it keeps it: step out of it, then run this again)`;
    return r;
  }
  const gio = run('gio', ['trash', dir], { cwd: outside });
  if (!gio.error && gio.status === 0) return gio;
  const cli = run('trash-put', [dir], { cwd: outside });
  if (!cli.error) return cli;
  return gio.error ? { status: 1, stderr: 'no trash here: install gio (glib) or trash-cli' } : gio;
}
function trash(workArg, flags) {
  if (!workArg) usage();
  const work = resolve(workArg);
  if (!existsSync(work) || !statSync(work).isDirectory()) fail(`${work}: no such folder`);
  const base = flags.root ? resolve(flags.root) : WORK_ROOT;
  if (work === base || !inside(work, base)) fail(`${work} is not inside ${base}: only a film's work folder there is thrown away (one begun before the work root changed: --root <the folder it is in>)`);
  if (!basename(work).endsWith('-work')) {
    fail(`${basename(work)} does not end in -work. A folder from before the split: deliver its finished files first, then rename it <name>-work`);
  }
  const files = walk(work);
  // A film page, or the script that sets its PROMO_META (a kit may keep it in a shared .js). A
  // delivery folder never holds either. The folder they sit in is the one a kit mirrors.
  const pages = files.filter((f) => /\.(html|js)$/.test(f) && readFileSync(f, 'utf8').includes('PROMO_META'));
  if (!pages.length) fail(`${work} holds no film source (an .html or .js setting PROMO_META): is it a delivery folder?`);
  const segs = pages.map((p) => dirname(p).split(sep));
  let n = 0;
  while (segs.every((s) => n < s.length && s[n] === segs[0][n])) n++;
  const root = segs[0].slice(0, n).join(sep) || sep;

  // A source file is safe when its content is a blob some remote branch of the kit's repository
  // reaches: at any path, in any commit, so a kit that was edited after the film, or reorganised,
  // still counts. Objects are compared as git hashes them, never by path, so no path has to agree.
  const lost = [];
  const kit = flags.kit ? resolve(flags.kit) : null;
  const git = (argv) => run('git', ['-C', kit, ...argv], { maxBuffer: 1 << 30 });
  const objects = (...refs) => new Set(git(['rev-list', '--objects', ...refs]).stdout.split('\n')
    .map((l) => (l.match(/^[0-9a-f]{40}(?:[0-9a-f]{24})?(?= |$)/) || [])[0]).filter(Boolean)); // each record starts with an id
  let repo = null, pushed = null, anywhere = null, bySha = null;
  if (kit) {
    if (!existsSync(kit) || !statSync(kit).isDirectory()) fail(`--kit ${kit}: no such folder`);
    repo = git(['rev-parse', '--show-toplevel']).stdout.trim();
    if (!repo) fail(`--kit ${kit} is not in a git repository`);
    pushed = objects('--remotes');
  }
  // Source is code wherever it is, and everything else in the page's own folder: a picture the page
  // draws exists nowhere else either. Not the tools' own files, not a video (a
  // render, below), not what the tools write to be looked at (code in such a folder still counts).
  const isVideo = (f) => VIDEO.includes(extname(f).toLowerCase());
  const review = (f) => REVIEW_FILE.test(basename(f)) || relative(work, dirname(f)).split(sep).some((d) => REVIEW_DIR.test(d));
  // A render counts as delivered only while its copy is still where it went, with the bytes it
  // left with: the manifest records a delivery, not that the copy survived it.
  const manifest = readManifest(work);
  const kept = (e) => typeof e.to === 'string' && existsSync(e.to) && sha(e.to) === e.sha;
  // a repaired copy (made by deliver --for) is not the render: the render's frames or audio are in no delivered file
  const delivered = new Set(manifest.filter((e) => kept(e) && !e.repaired).map((e) => e.sourceSha));
  const repairedOnly = new Map(manifest.filter((e) => kept(e) && e.repaired && !delivered.has(e.sourceSha)).map((e) => [e.sourceSha, e.to]));
  const why = (s, none) => (repairedOnly.has(s) ? `its only delivered form is a repaired copy, which cannot give back what the repair dropped: ${repairedOnly.get(s)}` : gone.has(s) ? `its delivered copy is gone or changed: ${gone.get(s)}` : none);
  const gone = new Map(manifest.filter((e) => !kept(e)).map((e) => [e.sourceSha, e.to]));
  // A page's own folder, not the folder the pages have in common: with an older page kept in
  // another folder that is the whole work folder, and every still and original in it became source.
  const pageDirs = [...new Set(pages.map((p) => dirname(p)))], withPage = (f) => pageDirs.some((d) => inside(f, d));
  // A file that is not code and was delivered is safe where it went, wherever it sits here: with the
  // page at the top of the work folder (a folder from before src/), a delivered poster is beside it.
  const sources = files.filter((f) => !TOOLS_OWN.includes(basename(f)) && !isVideo(f)
    && (SOURCE.includes(extname(f).toLowerCase()) || (withPage(f) && !review(f) && !delivered.has(sha(f)))));
  let current = 0, history = 0, generated = 0;
  for (const f of sources) {
    const rel = relTo(root, f);
    if (!kit) { lost.push(`${rel}  (source, no --kit given)`); continue; }
    // hashed as it is, and as git would store it at that path: under core.autocrlf (Windows' Git) a CRLF copy is
    // the LF blob, and a file committed with its CRLF is itself; either one pushed is safe
    const hashes = [...new Set([git(['hash-object', '--no-filters', '--', f]).stdout.trim(), ...(rel.startsWith('..') ? [] : [git(['hash-object', `--path=${rel}`, '--', f]).stdout.trim()])])];
    const has = (set) => hashes.some((h) => set.has(h));
    const same = rel.startsWith('..') ? null : join(kit, rel);
    if (has(pushed)) {
      if (same && existsSync(same) && sha(same) === sha(f)) current++; else history++;
      continue;
    }
    if (same && git(['check-ignore', '-q', '--', rel]).status === 0) { generated++; continue; }
    // lost: say why, since the fix differs
    anywhere ??= objects('--all');
    if (!bySha) { bySha = new Map(); for (const k of walk(kit)) bySha.set(sha(k), k); }
    const why = has(anywhere) ? `committed in ${basename(repo)}, not on any remote branch: push it (or fetch)`
      : bySha.has(sha(f)) ? `in the kit as ${relTo(kit, bySha.get(sha(f)))}, not committed`
      : same && existsSync(same) ? `differs from the kit's ${rel}`
      : 'not in the kit';
    lost.push(`${rel}  (source, ${why})`);
  }
  for (const f of files.filter((x) => isVideo(x) && !DRAFT.test(relative(work, x)))) {
    const s = sha(f);
    if (delivered.has(s)) continue;
    lost.push(`${relTo(work, f)}  (render, ${why(s, 'never delivered')})`);
  }
  // What is left is neither source nor a render. A loose file at the top (a poster, notes, a track)
  // must have been delivered; the folders beside the source are counted and shown, not judged: a
  // folder of stills is in every work folder, and refusing them all would make --discard a habit.
  const isSource = new Set(sources), beside = new Map();
  for (const f of files.filter((x) => !isSource.has(x) && !isVideo(x) && !TOOLS_OWN.includes(basename(x)) && !SOURCE.includes(extname(x).toLowerCase()) && !withPage(x))) {
    const rel = relTo(work, f), top = rel.split('/')[0];
    if (top !== rel) { const b = beside.get(top) || { n: 0, bytes: 0 }; b.n++; b.bytes += statSync(f).size; beside.set(top, b); continue; }
    if (review(f)) continue;
    const s = sha(f);
    if (delivered.has(s)) continue;
    lost.push(`${rel}  (loose file, ${why(s, 'kept nowhere: deliver it, or put it with the source')})`);
  }

  console.log(`${work}  ${mb(kb(work))}`);
  if (kit) console.log(`  kit: ${kit}, in ${repo}`);
  console.log(`  source: ${sources.length} files: ${current} in the kit, ${history} only in its pushed history, ${generated} generated (ignored by it), ${sources.length - current - history - generated} kept nowhere`);
  console.log(`  delivered from it: ${manifest.length} files, ${delivered.size} still in place`);
  if (beside.size) console.log(`  beside the source, not checked: ${[...beside].map(([d, b]) => `${d}/ ${b.n} file${b.n === 1 ? '' : 's'}, ${mb(b.bytes)}`).join(' · ')}`);
  if (lost.length) {
    console.log(`\nexists nowhere else, and goes with the folder:\n${lost.map((l) => '  ' + l).join('\n')}`);
    if (!flags.discard) fail(`${lost.length} file(s) above would be lost. Commit them to the kit, deliver them, or pass --discard once the user has seen this list and said they can go`);
  }
  if (DRY) { console.log('\nDRY=1: nothing moved'); return; }
  const r = toTrash(work);
  if (r.status !== 0 || existsSync(work)) fail(`the move to the Trash failed: ${(r.stderr || r.error?.message || '').trim() || 'the folder is still there'}`);
  console.log(`\nmoved to the Trash: ${work}`);
}

// ------------------------------------------------------------------ selftest
function selftest() {
  const T = mkdtempSync(join(tmpdir(), 'deliver-selftest-'));
  const D = join(T, 'Downloads'), W = join(D, 'demo-work'), S = join(W, 'src');
  const put = (f, s) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); };
  const ff = (argv) => { const r = run('ffmpeg', ['-y', '-loglevel', 'error', ...argv]); if (r.status !== 0) throw new Error(r.stderr); };
  const g = (dir, ...argv) => {
    const r = run('git', ['-C', dir, '-c', 'user.name=selftest', '-c', 'user.email=selftest@example.invalid', '-c', 'core.hooksPath=/dev/null', ...argv]);
    if (r.status !== 0) throw new Error(`git ${argv.join(' ')}: ${r.stderr}`);
  };
  try {
    put(join(S, 'film.html'), '<script>window.PROMO_META = { width: 64, height: 64 }</script>');
    put(join(S, 'kit.js'), '// the kit\n');
    put(join(S, 'assets.js'), '// generated\n');
    put(join(S, 'package.json'), '{}\n');
    put(join(W, 'demo.srt'), '1\n00:00:00,000 --> 00:00:01,000\nHello\n');
    put(join(T, 'chapters.txt'), ';FFMETADATA1\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=0\nEND=10000\ntitle=One\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=10000\nEND=20000\ntitle=Two\n');
    const tagged = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
    ff(['-f', 'lavfi', '-i', 'color=c=gray:s=64x64:r=10:d=20', '-i', join(T, 'chapters.txt'), '-map', '0:v', '-map_chapters', '1', ...tagged, join(W, 'demo.mp4')]);
    ff(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=10:d=2', ...tagged, join(W, 'demo-preview.mp4')]);
    mkdirSync(join(W, 'v2'));
    ff(['-f', 'lavfi', '-i', 'color=c=blue:s=64x64:r=10:d=2', ...tagged, join(W, 'v2', 'x.mp4')]);
    ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x36', '-frames:v', '1', join(W, 'poster.png')]);
    mkdirSync(join(T, 'elsewhere-work')); put(join(T, 'elsewhere-work', 'f.html'), 'PROMO_META');
    put(join(T, 'prefs', 'settings.json'), JSON.stringify({ workRoot: D })); // Manovella's settings, the test's own
    put(join(D, 'demo-film', 'f.html'), 'PROMO_META');
    put(join(D, 'loose-work', 'x.txt'), 'no page here');
    // the kit: a repository with a remote, the page and kit.js committed, assets.js ignored
    const R = join(T, 'remote.git'), K = join(T, 'repo'), KF = join(K, 'scripts', 'film');
    mkdirSync(R); g(R, 'init', '-q', '--bare');
    mkdirSync(K); g(K, 'init', '-q', '-b', 'main'); g(K, 'remote', 'add', 'origin', R);
    put(join(KF, 'film.html'), readFileSync(join(S, 'film.html'))); put(join(KF, 'kit.js'), readFileSync(join(S, 'kit.js')));
    put(join(KF, '.gitignore'), 'assets.js\nnode_modules/\n');
    g(K, 'add', '-A'); g(K, 'commit', '-q', '-m', 'kit');

    const env = { FILM_DOWNLOADS: D, OPTIM: '0' };
    const cases = [
      ['deliver refuses a draft', 1, 'draft', [join(D, 'demo'), join(W, 'demo-preview.mp4')]],
      ['deliver refuses a folder inside the work folder', 1, 'Trash with', [join(W, 'demo'), join(W, 'demo.mp4')]],
      ['deliver refuses a folder named -work', 1, 'thrown away', [join(D, 'final-work'), join(W, 'demo.mp4')]],
      ['deliver refuses a missing file', 1, 'no such file', [join(D, 'demo'), join(W, 'nope.mp4')]],
      ['deliver refuses a folder not named after the film', 1, 'a folder of its own', [join(D, 'video'), join(W, 'demo.mp4')]],
      ['deliver copies, probes and writes the chapters', 0, 'demo-chapters.txt', [join(D, 'demo'), join(W, 'demo.mp4'), join(W, 'poster.png') + '=demo-poster.png']],
      ['deliver copies a subtitle file byte for byte', 0, 'demo.srt', [join(D, 'demo'), join(W, 'demo.mp4'), join(W, 'demo.srt')]],
      ['the delivered .srt is the same bytes', 'check', () => sha(join(D, 'demo', 'demo.srt')) === sha(join(W, 'demo.srt'))],
      ['the delivered video is the same bytes', 'check', () => sha(join(D, 'demo', 'demo.mp4')) === sha(join(W, 'demo.mp4'))],
      ['the chapter list is YouTube\'s', 'check', () => readFileSync(join(D, 'demo', 'demo-chapters.txt'), 'utf8') === '0:00 One\n0:10 Two\n'],
      ['a path with a space is printed quoted, ready to paste', 0, WIN ? `explorer "${join(T, 'My Drive', 'demo')}"` : `${platform() === 'darwin' ? 'open' : 'xdg-open'} '${join(T, 'My Drive', 'demo')}'`, [join(T, 'My Drive', 'demo'), join(W, 'poster.png') + '=demo-poster.png']],
      ['a second run skips what is there', 0, 'already there', [join(D, 'demo'), join(W, 'demo.mp4'), join(W, 'poster.png') + '=demo-poster.png']],
      ['deliver refuses other content under a delivered name', 1, 'other content', [join(D, 'demo'), join(W, 'v2', 'x.mp4') + '=demo.mp4']],
      ['trash refuses a folder outside the work root', 1, 'not inside', ['trash', join(T, 'elsewhere-work')]],
      ['the work root is workRoot in settings.json when FILM_DOWNLOADS is not set', 1, `not inside ${D}`, ['trash', join(T, 'elsewhere-work')], { FILM_DOWNLOADS: '', STUDIO_PREFS: join(T, 'prefs') }],
      ['a copy of this file on its own runs, as the guide copies it into src/', 'check', () => {
        put(join(T, 'alone', 'deliver.mjs'), readFileSync(SELF));
        const r = run(process.execPath, [join(T, 'alone', 'deliver.mjs'), 'trash', join(T, 'elsewhere-work')], { env: { ...process.env, ...env, FILM_DOWNLOADS: '', STUDIO_PREFS: join(T, 'prefs') } });
        return r.status === 1 && `${r.stdout}${r.stderr}`.includes(`not inside ${D}`);
      }],
      ['trash refuses a name without -work', 1, 'does not end in -work', ['trash', join(D, 'demo-film')]],
      ['the work root moved on: the film begun under the old one is refused, and the refusal says --root', 1, '--root <the folder it is in>', ['trash', join(D, 'demo-film')], { FILM_DOWNLOADS: join(T, 'elsewhere') }],
      ['with --root it is judged against that root, and the other checks still hold', 1, 'does not end in -work', ['trash', join(D, 'demo-film'), '--root', D], { FILM_DOWNLOADS: join(T, 'elsewhere') }],
      ['trash refuses a folder with no film source', 1, 'no film source', ['trash', join(D, 'loose-work')]],
      ['trash refuses with no kit', 1, 'kit.js  (source, no --kit given)', ['trash', W], { DRY: '1' }],
      ['trash refuses a kit committed but not pushed', 1, 'not on any remote branch', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['push', 'do', () => g(K, 'push', '-q', 'origin', 'main')],
      ['trash refuses an undelivered render', 1, 'v2/x.mp4  (render, never delivered)', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['drop it', 'do', () => rmSync(join(W, 'v2'), { recursive: true })],
      ['trash passes: pushed kit, generated file skipped, render delivered', 0, '1 generated (ignored by it), 0 kept nowhere', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['the delivered copy is replaced', 'do', () => { renameSync(join(D, 'demo', 'demo.mp4'), join(T, 'demo-delivered.mp4')); put(join(D, 'demo', 'demo.mp4'), 'another cut'); }],
      ['trash refuses a render whose delivered copy changed', 1, 'demo.mp4  (render, its delivered copy is gone or changed', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['the delivered copy is removed', 'do', () => rmSync(join(D, 'demo', 'demo.mp4'))],
      ['trash refuses a render whose delivered copy is gone', 1, 'its delivered copy is gone or changed', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['put it back', 'do', () => renameSync(join(T, 'demo-delivered.mp4'), join(D, 'demo', 'demo.mp4'))],
      ['the kit is edited after the film', 'do', () => { put(join(KF, 'kit.js'), '// the kit, edited\n'); g(K, 'commit', '-qam', 'edit'); g(K, 'push', '-q', 'origin', 'main'); }],
      ['a version only in the kit\'s pushed history is safe', 0, '1 in the kit, 1 only in its pushed history', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['change the page after the commit', 'do', () => put(join(S, 'film.html'), '<script>window.PROMO_META = { width: 65 }</script>')],
      ['trash refuses a page that differs from the kit', 1, "differs from the kit's film.html", ['trash', W, '--kit', KF], { DRY: '1' }],
      ['copy it into the kit, uncommitted', 'do', () => put(join(KF, 'next', 'film.html'), readFileSync(join(S, 'film.html')))],
      ['trash refuses a kit file not committed', 1, 'in the kit as next/film.html, not committed', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['trash --discard lists the loss and goes on', 0, 'film.html  (source, in the kit as', ['trash', W, '--kit', KF, '--discard'], { DRY: '1' }],
      ['DRY moved nothing', 'check', () => existsSync(W)],
      // every file, not only code: from a folder that passes again
      ['put the page back, drop the uncommitted copy', 'do', () => { put(join(S, 'film.html'), readFileSync(join(KF, 'film.html'))); rmSync(join(KF, 'next'), { recursive: true }); }],
      ['it passes again', 0, '0 kept nowhere', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['a picture the page draws, nowhere else', 'do', () => put(join(S, 'assets', 'room.jpg'), 'a picture')],
      ['trash refuses a picture in the source folder that the kit does not have', 1, 'assets/room.jpg  (source, not in the kit)', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['commit and push it', 'do', () => { put(join(KF, 'assets', 'room.jpg'), 'a picture'); g(K, 'add', '-A'); g(K, 'commit', '-q', '-m', 'picture'); g(K, 'push', '-q', 'origin', 'main'); }],
      ['a pushed picture is safe', 0, '2 in the kit, 1 only in its pushed history, 1 generated (ignored by it), 0 kept nowhere', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['frames the kit ignores, stills the tools wrote', 'do', () => { put(join(S, 'frames', 'f1.jpg'), 'a frame'); put(join(S, 'stills', 't00.00.png'), 'a still'); put(join(KF, '.gitignore'), 'assets.js\nnode_modules/\nframes/\n'); g(K, 'commit', '-qam', 'ignore frames'); g(K, 'push', '-q', 'origin', 'main'); }],
      ['ignored frames are generated, stills are not counted', 0, '2 in the kit, 1 only in its pushed history, 2 generated (ignored by it), 0 kept nowhere', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['notes at the top of the folder', 'do', () => put(join(W, 'notes.txt'), 'ideas')],
      ['trash refuses a loose file that was never delivered', 1, 'notes.txt  (loose file, kept nowhere', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['notes away; a folder of originals and one of stills beside the source', 'do', () => { rmSync(join(W, 'notes.txt')); put(join(W, 'codex', 'original.png'), 'an original'); put(join(W, 'stills', 'a.png'), 'a still'); put(join(W, 'contact.png'), 'a sheet'); put(join(W, 'sheet.png'), 'a sheet'); put(join(S, 'looks.png'), 'the looks'); }],
      ['folders beside the source are listed, not refused', 0, 'beside the source, not checked: codex/ 1 file, 0.0 MB · stills/ 1 file, 0.0 MB', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['an older page in a folder of its own, in the kit', 'do', () => { const old = '<script>window.PROMO_META = { width: 1 }</script>'; put(join(W, 'v1', 'film.html'), old); put(join(KF, 'v1', 'film.html'), old); g(K, 'add', '-A'); g(K, 'commit', '-q', '-m', 'v1'); g(K, 'push', '-q', 'origin', 'main'); }],
      ['two pages in two folders do not make the whole work folder source', 0, 'beside the source, not checked: codex/ 1 file, 0.0 MB · stills/ 1 file, 0.0 MB', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['code in a drafts folder', 'do', () => put(join(W, 'drafts', 'old.html'), '<p>an older page</p>')],
      ['trash still refuses code, wherever it is', 1, 'drafts/old.html  (source, not in the kit)', ['trash', W, '--kit', KF], { DRY: '1' }],
      ['that page away; both delivered copies of the poster removed', 'do', () => { rmSync(join(W, 'drafts'), { recursive: true }); rmSync(join(D, 'demo', 'demo-poster.png')); rmSync(join(T, 'My Drive', 'demo', 'demo-poster.png')); }],
      ['a folder from before src/: the page at its top, a cover beside it', 'do', () => { put(join(D, 'flat-work', 'film.html'), readFileSync(join(KF, 'film.html'))); ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x36', '-frames:v', '1', join(D, 'flat-work', 'cover.png')]); }],
      ['trash refuses the cover while it is not delivered', 1, 'cover.png  (source, not in the kit)', ['trash', join(D, 'flat-work'), '--kit', KF], { DRY: '1' }],
      ['deliver it', 0, 'flat-cover.png', [join(D, 'flat'), join(D, 'flat-work', 'cover.png') + '=flat-cover.png']],
      ['a delivered cover beside a page at the top is safe', 0, '0 kept nowhere', ['trash', join(D, 'flat-work'), '--kit', KF], { DRY: '1' }],
      ['trash refuses a loose file whose delivered copy is gone', 1, 'poster.png  (loose file, its delivered copy is gone or changed', ['trash', W, '--kit', KF], { DRY: '1' }],
      // --for x: each limit measured on the file. A sine's loudness is its peak here, so -14 LUFS is a peak of -14 dBFS, well under -2
      ['files for the targets', 'do', () => {
        const X = join(T, 'xt'), vid = ['-f', 'lavfi', '-i', 'testsrc2=s=128x72:r=30:d=2'], snd = (dB) => ['-f', 'lavfi', '-i', `sine=f=1000:d=2,volume=${dB}dB,pan=stereo|c0=c0|c1=c0`];
        const enc = ['-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest'];
        mkdirSync(X, { recursive: true });
        ff([...vid, ...snd(4), ...enc, '-movflags', '+faststart', join(X, 'xtarget.mp4')]);
        ff([...vid, ...snd(17), ...enc, '-movflags', '+faststart', join(X, 'loud.mp4')]);
        ff([...vid, ...snd(4), ...enc, join(X, 'slow-start.mp4')]);
        ff([...vid, ...snd(4), '-c:v', 'libx264', '-pix_fmt', 'yuv444p', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', join(X, 'y444.mp4')]);
        const bt709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1']; // as render.mjs tags it
        ff([...vid.slice(0, 3), 'testsrc2=s=128x72:r=60:d=2', ...snd(4), ...enc, ...bt709, '-movflags', '+faststart', join(X, 'fps60.mp4')]);
        ff([...vid.slice(0, 3), 'testsrc2=s=128x72:r=40:d=2', ...snd(4), ...enc, ...bt709, '-movflags', '+faststart', join(X, 'fps40.mp4')]);
        ff([...vid.slice(0, 3), 'testsrc2=s=128x72:r=60:d=2', ...snd(4), ...enc, '-colorspace', 'smpte170m', '-color_primaries', 'smpte170m', '-color_trc', 'smpte170m', '-movflags', '+faststart', join(X, 'fps60-601.mp4')]);
        ff(['-i', join(X, 'loud.mp4'), '-i', join(X, 'loud.mp4'), '-map', '0', '-map', '1:a', '-c', 'copy', join(X, 'two-audio.mp4')]);
        ff([...vid, ...snd(17), '-vf', 'setsar=6/5', ...enc.slice(2), '-c:v', 'libx264', '-movflags', '+faststart', join(X, 'sar.mp4')]);
        // a chaptered 60 fps film as render.mjs writes one (its chapter list as ffmetadata); and a variable-rate one: 60 a second for 0.3 s, then 10
        writeFileSync(join(X, 'chapters.txt'), ';FFMETADATA1\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=0\nEND=2000\ntitle=Intro\n');
        ff([...vid.slice(0, 3), 'testsrc2=s=128x72:r=60:d=2', ...snd(4), '-i', join(X, 'chapters.txt'), '-map', '0:v', '-map', '1:a', '-map_chapters', '2', ...enc.slice(0, 6), '-c:a', 'aac', ...bt709, '-movflags', '+faststart', join(X, 'chap60.mp4')]);
        ff([...vid.slice(0, 3), 'testsrc2=s=128x72:r=60:d=2', '-vf', "select='lt(t,0.3)+not(mod(n,6))'", '-fps_mode', 'vfr', ...enc.slice(0, 6), ...bt709, '-movflags', '+faststart', join(X, 'vfr.mp4')]);
        // a MOV with an ordinary subtitle AND a chapter track, both tagged 'text'; a clip alternating 33 and 50 ms between frames (r_frame_rate says 60/1);
        // a Matroska file with an SRT track, which an MP4 cannot hold, so its repair fails in the mux
        writeFileSync(join(X, 'sub.srt'), '1\n00:00:00,000 --> 00:00:01,500\nHello\n'); writeFileSync(join(X, 'chapters.txt'), ';FFMETADATA1\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=0\nEND=2000\ntitle=Intro\n');
        ff([...vid.slice(0, 3), 'testsrc2=s=128x72:r=60:d=2', ...snd(4), '-i', join(X, 'sub.srt'), '-i', join(X, 'chapters.txt'), '-map', '0:v', '-map', '1:a', '-map', '2:s', '-map_chapters', '3', ...enc.slice(0, 6), '-c:a', 'aac', '-c:s', 'mov_text', ...bt709, '-movflags', '+faststart', join(X, 'ms.mov')]);
        ff([...vid.slice(0, 3), 'testsrc2=s=128x72:r=60:d=2', '-vf', "select='eq(mod(n,5),0)+eq(mod(n,5),2)'", '-fps_mode', 'vfr', ...enc.slice(0, 6), '-movflags', '+faststart', join(X, 'vfr3350.mp4')]);
        ff([...vid, ...snd(4), '-i', join(X, 'sub.srt'), '-map', '0:v', '-map', '1:a', '-map', '2:s', ...enc.slice(0, 6), '-c:a', 'aac', '-c:s', 'subrip', join(X, 'bad.mkv')]);
        mkdirSync(join(X, 'mkvout'));
        // 40.1 fps (over by 0.25 %); a 1920x1080 picture turned 90 degrees by its display matrix (shown 1080x1920: over 1900), and a 1080x1920 one turned back (shown 1920x1080)
        ff([...vid.slice(0, 3), 'testsrc2=s=128x72:r=40.1:d=2', ...enc.slice(0, 6), '-movflags', '+faststart', join(X, 'fps401.mp4')]);
        const plain = (name, size) => ff(['-f', 'lavfi', '-i', `color=c=gray:s=${size}:r=5:d=1`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', join(X, name)]);
        plain('plain-land.mp4', '1920x1080'); plain('plain-port.mp4', '1080x1920');
        ff(['-display_rotation', '90', '-i', join(X, 'plain-land.mp4'), '-c', 'copy', '-movflags', '+faststart', join(X, 'turned-land.mp4')]);
        ff(['-display_rotation', '90', '-i', join(X, 'plain-port.mp4'), '-c', 'copy', '-movflags', '+faststart', join(X, 'turned-port.mp4')]);
        ff(['-i', join(X, 'loud.mp4'), '-c', 'copy', '-timecode', '01:00:00:00', '-movflags', '+faststart', join(X, 'tc.mp4')]);
        writeFileSync(join(X, 'sub.srt'), '1\n00:00:00,000 --> 00:00:01,500\nHello\n');
        ff(['-i', join(X, 'loud.mp4'), '-i', join(X, 'sub.srt'), '-map', '0', '-map', '1', '-c', 'copy', '-c:s', 'mov_text', '-movflags', '+faststart', join(X, 'loud-sub.mp4')]);
        ff(['-f', 'lavfi', '-i', 'color=c=gray:s=3840x2160:r=5:d=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', join(X, 'uhd.mp4')]);
        ff(['-f', 'lavfi', '-i', 'color=c=gray:s=400x100:r=5:d=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', join(X, 'wide.mp4')]);
        ff(['-f', 'lavfi', '-i', 'color=c=gray:s=128x72:r=1:d=150', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', join(X, 'long.mp4')]);
        copyFileSync(join(X, 'xtarget.mp4'), join(X, 'fake.gif'));
        ff(['-f', 'lavfi', '-i', 'testsrc2=s=128x72:r=120:d=1', ...enc.slice(0, 6), '-movflags', '+faststart', join(X, 'fast.mp4')]);
        ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=10:d=1', join(X, 'ok.gif')]);
        ff(['-f', 'lavfi', '-i', 'testsrc2=s=32x32:r=40:d=10', join(X, 'long.gif')]);                     // 400 frames
        ff(['-f', 'lavfi', '-i', 'color=c=gray:s=1400x40:r=10:d=1', join(X, 'wide.gif')]);
        ff(['-f', 'lavfi', '-i', 'color=c=gray:s=1280x1080:r=10:d=23', join(X, 'heavy.gif')]);          // 230 frames: 318 million pixels, under 350 frames
      }],
      ['a video that meets X: every limit with its number', 0, "all of X's limits are met", ['check', join(T, 'xt', 'xtarget.mp4'), '--for', 'x']],
      ['  and prints the measured loudness and peak', 0, 'LUFS', ['check', join(T, 'xt', 'xtarget.mp4'), '--for', 'x']],
      ['a video too loud fails on loudness and true peak', 1, 'FAIL  true peak', ['check', join(T, 'xt', 'loud.mp4'), '--for', 'x']],
      ['a video with mdat before moov fails faststart', 1, 'FAIL  faststart', ['check', join(T, 'xt', 'slow-start.mp4'), '--for', 'x']],
      ['a 4:4:4 video fails the pixel format', 1, 'FAIL  pixel format', ['check', join(T, 'xt', 'y444.mp4'), '--for', 'x']],
      ['a 40 fps video is within the 40 (timestamps rounded to the timebase do not fail it)', 0, "all of X's limits are met", ['check', join(T, 'xt', 'fps40.mp4'), '--for', 'x']],
      ['a 40.1 fps video fails the 40: the tolerance is the timestamps\' rounding, not a blanket', 1, 'FAIL  frame rate', ['check', join(T, 'xt', 'fps401.mp4'), '--for', 'x']],
      ['a landscape picture turned by its display matrix is judged as displayed: 1080x1920 is over 1900', 1, 'FAIL  resolution', ['check', join(T, 'xt', 'turned-land.mp4'), '--for', 'x']],
      ['  a portrait one turned back is 1920x1080, which passes', 0, "all of X's limits are met", ['check', join(T, 'xt', 'turned-port.mp4'), '--for', 'x']],
      ['a 60 fps video, as render.mjs makes it, fails X\'s 40', 1, 'FAIL  frame rate', ['check', join(T, 'xt', 'fps60.mp4'), '--for', 'x']],
      ['  with --fix it is written at 30 fps, measured on the copy', 0, 'measured on the fixed copy', ['check', join(T, 'xt', 'fps60.mp4'), '--for', 'x', '--fix', join(T, 'xt', 'fps60-fixed.mp4')]],
      ['  and the copy has 30 fps, the same seconds, its sound', 'check', () => { const p = (f) => JSON.parse(run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', f]).stdout); const a = p(join(T, 'xt', 'fps60.mp4')), b = p(join(T, 'xt', 'fps60-fixed.mp4')); return b.streams.find((x) => x.codec_type === 'video').avg_frame_rate === '30/1' && Math.abs(a.format.duration - b.format.duration) < 0.1 && b.streams.some((x) => x.codec_type === 'audio'); }],
      ['a video with a subtitle track keeps it through the fix (mov_text)', 0, 'measured on the fixed copy', ['check', join(T, 'xt', 'loud-sub.mp4'), '--for', 'x', '--fix', join(T, 'xt', 'loud-sub-fixed.mp4')]],
      ['  the fixed copy still has its subtitle stream', 'check', () => run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', join(T, 'xt', 'loud-sub-fixed.mp4')]).stdout.includes('mov_text')],
      ['the repair is moved into place only once it passes: no temporary file is left beside it', 'check', () => !readdirSync(join(T, 'xt')).some((n) => n.includes('.fixing')) && existsSync(join(T, 'xt', 'fps60-fixed.mp4'))],
      ['a file that fails faststart alone is repaired by a remux', 0, 'measured on the fixed copy', ['check', join(T, 'xt', 'slow-start.mp4'), '--for', 'x', '--fix', join(T, 'xt', 'slow-start-fixed.mp4')]],
      ['a chaptered film: its chapter track is not a stream to refuse, the chapters are kept, nothing extra is added', 0, 'measured on the fixed copy', ['check', join(T, 'xt', 'chap60.mp4'), '--for', 'x', '--fix', join(T, 'xt', 'chap60-fixed.mp4')]],
      ['  the repaired copy has its chapter, and one video and one audio stream besides the chapter track', 'check', () => { const p = JSON.parse(run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_chapters', join(T, 'xt', 'chap60-fixed.mp4')]).stdout); const c = (t) => p.streams.filter((x) => x.codec_type === t).length; return p.chapters.length === 1 && p.chapters[0].tags.title === 'Intro' && c('video') === 1 && c('audio') === 1 && c('subtitle') === 0; }],
      ['a variable-rate file that presents 60 frames a second fails the frame rate whatever its average says', 1, 'FAIL  frame rate', ['check', join(T, 'xt', 'vfr.mp4'), '--for', 'x']],
      ['a MOV\'s ordinary subtitle is not taken for the chapter track: it is kept, and so are the chapters', 0, 'measured on the fixed copy', ['check', join(T, 'xt', 'ms.mov'), '--for', 'x', '--fix', join(T, 'xt', 'ms-fixed.mp4')]],
      ['  the repaired copy has its subtitle (one) and its chapter', 'check', () => { const p = JSON.parse(run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_chapters', join(T, 'xt', 'ms-fixed.mp4')]).stdout); return p.chapters.length === 1 && p.streams.filter((x) => x.codec_name === 'mov_text').length === 1; }],
      ['a clip that alternates 33 and 50 ms between frames is judged on its packets (30 fps), not on r_frame_rate (60/1)', 0, "all of X's limits are met", ['check', join(T, 'xt', 'vfr3350.mp4'), '--for', 'x']],
      ['a mux that fails leaves no temporary folder where the copy was to go', 1, 'could not be written', ['check', join(T, 'xt', 'bad.mkv'), '--for', 'x', '--fix', join(T, 'xt', 'mkvout', 'bad.mp4')]],
      ['  none: the folder is empty', 'check', () => readdirSync(join(T, 'xt', 'mkvout')).length === 0],
      ['more than one audio stream is refused, by name', 1, '2 audio streams', ['check', join(T, 'xt', 'two-audio.mp4'), '--for', 'x']],
      ['non-square pixels are held to the displayed aspect and their repair refused', 1, 'non-square pixels', ['check', join(T, 'xt', 'sar.mp4'), '--for', 'x', '--fix', join(T, 'xt', 'sar-fixed.mp4')]],
      ['  and nothing was written', 'check', () => !existsSync(join(T, 'xt', 'sar-fixed.mp4'))],
      ['a frame-rate repair of colour not tagged BT.709 is refused, not re-tagged', 1, 'not BT.709 limited', ['check', join(T, 'xt', 'fps60-601.mp4'), '--for', 'x', '--fix', join(T, 'xt', 'fps60-601-fixed.mp4')]],
      ['a repair that would drop a data track (timecode) is refused', 1, 'data or attachment streams', ['check', join(T, 'xt', 'tc.mp4'), '--for', 'x', '--fix', join(T, 'xt', 'tc-fixed.mp4')]],
      ['a 3840x2160 video fails the resolution, which only a new render can fix', 1, 'FAIL  resolution', ['check', join(T, 'xt', 'uhd.mp4'), '--for', 'x', '--fix', join(T, 'xt', 'uhd-fixed.mp4')]],
      ['  and no fixed copy was written', 'check', () => !existsSync(join(T, 'xt', 'uhd-fixed.mp4'))],
      ['a 4:1 video fails the aspect ratio', 1, 'FAIL  aspect ratio', ['check', join(T, 'xt', 'wide.mp4'), '--for', 'x']],
      ['a film of 150 s fails the duration', 1, 'FAIL  duration', ['check', join(T, 'xt', 'long.mp4'), '--for', 'x']],
      ['an MP4 named .gif is refused as not a GIF', 1, 'holds h264, not a GIF', ['check', join(T, 'xt', 'fake.gif'), '--for', 'x']],
      ['a video already delivered without --for is checked again as it is there', 'do', () => run(process.execPath, [SELF, join(D, 'xskip'), join(T, 'xt', 'y444.mp4') + '=xskip.mp4'], { env: { ...process.env, ...env } })],
      ['  and delivering it again with --for x is refused, not skipped', 1, 'already delivered, as it is', [join(D, 'xskip'), join(T, 'xt', 'y444.mp4') + '=xskip.mp4', '--for', 'x']],
      ['a 120 fps video fails the frame rate', 1, 'FAIL  frame rate', ['check', join(T, 'xt', 'fast.mp4'), '--for', 'x']],
      ['a GIF within X\'s limits', 0, "all of X's limits are met", ['check', join(T, 'xt', 'ok.gif'), '--for', 'x']],
      ['a GIF of 400 frames fails on frames', 1, 'FAIL  frames', ['check', join(T, 'xt', 'long.gif'), '--for', 'x']],
      ['a GIF 1400 wide fails on width', 1, 'FAIL  width', ['check', join(T, 'xt', 'wide.gif'), '--for', 'x']],
      ['a GIF of 318 million pixels fails on the total alone', 1, 'FAIL  pixels in all', ['check', join(T, 'xt', 'heavy.gif'), '--for', 'x']],
      ['an unknown target is refused', 1, 'not a target', ['check', join(T, 'xt', 'ok.gif'), '--for', 'nowhere']],
      ['deliver --for x refuses a file that fails beyond its audio, and copies nothing', 1, 'nothing was copied', [join(D, 'xtarget'), join(T, 'xt', 'xtarget.mp4'), join(T, 'xt', 'y444.mp4') + '=xtarget-y444.mp4', '--for', 'x']],
      ['  the folder was not made', 'check', () => !existsSync(join(D, 'xtarget'))],
      ['check --fix: a file failing on loudness and peak alone gets a fixed copy that passes, measured on it', 0, 'measured on the fixed copy', ['check', join(T, 'xt', 'loud.mp4'), '--for', 'x', '--fix', join(T, 'xt', 'loud-fixed.mp4')]],
      ['  the fixed copy meets every limit on its own', 0, "all of X's limits are met", ['check', join(T, 'xt', 'loud-fixed.mp4'), '--for', 'x']],
      ['  the checked file was not touched', 'check', () => run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', join(T, 'xt', 'loud.mp4')]).stdout.includes('aac') && statSync(join(T, 'xt', 'loud.mp4')).size > 0 && !readFileSync(join(T, 'xt', 'loud-fixed.mp4')).equals(readFileSync(join(T, 'xt', 'loud.mp4')))],
      ['  the video stream was copied: the same frame count and codec', 'check', () => { const n = (f) => run('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets,codec_name', '-of', 'csv=p=0', f]).stdout.trim(); return n(join(T, 'xt', 'loud.mp4')) === n(join(T, 'xt', 'loud-fixed.mp4')); }],
      ['  --fix never writes over an existing file', 1, 'exists', ['check', join(T, 'xt', 'loud.mp4'), '--for', 'x', '--fix', join(T, 'xt', 'loud-fixed.mp4')]],
      ['deliver --for x delivers a fixed copy of a file that fails on its audio alone', 0, 'measured on the fixed copy', [join(D, 'xloud'), join(T, 'xt', 'loud.mp4') + '=xloud.mp4', '--for', 'x']],
      ['  and the delivered file is not the render\'s bytes, and meets the limits', 'check', () => sha(join(D, 'xloud', 'xloud.mp4')) !== sha(join(T, 'xt', 'loud.mp4')) && run(process.execPath, [SELF, 'check', join(D, 'xloud', 'xloud.mp4'), '--for', 'x']).status === 0],
      ['deliver --for x copies a file that passes', 0, 'delivered', [join(D, 'xtarget'), join(T, 'xt', 'xtarget.mp4'), '--for', 'x']],
      ['  and it is there, byte for byte', 'check', () => existsSync(join(D, 'xtarget', 'xtarget.mp4')) && sha(join(D, 'xtarget', 'xtarget.mp4')) === sha(join(T, 'xt', 'xtarget.mp4'))],
      // a master whose only delivered form is a repaired copy is not safe to trash
      ['a work folder with a 60 fps render, delivered for X (repaired to 30 fps)', 'do', () => { mkdirSync(join(D, 'rep-work', 'src'), { recursive: true }); put(join(D, 'rep-work', 'src', 'film.html'), readFileSync(join(KF, 'film.html'))); copyFileSync(join(T, 'xt', 'fps60.mp4'), join(D, 'rep-work', 'rep.mp4')); }],
      ['deliver --for x repairs it', 0, 'measured on the fixed copy', [join(D, 'rep'), join(D, 'rep-work', 'rep.mp4'), '--for', 'x']],
      ['  and the delivered file is not the render\'s bytes', 'check', () => sha(join(D, 'rep', 'rep.mp4')) !== sha(join(D, 'rep-work', 'rep.mp4')) && JSON.parse(readFileSync(join(D, 'rep-work', '.delivered.json'), 'utf8'))[0].repaired === true],
      ['trash refuses the work folder: the render\'s only delivered form is a repaired copy', 1, 'only delivered form is a repaired copy', ['trash', join(D, 'rep-work'), '--kit', KF], { DRY: '1' }],
      ['  --discard lists it and goes on, once the user has seen it', 0, 'repaired copy', ['trash', join(D, 'rep-work'), '--kit', KF, '--discard'], { DRY: '1' }],
      ['the same render also delivered byte for byte under another name is safe', 'do', () => run(process.execPath, [SELF, join(D, 'rep'), join(D, 'rep-work', 'rep.mp4') + '=rep-master.mp4'], { env: { ...process.env, ...env } })],
      ['  then trash passes', 0, '0 kept nowhere', ['trash', join(D, 'rep-work'), '--kit', KF], { DRY: '1' }],
      // a real move, where only a CI runner's trash takes it (never a person's): gio or trash-cli, the Recycle Bin
      ...(process.env.CI && process.platform !== 'darwin' ? [['trash moves a folder for real (CI, off macOS)', 0, 'moved to the Trash', ['trash', join(D, 'flat-work'), '--kit', KF]]] : []),
    ];
    let bad = 0;
    for (const [name, want, needle, argv, extra] of cases) {
      let ok, got = '';
      if (want === 'check') ok = needle();
      else if (want === 'do') { needle(); continue; }
      else {
        const r = run(process.execPath, [SELF, ...argv], { env: { ...process.env, ...env, ...extra } });
        got = (r.stdout || '') + (r.stderr || '');
        ok = r.status === want && got.includes(needle);
      }
      if (!ok) bad++;
      console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${ok ? '' : '\n' + got.replace(/^/gm, '        ')}`);
    }
    console.log(bad ? `\n${bad} failed` : '\nall passed');
    process.exitCode = bad ? 1 : 0;
  } finally {
    rmSync(T, { recursive: true, force: true });
  }
}

function usage() {
  console.error('usage: deliver.mjs <folder> <file>[=<name>] … [--for <target>] | check <file> … --for <target> [--fix <out>] | trash <work> [--kit <dir>] [--discard] | --selftest');
  process.exit(2);
}

const argv = process.argv.slice(2);
try {
  const forAt = argv.indexOf('--for'), forName = forAt >= 0 ? argv.splice(forAt, 2)[1] : null; // --for <target>, out of the way of the rest
  if (forAt >= 0 && !forName) fail(`--for names a target: ${Object.keys(TARGETS).join(', ')}`);
  if (argv[0] === '--selftest') selftest();
  else if (argv[0] === 'check') {
    if (argv.length < 2 || !forName) usage();
    const target = targetOf(forName);
    const fixAt = argv.indexOf('--fix'), fixTo = fixAt >= 0 ? argv.splice(fixAt, 2)[1] : null; // --fix <out>: a copy with its audio fixed, for one file
    if (fixAt >= 0 && (!fixTo || argv.length !== 2)) fail('check <file> --for <target> --fix <out>: one file, and where its fixed copy goes');
    if (fixTo && existsSync(fixTo)) fail(`${fixTo} exists: a fixed copy is never written over a file`);
    if (fixTo && resolve(fixTo) === resolve(argv[1])) fail('--fix writes a new file, never over the one checked');
    const unmet = argv.slice(1).flatMap((f) => { if (!existsSync(f)) fail(`${f}: no such file`); return checkTarget(resolve(f), target, fixTo && resolve(fixTo)).unmet; });
    if (unmet.length) { console.error(`\n${unmet.length} limit(s) of ${target.name} not met:\n  ${unmet.join('\n  ')}`); process.exit(1); }
    console.log(`\nall of ${target.name}'s limits are met`);
  }
  else if (argv[0] === 'trash') {
    const flags = { kit: null, discard: false, root: null };
    const rest = [];
    for (let i = 1; i < argv.length; i++) {
      if (argv[i] === '--kit') flags.kit = argv[++i];
      else if (argv[i] === '--discard') flags.discard = true;
      else if (argv[i] === '--root') flags.root = argv[++i];
      else rest.push(argv[i]);
    }
    if (rest.length !== 1) usage();
    trash(rest[0], flags);
  } else if (argv.length) await deliver(argv[0], argv.slice(1), forName && targetOf(forName));
  else usage();
} catch (e) {
  if (!(e instanceof Refusal)) throw e;
  console.error('refused: ' + e.message);
  process.exit(1);
}
