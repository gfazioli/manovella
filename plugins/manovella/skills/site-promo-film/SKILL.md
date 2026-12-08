---
name: site-promo-film
description: Build a Dribbble-level product promo film FROM a real website or app, rendered as code — one HTML canvas whose every frame is a pure function seek(t), captured frame by frame in headless Chrome and encoded to mp4 with real motion blur and a seamless loop, on a look chosen from presets (backdrop, brand light, grid or dots in parallax, grain, vignette, frosted glass, click ripples). Use when — and only when — the user asks for a promo, launch, teaser, social, walkthrough or explainer video, animation or motion piece for a product, site or app — a 6 s loop or a 5-minute film in chapters — even if they only paste a URL and say "make a video of this", or wants to change such a film's background, lighting, texture, effects, format or length. Not for editing existing footage, and never a generative "video model". For a film of what one release changed, use release-film, which builds on this engine.
argument-hint: "[studio | brief <path> | ? | a URL, or what the film is for]"
---

# Product promo film, rendered as code

One page, one canvas, and `seek(t)` draws the frame at time `t` from scratch. Headless
Chrome captures N subframes per frame, ffmpeg blends and encodes them. The film is a
function; the video is a sampling of it — which is what makes every frame reviewable,
every change cheap, and the loop exact.

## The contract

- **A film is one HTML page with one canvas**, and `seek(t)` draws the frame at time `t` from
  scratch, a pure function of `t`: no CSS transitions, no timers, no state between frames (§5).
- **What the engine gives such a page**: a still is the film's frame at that time; a loop closes to
  the pixel (`loopcheck`, PSNR inf); frame k drawn cold is frame k drawn after k-1 (`seekcheck`,
  100 dB or more); real motion blur from 16 subframes a frame, 48 on the fast ones; a finished file
  probed against what was asked; a render paced by the chip's heat, one at a time (§7).
- **Banned, whatever the film**: a film nobody asked for in words (§0); code before a storyboard is
  picked, and the full render before the user's go (§0, §6); a string, a number, a logo or an asset
  that is not the product's own, and a pasted screenshot in place of a UI rebuilt as vector (§1);
  what §3 lists under **Banned**; a page written from scratch, or an engine file rewritten (§5); two
  renders at once, a worker count fixed by hand, or the governor switched off unless the user asks (§7); a delivery
  that overwrites, and a work folder thrown away by hand (§8).
- **Each step below says what to do and which check proves it, and names the file in `references/`
  that holds the rest of it.** Read that file when the step starts, not all of them first: a step is
  not done from this page alone.

## The files

These files ship with this skill. **Copy them into the film's work folder; do not rewrite
the engine.** `template/` holds the pages (`promo.html`, an 8-second loop; `reel.html`, a long film
on a timeline; `space.html`, a 3D shot) and the engine they share (`film.js`, `fx.js`, `parts.js`,
`type.js`, `space.js`, the fonts); `scripts/` holds the tools (`render.mjs`, `contact.mjs`, the
checks `layoutcheck.mjs`, `motioncheck.mjs` and `clickcheck.mjs`, `beats.mjs`, the voice's,
`blender.mjs`, `deliver.mjs`, `fonts.mjs`). `references/files.md` has each one, its options and
outputs, and the files a script is copied with: read it before the first use of a script.
Beside them, `studio/` (the Studio, below), `guide.md` (the guided mode, below) and `README.md` (the
catalogue in pictures, and example requests for every moment of a film).

Setup: a work folder, `~/Downloads/<name>-work/` (`~/Downloads` is the work root unless `workRoot` in the settings file, below, says otherwise), with the page and these files in its `src/`,
and `npm i playwright-core` there. It drives the installed Chrome through `channel: 'chrome'`, so
nothing else is downloaded. `<name>` is `<product>-<what>` (`acme-promo`,
`acme-2.4-whats-new`), and it names the delivery folder and every delivered file too (§8).

Off macOS (Linux, Windows) the recipes hold with a few commands and paths in place of the Mac's
(`open`, `trash`, `sips`, the settings file, the voices): `references/files.md`, *Off macOS*.

## Studio: the brief in a window

The visual way in. A wizard in a window of its own: recipes, formats, looks, pictures
from the Mac, type and motion shown moving on the real engine, in the product's colour and aspect,
the sound (the music library's tracks played, a voice model's voice heard saying a line before it is
chosen), and every choice written to one `brief.json`. Nothing is installed and nothing renders.
`/manovella:studio` opens it too.

