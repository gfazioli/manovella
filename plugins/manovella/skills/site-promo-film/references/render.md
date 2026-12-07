# Render: what `render.mjs` does, and what was measured

Read this at §7, before the first full render: its first section is the step itself. Then when a
render fails, stops or is resumed (`RESUME=1`; `KEEP=1` keeps the chunks, so another format is an
encode, not a render), for another format (HEVC, ProRes, WebM, GIF, a 4:4:4 master, alpha), to set
the shutter, and before changing the workers or the heat defaults. `render.mjs` documents every
setting at its top. A track and the beat are `references/music.md`: read it before a film gets a
track.

## Rendering a film

The commands are SKILL.md §7's.

- **16 subframes, not 4**, and 48 on fast frames, which `render.mjs` plans by itself (`SUB_FAST=0`
  turns it off; `PREVIEW` never has it). The shutter is `PROMO_META.shutter` or `SHUTTER=`, in
  degrees (360, the default; 270, 180, 0); its phase is `SHUTTER_PHASE=`.
- **Heat: one render at a time, and the chip sets the pace** (the thermal defaults). `render.mjs`
  runs at full speed (QoS `default`) from a third of the cores: while the chip stays 10 °C under
  the 80 °C ceiling it adds a worker every 20 s, up to six in ten cores; from 3 °C under it, it takes
  one away; at the ceiling every worker holds. Never set `WORKERS`, raise `TEMP_MAX` or switch the
  governor off unless the user asks; `QOS=utility` or `QOS=background` for a cooler, slower master.