- **When**: invoked with `studio`, or with nothing at all while nothing in the conversation says
  which film to make. A user who has said what they want in words goes straight to §0.
- **Run** `node <this skill's dir>/studio/studio.mjs` from the workspace (its repositories'
  siblings are the products offered), and say in one line that the window is open. It ends on its
  own with one line: `BRIEF <path>`, or `CANCELLED`, `CLOSED`, `TIMEOUT` (say so and stop).
  - In Claude Code: run it in the background, and its exit brings you that line.
  - In any other agent (Codex, Copilot CLI, Antigravity CLI, Gemini CLI…), always detached and outside
    your sandbox: add `--detach --agent codex` (or `copilot`, `agy`, `gemini`), which returns at once
    with `STUDIO <url>` and `STATE <file>`; then `node <this skill's dir>/studio/studio.mjs --wait <file> --for <seconds>`,
    a `--for` below your shell tool's command timeout, again until it prints the ending line and not
    `WAITING`. Where nothing may run outside the sandbox, use the guided mode (below).
    `references/studio.md` has why, the window it opens and how to close it early.
- **The music library, the settings file and where finished films go**: all optional, nothing
  auto-detected. The settings file takes `musicLibrary`, `musicLibraryIgnore`, `deliverToLibrary`,
  `projectFolders`, `pictureFolders` and `workRoot`; `MANOVELLA_MUSIC` names a library for one run.
  Read `references/studio.md` before taking a track from the library, saving a new one in it or
  delivering into it: for a film made without the Studio that file is the instruction, since nothing
  else in the code reads the library keys.
- **`brief <path>`**, as the argument, from a `BRIEF` line or a request that names a `brief.json`:
  read the brief; it answers §0. Read `references/brief.md` with it: what each field means and how
  the page takes it (`formats`, `frame`, `accent`, `kind`, `duration`, `work`, `deliver`,
  `backdrop`, `type`, `motion`, `tutorial`, `voice`, `music`, `musicMix`). Say its `request` line
  back, ask only what it leaves open, then the storyboards, and wait.
- **Changing the Studio itself** (`studio/schema.json`, the wizard's single source; `studio.json`,
  its identity and version; `about.json`): `references/studio.md`, *Changing the Studio*.

## Guided mode: `?`

Invoked with `?` or `help` (in Claude Code, the `ARGUMENTS:` line appended after this file;
elsewhere, the words the skill was asked for with), or with
nothing at all where the Studio cannot open (no screen, or the user asks for the terminal): read
`guide.md` beside this file and follow it. It shows what the skill makes and what a request looks like, asks the brief in two
rounds of questions, and says back the one-line request that would have started it. `? <topic>`
(looks, formats, render, delivery…) answers that topic alone. Nothing is rendered in this mode.

## 0 — Ask first, then wait

**A film is made only when the user asks for one in words.** Never offered in passing, never
started as a step of something else: not as an extra of a release, not because a product exists.
And a render heats the machine for minutes: the chip's heat paces each render (§7's thermal defaults),
one at a time.

Before asking, look for the product's source on disk (the site's repo, the app's
repo). Theme tokens, fonts, components and copy read from the source beat anything
scraped, and the app's own strings can be verified instead of guessed.

Then ask, in one message, **every question in `references/ask.md`**, each with its default, and
**wait**: the website URL, the duration, the format (§2), the output (**a promo is made in two
versions by default, 16:9 and 9:16**, each composed for its own frame), the vibe, the accent, the
look (§4), the sound, a reference, and where it goes (§8). Read that file before asking, and with a
track `references/music.md` before the storyboards: the beat grid comes from it.

Then show **three storyboards** as tables on the beat grid (time · beats · what
happens), each on a different format from §2, recommend one, and let them pick or
tweak it. No code before that.

### The brief and the storyboards, in numbers

Say the brief back, and write every storyboard, in numbers: the clock (seconds and frames, fps, size,
the track's BPM and frames per beat), each move's spring with its settle time, each headline's words,
size and time on screen, the film's **BANNED** list and its **DONE** list, the checks it must pass,
each with its number. `references/ask.md` has what each holds, the DONE table and a storyboard's rows.

## 1 — Pull the real brand, and keep it honest

- Palette and tokens, display and UI fonts, the logo as vector (it has to morph),
  the hero copy, two to four real screens recreated as vector — never a pasted,
  blurry screenshot.
- **An asset the film needs and the product's own sources do not hold is asked for, never
  made up**: the logo as vector (only a PNG, or none at all), the app icon's master, a
  photo, a partner's mark, a face that is not installed or open-licensed. Look first: the
  repository, the site, its press kit. Then ask the user, in the same message as §0's
  questions when it is known by then, naming each missing piece and what stands in until it
  comes (the name set in the display face, never a traced, redrawn or generated logo). Take
  it only from the user or from the product's own sources: never from a folder of the user's
  the brief does not name, the music library included.
- **Every string is sourced.** Headlines are the site's own lines; UI text is the
  app's own strings, read from its source verbatim (a notification, an alert, a
  button). Numbers inside a UI mock-up are illustration and must be internally
  consistent; numbers in a headline are claims, and only measured ones the product
  already publishes may appear.
- Nothing the product does not do yet. No real user data on screen: invented names,
  paths and ids, the way a demo mode would show them.
- **A device shows the layout the product has on that device.** An iPhone or an iPad frame
  (the brief's `frame`, or my own pick) holds the product's own screens there: an iOS or iPadOS
  app's views read from its source, a responsive site as it lays out at that width (its real
  breakpoints, measured in a browser at 390 or 1024 points across). A product with no such
  layout, a Mac-only app or a site with no phone layout, is said so before the storyboards,
  with the nearest honest frame proposed (its Mac window, a MacBook, an iMac, a browser). Never a
  desktop UI squeezed into a phone, and never a phone layout invented for the film.
- A colour the brand uses to *mean* something (which agent, which account, which
  state) stays semantic; the decorative accent is a different token.

## 2 — Formats: pick the film's shape first

**The format is the first decision and the one to vary.** There are twelve: One-object morph,
Kinetic type, Browser walkthrough, Bento, Terminal, Devices in 3D, Product in 3D (§5b),
Zoom-through, Data story, Before / after, Tutorial (§2b) and What's new (the release-film skill).
Read `references/formats.md` before writing the storyboards: what each one is, the product it fits,
and the template and helpers it is built from.

- **Three storyboards, three formats.** Not three pacings of one idea.
- **Look at the product's previous films first** (its kit): the next one uses a format, a
  transition family and a look that film did not. A series should look like one show, not
  one episode. A release film keeps its kit's look (release-film §5) and varies the format.
- **A signature move per film**, taken from the product's own UI: its quota bar filling,
  its topology drawing, its diff opening. It is what makes the film this product's, and
  no preset gives it.
- A long film is several formats in a row, each a chapter (§2b).

**Patterns that land**, whatever the format (`references/formats.md` spells each out: read it when a
storyboard uses one): one object morphing through the product's surfaces; the loop point a title
card; the site's headlines, one a scene, on the beat; a real cursor with real clicks under a camera
at rest; a 3D section, flat again before it morphs out; an event per beat in every hold; a whip pan
with no blur effect.

## 2b — Long films: one to five minutes

A long film is **scenes on a timeline** (`FILM.timeline`, `reel.html`): each scene draws
its whole frame at its own local time, with its own camera and look; consecutive scenes
overlap by their transition. Outside a transition a scene draws straight onto the frame,
so a five-minute film costs per frame what a short one does.

- **Structure**: an opening that states the claim (≤ 10 s), then one chapter per idea,
  each 15–45 s and each a different format, then the close. Give a chapter a `chapter:`
  title: it becomes a chapter mark in the mp4 and a list for the YouTube description.
- **Pace**: an event every 2–4 s, a new visual idea every 8–15 s, a change of look or
  format at every chapter. A light scene after a dark one is a chapter break by itself.
- **Recurring motifs** tie it together: the same dashboard on every surface (`reel.html`
  draws one and reuses it), the same mark, the same cursor.
- **Transitions** are part of the language, not decoration: twenty-four (`FILM.TRANSITIONS`) in
  four families, *quiet*, *move*, *depth* and *reveal*. Two or three kinds a film, one family
  carrying most of them, one direction a film, a cut starting where something happened. Read
  `references/transitions.md` before choosing them.
- **Not a loop**: `PROMO_META.loop = false`, `seek` clamps instead of wrapping, and the
  film ends on its last frame. loopcheck says so and passes.
- **Review a long film by its checkpoints**: `node render.mjs sheet sheet` takes a still
  at each scene settled and each transition at its half-way point (a spring is half done
  well before half its time, so this is computed, not `dur / 2`).