- **`loopcheck` must print PSNR inf**, and exits 1 when the seam differs (a film with
  `loop = false` passes by saying so), and
  **`seekcheck` fails below 100 dB PSNR** at up to 12 distinct frames (`seekcheck 30` for more): the page carries
  state between frames. `motioncheck.mjs` is the check on stills' blind side: a film can pass every
  still and hold one picture for ten seconds (§3's dead time).
- **A capture fails, and draws nothing wrong**, when the page lost a WebGL context (Chrome keeps 16
  a page: each fx.js WebGL base is one, the shader transitions share one, the 3D shots share one)
  or did not capture at the film's size.
- **Formats**: the extension decides (`.mp4` H.264, or `HEVC=1`; `.mov` ProRes 422 HQ; `.webm` VP9;
  `.gif`), all tagged BT.709. `CHROMA=444` is a master, never the delivered file; a transparent
  film is the look `transparent` with `ALPHA=1`, into a `.mov` or a `.webm`; `PROMO_META.chapters`
  go into .mp4 and .mov.
- **Music**: `AUDIO=track.mp3 AUDIO_AT=12.4 node render.mjs video …` muxes the track from 12.4 s in
  aiming at -14 LUFS with the true peak at or under -1.5 dBTP before the AAC encode, raised by 12 dB at
  most (`AUDIO_LUFS=-16` for another target, `AUDIO_NORM=0` to keep it as it is): targets, not
  guarantees, so a film's audio figures are the ones the render prints, measured on the encoded file
  (`references/music.md`; a platform's own limits: `deliver.mjs --for`); `AUDIO=click` is a
  metronome on the page's `bpm`. The track is checked
  before the first frame: read what the log says of it. A voice over music is one track before the
  render: `mix.mjs` (*A film that speaks*, §2b).
- **The beat**: `node beats.mjs track.mp3` before the storyboard's beat grid is fixed gives the
  tempo, whether it holds, the bars, the section starts, and the bpm and `AUDIO_AT` for the page (a
  track that drifts: `--out src/beats.js` and `FILM.beats`). Every `render.mjs video` with
  `AUDIO=<track>` first measures the page's `B(n)` against the track's beats; `render.mjs beats`
  does only that: exit 1 when they miss (35 ms), 2 when nothing was measured.
- **The file is probed when it is written**: its size, its frames, its length within one frame
  plus 0.02 s, its BT.709 tags and, when `AUDIO` was given, its sound (a GIF has neither). A file that does not match fails the render with
  what is wrong, the chunks kept.
- **Draft, then final**: `PREVIEW=1` renders the whole film at one subframe and half size,
  about 16x faster (a 17 s film at 720p: 15 s); `FROM=… TO=…` renders one chapter at full
  quality, its chunks apart from a stopped master's; `RESUME=1` picks up a stopped render; `KEEP=1`
  and a second run give another format in seconds. A chunk that fails is done again on a fresh
  browser (below, *Capture, chunks, and what fails a render*), so one failed capture no longer stops a long render.

## Subframes, the shutter, the blend, colour

- **16 subframes, not 4.** At 4 the motion blur shows as discrete ghost copies on any
  fast move — four cursors, doubled text in a zoom. Cost on 8 workers, measured: the 8 s
  demo in 35 s (`dots`) or about 87 s in a dithered look, whose every PNG carries noise;
  the 16 s release demo in 69 s (`dots`) or 171 s (`night`). So 30 s at 60 fps was about
  2 minutes, or 5½ with dither — at full speed, before the heat defaults, which take about three
  times longer and stay at 80 °C.
- **Fast frames get 48**: at 16, a fast push showed its 16 moments as
  copies about 12 px apart (text and a button's edge in steps), gone at 48. Before the render each
  frame is captured once at a quarter of its size, and the mean difference to the next (0–255) is
  its speed; above `FAST` (4), and the frames either side, it gets `SUB_FAST` (48) subframes, the
  rest 16. Calibrated on `reel.html` without jitter or grain, lossless: 16 and 48 agree to 61–68 dB
  PSNR under a speed of 2 and part below 52 dB from about 6. On the reel: 8.5% of the frames are
  fast (on `promo.html`, none), the measuring pass took 20 s (default QoS) for 56 s of film, so a
  render costs about a fifth more. Slow frames render byte for byte as before; a fast frame repeats the 4×4 grid
  three times, so it antialiases like its neighbours. Chunks are cut where frames turn fast, with
  no more subframes than a slow one, and the longest go first. A resumed render keeps its plan;
  `SUB_FAST=0` turns it off, `PREVIEW` never has it.
- **The shutter**: `PROMO_META.shutter` or `SHUTTER=`, in degrees, is
  how much of each frame its subframes cover. 360, the default, spreads them over the whole frame:
  the smoothest blur, and the film renders byte for byte as before. 270 is a touch crisper; 180 is a
  film camera's, crisp moves with a cinema cadence; 0 keeps one moment a frame, antialiased but
  unblurred. Same cost at every value. The Studio's motion step offers 360, 270 and 180, and its
  viewer's Motion blur gathers the same share of the frame; `loopcheck` compares frame 0 with the
  shutter's own last moment.
- **The shutter's phase**: `PROMO_META.shutterPhase` or
  `SHUTTER_PHASE=`, in degrees of a frame from -360 to 360, is when the shutter opens. 0, the
  default, opens it on the frame's own moment, so the blur trails forward from it and the film
  renders byte for byte as before. Minus half the shutter centres it (`SHUTTER=180
  SHUTTER_PHASE=-90`): a move blurs as much before the moment as after, which is what After
  Effects calls Shutter Phase. A moment before the first frame or past the last wraps round a loop
  and holds the end of a film that is not one. Not in the Studio: it is set on the page or the
  command line.
- **`tmix=frames=N` then `select` on `n % N == N−1`** makes each frame the mean of its
  own N subframes; each worker's segment starts on a frame boundary so nothing mixes
  across segments. A synthetic check (grey levels 0/32/64/96 must give 48) settles it
  in seconds if in doubt.
- **Colour**: convert with `scale=out_color_matrix=bt709` and tag with the
  `h264_metadata` bitstream filter — the scale filter drops the primaries and transfer
  tags, and players then guess. `render.mjs` does both.

## Heat

- **Heat: one render at a time, and the chip sets the workers.** `render.mjs` runs at full speed
  (QoS `default`) from a third of the cores. A governor reads the die every 2 s (`thermo.swift`, no
  sudo): 10 °C under the 80 °C ceiling it adds a worker (one every 20 s, up to six in ten cores),
  from 3 °C under it takes one away (one every 6 s), and at the ceiling every worker holds until the
  chip is 8 °C cooler. A fixed count is wrong on one machine or the other: on a 10-core M1 Max a
  narrated editorial film never passed 57 °C, and 6 workers at full speed took 141 s for 10 s of film
  against 339 s on the old third in `utility`; on an M5 Pro the WebGL-heavy reel reached the
  ceiling, where 12 workers at full speed overshot to 85.5 °C and spent 198 s of 250 held. Never set
  `WORKERS`, raise `TEMP_MAX` or switch the governor off unless the user asks; `QOS=utility` or
  `QOS=background` for a cooler master. The tables are in README.md.

## The checks

- **`seekcheck` catches state carried between frames.** It draws frame k on a fresh page and again on a page
  that has just drawn frame k-1, at up to 12 distinct frames (the checkpoints first, then evenly spread; `seekcheck 30`
  for more), and fails below 100 dB PSNR (`SEEK_DB`): a scratch canvas carried between frames measured
  77.7 dB. The grain is in, being a function of the frame. `motioncheck.mjs` is the check on stills' blind
  side: a film can pass every still and hold one picture for ten seconds (§3's dead time).
- **Jitter is on by default** (`JITTER=0` turns it off) and a page without the stage simply
  ignores `opts.jitter`, so an old kit still renders, without the benefit.
- **The loop is checked on screenshots, never on `getImageData`.** After a few
  readbacks Chrome moves the canvas to software raster, and the first version of this
  check reported ~390k differing pixels between two frames whose screenshots were
  identical. The check leaves the grain out (`seek(t, { loopcheck: true })`): it changes
  every frame by design.

## Capture, chunks, and what fails a render

- **The capture is CDP's PNG with `optimizeForSpeed`, one browser per worker.** A
  browser encodes its screenshots on one thread, so eight pages in one browser took
  turns, and a frame with grain is 2–3 MB of noise: 223 ms a subframe that way, 22 ms
  with both changes (the fast PNG is lossless and pixel-identical to `page.screenshot`).
  Before them, an 8 s film with grain was on course for half an hour and looked hung —
  every segment still 0 bytes after two minutes. A film without noise gained too, with an
  identical output: the 8 s demo went from 119 s to 35 s, byte for byte the same mp4.
- **Chunks**: the workers take 5 s chunks (never fewer than one per worker) from one queue,
  and a chunk only gets its final name once complete. A stopped render resumes with
  `RESUME=1`, which refuses if the page, its scripts, a file it loaded as it opened (a picture, a
  font), anything `PROMO_META.inputs` names (files or folders the page loads later, while it
  seeks) or the settings changed; `KEEP=1`
  keeps the chunks, so `node render.mjs video film.webm` after a good `film.mp4` is an
  encode, not a render (measured: a 4 s range re-encoded to four formats in 1–3 s each). A
  resumed render came out bit-identical to an uninterrupted one (framemd5).
- **A page must capture at the film's size.** On a busy machine (load 6) about one
  render in four had a browser whose captures came out 1920x993, its window's own size on a
  1080-high screen less the browser's bars, while the page itself said 1920x1080; the encode
  scaled those frames back up, a shade softer (PSNR 53 dB), and the same render run twice
  differed in that chunk. `openPage` now takes one capture once the page is ready, reads its size
  from the PNG header and sets the viewport again until it holds (seen in a real run: caught,
  set, film identical); every subframe's size is checked before the blend; and each worker's
  browser must draw a reference frame to the byte, or it is launched again, as the check of last
  resort. Fourteen real renders at load 7-8 after the fix: fourteen identical films.
- **A lost WebGL context fails the capture.** Chrome keeps 16 WebGL
  contexts a page and, past that, loses the oldest, which draws nothing from then on: no
  exception, only a console warning. Measured: `promo.html` with 16 more contexts lost its card's
  compositor, the card vanished from the still (PSNR 11.8 dB) and `stills` ended with exit 0.
  `openPage` now notes every WebGL context the page makes before its scripts run, and every
  capture checks them right after its seek, in the same round trip: a lost one stops `stills`,
  `sheet`, `looks`, `loopcheck`, the fast-frame pass and a video before the picture is taken, the
  video's chunk not kept. Chrome's WebGL warnings are printed, once each. Each fx.js WebGL base is one context and the page's own WebGL canvases are
  more: a film of many chapters, each with its own WebGL look, is where it shows.
- **A failed chunk is done again on a fresh browser.** A 9:16 master at full quality (1080x1920,
  9,604 frames, 3 workers, an M1 Max at 50 °C, 92 % of the memory free) stopped by itself 80
  minutes in, on one capture Chrome could not take (`Protocol error (Page.captureScreenshot):
  Unable to capture screenshot`), and stopped again at the same frames when resumed. Those frames
  rendered alone, and two chunks at a time; only three 1080x1920 pages on that stretch at once
  failed. So a chunk that fails (a capture, a page that crashed, a lost WebGL context, a subframe
  at another size) is now done again on a fresh browser, up to 3 times, and from its second
  failure on the render goes on with one worker fewer each time, for good (down to one; the heat adds none
  back, and the last chunks, once none is left to hand out, keep to it too): what got that master
  through by hand, `RESUME=1 WORKERS=2`. Each time
  the log names the worker, the chunk, the frame and subframe, the error, and the state: whether
  the page still answers, its lost WebGL contexts, its browser's GPU process (running, gone, or
  started again under another pid) and the memory free (`memory_pressure` on a Mac). A fourth
  failure stops the render naming the frame, with what was finished kept for `RESUME=1`; the
  page's own error (a `seek` that threw while the page still answers, no WebGL context lost and its
  GPU process the same) and the encoder's stop it at
  once, as a fresh browser would repeat them. A redone chunk is the same, frame for frame (below).
- **Each cut keeps its own chunks.** Two `video` renders from one
  folder (a master and a square cut) shared `.segments.noindex/`, and the second one's fresh start
  deleted the first one's chunks: while it ran, or, kept with `KEEP=1`, after it. Each cut (a page
  and its hash) now has its own folder, `.segments.noindex/<cut>/`, and a lock beside it: a second
  render of the same cut while one runs stops at once and says so. The lock is macOS's own
  (`O_EXLOCK` on open), held by the kernel while the render's process lives and gone with it
  however it ends, so a render that was killed leaves nothing to clear (elsewhere there is no lock).
  A draft (`PREVIEW`), a render in software (`GL=software`) and a check's (`CUT_TAG`) have folders
  of their own, and so has a range: `FROM`/`TO` short of the whole film, named by its frames
  (`promo.html.range-150-300`). Two ranges run to find the failing frames of a stopped master
  shared its folder, and the first one's fresh start deleted its 27 chunks, about 80 minutes; a range
  now leaves them alone, and `RESUME=1` picks them up after it. Chunks of a render.mjs before
  0.18.4, at the top of `.segments.noindex/`, are not reused: the render says so.
- **`node render.mjs --selftest`** checks both on a page of its own (1 s, 160x90, 4 subframes,
  chunks of at most 6 frames), each render a run of `render.mjs` as a user runs it (27 s on an idle M1 Max):
  `CRASH_AT=20` crashes the page's renderer at frame 20 (a real crash, not a simulated error),
  and the film comes out the same, frame for frame (framemd5), as one rendered with no fault;
  `CRASH_AT=29:9` crashes it every time, and the render stops after 4 browsers naming frame 29,
  one worker fewer from the second time, its finished chunks kept; a range of the same page then
  leaves those chunks alone, and `RESUME=1` reuses them into the same film again; the page's own
  error stops a render at once. CI runs it on Linux and Windows.

## Formats

- **Formats**: the extension decides. `.mp4` H.264 (CRF 14) or `HEVC=1` (10-bit, `hvc1`, about
  half the size); `.mov` ProRes 422 HQ 10-bit for an editor; `.webm` VP9; `.gif` with a
  palette (`GIF_FPS`, `GIF_W`). All carry BT.709 tags — ProRes, VP9 and x265 write what the
  frames say, and the scale filter drops primaries and transfer, so render.mjs sets them
  on the frames (`setparams`); without it .mov and .webm came out `unknown`.
- **A 4:4:4 master** (opt-in): `CHROMA=444` or `PROMO_META.chroma = 444` ends an `.mp4` as H.264
  High 4:4:4 Predictive (`yuv444p`) so thin coloured text and UI strokes are not softened by 4:2:0;
  the finished-file check then expects `yuv444p`. `.mp4` and H.264 only. A master, not the default:
  hardware decoders and many players refuse 4:4:4 H.264 (measured here: AVFoundation and Chrome on
  a Mac played it; the rest is from documentation), so the delivered file stays 4:2:0.
- **A transparent film**, for an editor to lay over other footage (a release card over a screen
  recording, a headline over a talking head): the look `transparent` (`#look=transparent`) draws no
  backdrop, and `ALPHA=1` renders it with its alpha into a `.mov` (ProRes 4444) or a `.webm` (VP9);
  `.mp4` and `.gif` are refused (how, and what was measured: the top of render.mjs). Tried on
  `promo.html` only: a timeline's transition fills what it uncovers with its `bg` unless the
  timeline has an `under` (§2b), so a timeline film gives it one that draws the transparent backdrop.
- **Chapters**: `PROMO_META.chapters` (the timeline's) are written into .mp4 and .mov, and
  printed as a YouTube list, which wants the first at 0:00 and each at least 10 s long.

## The finished file

- **The file is probed when it is written**: its size, its frames,
  its length within one frame plus 0.02 s, its BT.709 tags and, when `AUDIO` was given, its sound (a GIF has neither). A file that does not
  match fails the render with what is wrong, the chunks kept: before this a chunk cut short
  (measured: 73 frames of 120 after a truncated chunk and `RESUME=1`) gave a short film and exit 0.
  `RESUME=1` now counts the frames of every chunk it would reuse and renders a short or unreadable
  one again; the file check stays behind it.
- Then **extract three to five frames from the mp4 and look at them** — a clean render log proves
  nothing about the picture. **Pull one at every click time too**: a still at the exact time
  showed the clicked item, while the mp4's blended frame showed it already covered by what
  the click opened.