- **Draft, then final**: `PREVIEW=1` renders the whole film at one subframe and half size, about 16x
  faster; `FROM=… TO=…` one chapter at full quality; `RESUME=1` picks up a stopped render (§7).

### Tutorials: a film that is told

A tutorial (`kind: 'tutorial'`, the Studio's Tutorial recipe) is one real task from start to finish,
with a voice and subtitles, as long as its story takes. It is told before it is drawn, and **the
voice sets the clock**. Read `references/voice.md` before step 1, and follow its steps: which voice
for which language, the models and their setup on each machine, takes and seeds, word times, a
walkthrough of one surface, and what a tutorial costs.

1. **The story is the storyboard**: `story.json`, a step for each thing the viewer does, one
   sentence each (12-20 words). Show it to the user as sentences and wait.
2. **The voice**: `voice.mjs` for a voice model, `narrate.mjs` for a Mac voice, `--from <dir>` for
   the user's recordings. Exit 3 names what that machine lacks: say it, set it up, and never tell
   the story with another voice to get past it. I cannot hear: a person hears the draft.
3. **The page follows it**: `FILM.narrated(NARRATION, …)`, an action on the word that names it.
   Never give a scene a length by hand.
4. **Subtitles**: files beside the film by default, nothing on the frame; burned in only when asked.
5. **Render** with `AUDIO=narration.wav AUDIO_LUFS=-16`; ask before adding music the brief did not
   ask for. A tutorial is 30 fps, and gets a `PREVIEW=1` draft of the whole first.

### A film that speaks: a voice-over on any film

A promo, a film in chapters or a release film may speak, from the brief's `voice`, told as a
tutorial is (`references/voice.md`, *A film that speaks*, has each step): a line a scene, 8 to 14
words, shown to the user as sentences and waited on; a person hears the draft before anything
renders; a line longer than its scene is a shorter line, never a faster voice; with music, one
track from `mix.mjs`, saying how far under the voice the music came out; subtitles as a tutorial's;
sound effects (`sfx.mjs`) only when the user asks.

## 3 — Direction

Read `references/direction.md` before the storyboards: the look's base, type, springs, the camera,
what reads on a phone, marks, camera language and the effects, each in full. In short:

- The base is the brand's own page neutral; the presets build light and texture on it (§4). The
  brand's faces, and the product's real UI font for its UI.
- **Springs everywhere**, damping 0.78–0.92 (at most ~3 % overshoot). The camera zooms so each
  moment fills the frame, its smallest text still readable (≥ ~14 px at 1080p).
- **Every headline and tagline reads on a phone**: at least `9 × width / 390` px; `layoutcheck.mjs`
  fails a smaller one, and any text drawn across a mark (`FILM.mark`) after it.
- **Light and texture belong to the backdrop; the product stays clean.** Each effect says something
  about the product; none is there because it exists.
- **Banned**: bouncy cartoon easing, particle bursts, lens flares, light leaks, glows
  or outlines on UI elements, chromatic aberration, glitches, gradient chrome,
  mismatched icon strokes (one icon set, one stroke width), dead time, anything that
  screams "template".

## 4 — The look: backdrop, light, texture

`fx.js` draws everything behind the product and the finish over it, as pure functions of `t` and the
camera; the page names its look in one line, `FX.look({ preset, palette: C, …overrides })`, from
twenty-three presets and `photo`. **Choose on a sheet, not in words** (with `look: null` the user
chooses, at §6): `node render.mjs looks looks 3.5`, then `node contact.mjs looks looks.png 4`, on a
frame with the UI, a headline and some empty backdrop; two or three left, compare them over the
whole film. Read `references/looks.md` before choosing: its first section is this step, with the
rules the measurements left (a gradient keeps its `dither`; a scratch canvas is made once, at its
final size).

## 5 — Build

- **Start from the template**: copy `template/promo.html` into `src/`, beside the engine files it loads (`film.js`, `fx.js`; `parts.js` and `type.js` only when the page adds their `<script>` tags), and edit that copy. A film in scenes starts from `template/reel.html` instead (§2b). Never write a page from scratch: the template opens and renders as is.
- `seek(t, opts)` is a pure function of `t`: no CSS transitions, no timers, no state between frames.
  The page exposes `window.PROMO_META` and `window.ready`, which `render.mjs` reads.
- **The stage: nothing may step or shimmer in a slow move.** `FILM.stage` on the frame's context and
  `STAGE.begin(opts)` first in `seek`; every raster through `FILM.draw`, never a bare `drawImage`;
  what must stay on the pixel grid through `ctx.rawSetTransform`.

Read `references/build.md` before building: its first section is this step (springs, the camera,
settle times), then the stage and the canvas traps, each measured on a real film (a shadow, digits
that change, a word through a clip, a tilted or lifted layer, the cursor), and the tooling notes.

## 5b — 3D: a model in the page, Blender beside it

An object in three dimensions: a model drawn by three.js inside `seek(t)` (`space.js`, the demo
`space.html`), or a hero shot rendered by Blender (`blender.mjs render`). **For a physical product or
a hero object, never in place of the real UI**; and **the model is the product's own**, asked for
like any asset (§1), never one from a model library, never a generated one. Read `references/3d.md`
before building the shot: it is this step, from making the model ready (`blender.mjs prepare`;
without Blender it stops with exit 3: say so, never install it unasked) to what a shot costs.

## 6 — Stills before the render

Render one still per scene, the settled moment plus one mid-morph where a morph carries the scene
(`node render.mjs stills stills 0 1.5 4 …`; a timeline film, `node render.mjs sheet sheet`), and
build the contact sheet (`node contact.mjs stills contact-sheet.png`). Look at every frame yourself
first, then run `clickcheck.mjs`, `layoutcheck.mjs` and `motioncheck.mjs` on the page; fix and
re-render, have it reviewed (§6b), then show the user the contact sheet with one line per scene,
the reviewer's findings with their answers (§6b) and the looks sheet (§4) while the look is still
open, and **wait for a go** before the full render. Review material and scratch files stay in the work folder, never in `/tmp`. Read
`references/review.md` before the first still: this step and the next, in full.

## 6b — The reviewer is not the builder

Whoever built a film has stopped seeing it. After your own checks pass and before the user is asked
for the go, someone who did not build it reviews it against the brief: a draft of the film's own
page, cut and sound (`PREVIEW=1`), its frames pulled, and `review/review.txt`, the reviewer's whole
prompt, never your notes or conclusions. In Claude Code a fresh subagent; in Codex a read-only
`codex exec`; elsewhere a new session; where none can run, the user. Each finding is fixed or
answered in one line. `references/review.md` has the commands and the prompt, word for word.

## 7 — Render and verify

```sh
SUB=16 node render.mjs video ../<name>.mp4  # 16 subframes per frame; the chip's heat sets the workers
node render.mjs loopcheck                   # PSNR must be inf
node render.mjs seekcheck                   # each sampled frame the same cold and after the one before it
```

Read *Rendering a film*, the first section of `references/render.md`, before the first full render
(the subframes and the shutter, the heat, the formats, the music and the beat, the file probed); the
rest of that file when a render fails, stops or is resumed, or for another format.

- **One render at a time, and the chip sets the pace**: never set `WORKERS`, raise `TEMP_MAX` or
  switch the governor off unless the user asks.
- **`loopcheck` must print PSNR inf**, and **`seekcheck` fails below 100 dB PSNR**.
- Then **extract three to five frames from the mp4 and look at them** — a clean render log proves
  nothing about the picture. **Pull one at every click time too**: a still at the exact time
  showed the clicked item, while the mp4's blended frame showed it already covered by what
  the click opened.

## 8 — Deliver: one folder to use, one to throw away

Two folders: `~/Downloads/<name>-work/` (the source, stills, sheets, drafts, the renders) until the
film is out, then the Trash; and `<delivery>`, a folder named `<name>/`, with only what gets used
(every format and aspect, a cover per aspect, a chapter list), the user's. Render the masters and
the poster in the work folder, then deliver them, renaming as they go:

```sh
node deliver.mjs <delivery> ../<name>.mp4 ../<name>-square.mp4 \
  stills/t00.00.png=<name>-poster.png stills-square/t00.00.png=<name>-poster-square.png
```

Read `references/delivery.md` before the first delivery: its first section is this step (where
`<delivery>` is, the covers, a platform's limits, the YouTube text, the report, the Trash).

- `deliver.mjs` **copies** and never overwrites: a new cut is `-v2`, a new name. A draft is refused.
- **The work folder goes to the Trash through `deliver.mjs trash`, never by hand**, `DRY=1` first,
  once the user says the film is out, and only on their word: a background job never throws a work
  folder away on its own.
