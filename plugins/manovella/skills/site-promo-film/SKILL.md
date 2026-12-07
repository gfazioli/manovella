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
- **Each step below says what to do and which check proves it.** Measurements, catalogues and
  option-by-option detail are in `references/`, each file named by the step that needs it: read it
  then, not all of them first.

## The files

These files ship with this skill. **Copy them into the film's work folder; do not rewrite
the engine.**
`references/files.md` has each one's options and outputs: read it before the first use of a script.

| File | What it is |
| --- | --- |
| `template/promo.html` | The engine plus an 8-second demo, a loop. Copy it into `src/` and edit that copy. |
| `template/reel.html` | A long film on a timeline, ~56 s, not a loop: six scenes, six formats. |
| `template/film.js` | The engine the pages share: the stage, `FILM.draw`, springs, cameras, the timeline, transitions, effects. |
| `template/parts.js`, `parts.html` | Vector parts (windows, a browser, a terminal, devices, keycaps, the pointer) and their sheet. |
| `template/fx.js` | The look: backdrop, finish, glass, ripples; twenty-three presets and `photo` (§4). Shared with release-film. |
| `template/type.js`, `template/fonts/` | Headlines in thirteen styles (`TYPE.draw`, `TYPE.load`); twenty open-licensed families. |
| `template/space.js`, `space.html`, `three/`, `models/` | A 3D shot on three.js, its demo, three.js r187 with its licence, the sample model (§5b). |
| `scripts/render.mjs` | `stills`, `sheet`, `looks`, `loopcheck`, `seekcheck`, `speeds`, `beats`, `video` (§6, §7). |
| `scripts/contact.mjs` | A captioned contact sheet; `--phone`, `--compare`, `--dark`, `--size` (§6). |
| `scripts/layoutcheck.mjs`, `motioncheck.mjs`, `clickcheck.mjs` | The checks: headlines and the product's size, motion, clicks (§6). |
| `scripts/beats.mjs` | A soundtrack's tempo, beats, bars and sections (§7). |
| `scripts/narrate.mjs`, `voice.mjs`, `words.mjs`, `mix.mjs`, `sfx.mjs` | A voice-over, its word times, a voice over music, sound effects (§2b). |
| `scripts/blender.mjs` | Blender, headless: a model made ready, a hero shot rendered (§5b). |
| `scripts/deliver.mjs` | The delivery, a platform's limits (`--for x`), the work folder to the Trash (§8). |
| `scripts/fonts.mjs` | The kit's fonts: `add`, `check`, `list`. |

Beside them, `studio/` (the Studio, below), `guide.md` (the guided mode, below), `references/` and
`README.md` (the catalogue in pictures, and example requests for every moment of a film). A script
that runs with other files beside it (`voice.mjs`, `words.mjs`, `blender.mjs`) is copied with them:
`references/files.md` names them.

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

Then ask all of these in one message, each with its default, and **wait**:

1. **Website URL** to base the film on — the brand is pulled from it: logo, colours,
   fonts, hero copy, the key screens. What the source and the site do not have is asked
   for here too, by name (§1).
2. **Duration**: a loop of 6 / 10 / 15 / 30 s (default 15), or a film of 60 / 90 s /
   3 / 5 min in chapters (§2b), which is not a loop.
3. **Format** (§2): the shape of the film — default: my pick of three *different* ones,
   one per storyboard, chosen for this product and unlike its previous films.
4. **Output**: aspect 16:9, 1:1, 4:5 or 9:16; fps (default 60); resolution (default 1080
   on the short side: 1920 x 1080, 1080 x 1920 upright); file: .mp4 (default), HEVC, ProRes .mov for an editor, .webm, .gif
   for a README; or transparent, to be laid over other footage (`ALPHA=1`, §7).
   **A promo is made in two versions by default: 16:9, and 9:16 for YouTube Shorts and
   Instagram Reels.** The vertical one is composed for its own frame, type and
   camera included, never the 16:9 cut placed over a blurred copy of itself: that was the
   stopgap for a film made only wide. Ask only when the user names a single aspect.
5. **Vibe**, any mix: kinetic typography · UI morph (one element becomes the next,
   cursor-driven) · 3D parallax scroll-through of the screens · spring physics with
   camera zoom-and-punch — and the tone: Swiss/minimal, bold/energetic or
   premium/cinematic.
6. **Accent**: black and white plus one hex, or the full brand palette.
7. **Look**: the backdrop and its texture — the brand's canvas flat, or a preset (paper,
   dots, grid, aura, spotlight, night, studio; §4). Default: decide on a looks sheet of the
   first real frame.
8. **Sound**: music, a track of the music library's (with what its notes file
   says of it; see the Studio section), a royalty-free track the user gives (its beat is measured, §7), a new one Gemini
   makes from a prompt I write (I cannot make music), or none; and a voice-over for any film (a
   voice model in English or, for Italian, Qwen3's Vivian (Kokoro's Sara on Linux and Windows; on an Intel Mac a Mac voice), a Mac voice in another language, the user's recordings; with subtitles as files beside it, §2b),
   or none. Both: one track, `mix.mjs`.
9. **Reference**: a video or style to imitate. With none, pick a real, named one and
   say what you take from it, so the result does not default to "centered text on a
   gradient, everything fades".
10. **Where it goes** (default: `<name>-work/` in the work root, `~/Downloads`, while the film is made, and only the
    finished film in `<delivery>` once it is delivered; §8).

Then show **three storyboards** as tables on the beat grid (time · beats · what
happens), each on a different format from §2, recommend one, and let them pick or
tweak it. No code before that.

### The brief and the storyboards, in numbers

A word like "snappy" or "a short hold" is read differently each time; a number can be checked. Say
the brief back, and write every storyboard, with:

- **The clock**: the duration in seconds and in frames (`s × fps`), the fps, the size in pixels and,
  with a track, its BPM (`beats.mjs`, §7) and the **frames per beat, `fps × 60 / BPM`** (60 fps at
  120 BPM: 30 frames, 0.5 s). When that is not a whole number (128 BPM: 28.125), the grid stays in
  seconds, `B(n)`, and the frames fall where they do: `seek(t)` takes any `t`. A film without music
  still has a grid: pick its BPM.
- **The motion**: each kind of move's spring, as its frequency `f` and damping `ζ` (0.78–0.92, §3),
  with its settle time, `FILM.settle(f, ζ)`, the seconds until the spring is exactly at its end:
  `node -e "globalThis.window = {}; require('<skill dir>/template/film.js'); console.log(window.FILM.settle(1.4, 0.9))"`.
  Under ζ 1 that is `ln(5·10⁴) / (ζ·2π·f)`; from ζ 1 up it is longer (f 0.5, ζ 1: 4.30 s, where the
  formula gives 3.44). Then the pace (0.8, 1 or 1.25) and the shutter in degrees.
- **The type**: each headline's words, its size in px (the phone minimum is `9 × width / 390`, §3)
  and its time on screen against `0.3 s × words + 0.5 s`.
- **BANNED**, a list for this film: §3's bans, what the user ruled out, and what the product's
  previous film used (§2): its format and its transition family, and for a promo its look. A
  release film keeps its kit's look, type and version card (release-film §5): they are never on
  its list.
- **DONE**, the checks this film must pass, each with its number. One that does not apply is left
  out, with the reason:

  | Check | Passes when |
  | --- | --- |
  | `layoutcheck.mjs` | exit 0: every headline inside the safe area (5 % of the short side), at least 9 pt on a phone 390 pt wide (45 px in a 1920-wide film, 25 px in a 1080-wide one), contrast 3:1 (4.5:1 under 24 px), up `0.3 s × words + 0.5 s`, across no mark; the product at least 170 px wide at 1080p. A 9:16 cut also keeps them out of the bands Reels and Shorts both cover: at 1080×1920 the top 269 px (14 %), the bottom 672 px (35 %), 48 px on the left, 65 px (6 %) on the right; a band only one of them covers is a warning (both platforms' numbers: its header) |
  | `motioncheck.mjs` | exit 0: no unplanned hold over 1.5 s, every planned move a spike |
  | `clickcheck.mjs`, a film with a cursor | exit 0: at each click the clicked point under 5 px/s on screen, the cursor under 2 pt of travel in the 0.4 s before the press and the 0.2 s after it |
  | `render.mjs seekcheck` | up to 12 distinct frames (the checkpoints first), each 100 dB PSNR or more, cold against after the frame before |
  | `render.mjs loopcheck`, a loop | exit 0 with both lines `identical (PSNR inf)`: frame 0 against the last subframe and against the last frame. Exit 1 is a seam that differs, 2 nothing compared; a film with `loop = false` exits 0 saying it is not a loop |
  | the beat check, a track with a beat | `AUDIO=<track> AUDIO_AT=<s> PAGE=<page> node render.mjs beats` exits 0 and prints `the page's N beats land on the track's (…), within M ms`, N above 0 and M 35 or under. Exit 1 is a miss; exit 2 is nothing measured (no `AUDIO`, no `beats.mjs` beside it, a page with no `B(n)`, a track with no beat), never a pass |
  | the reviewer (§6b) | every finding fixed, or answered in one line |
  | the finished file (§7) | `render.mjs video` ends with its `checked:` line, the file read back: the size asked for; a video's frames exactly `round(TO × fps) − round(FROM × fps)` (the whole film: `round(duration × fps)`), a GIF's `round(seconds × GIF_FPS)` within one (`GIF_FPS` is 30 unless set); the length within one frame plus 0.02 s; BT.709 tags, except a GIF; `yuv420p` in an H.264 .mp4 (`yuv444p` with `CHROMA=444`); alpha with `ALPHA=1`; sound when `AUDIO` was given, except a GIF. Then three to five frames pulled from the file and one at every click time, looked at; `deliver.mjs --for x` exit 0 for a film that goes to X (§8) |

A storyboard's rows, here at 60 fps and 120 BPM (30 frames a beat), with an invented headline:

| t (s) | frames | beats | what happens | motion | type | proved by |
| --- | --- | --- | --- | --- | --- | --- |
| 0.0–2.0 | 0–119 | 0–3 | title card: logo lockup, URL; the loop point | a planned hold, 2.0 s (`holds`) | none | `loopcheck` inf |
| 2.0–6.0 | 120–359 | 4–11 | the camera pushes to the quota bar; the headline lands on beat 4; the cursor leaves at 3.0 s and clicks on beat 11 (5.5 s) | camera f 1.4, ζ 0.9: settled in 1.37 s; cursor f 0.85, ζ 0.9 across and f 0.75, ζ 0.92 down: under 1 pt left of a 1000 pt move after 2.0 s | `rise`, 5 words, 64 px, up 4.0 s (2.0 s needed) | `motioncheck`: a spike at 2.0 s; `clickcheck` at 5.5 s; `layoutcheck` |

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

### Patterns that land, whatever the format

In one line each; `references/formats.md` spells them out: read it when a storyboard uses one.

- **One object** that morphs through the product's surfaces, on separate springs for width, height
  and corner radius.
- **The loop point is a title card**: logo lockup and URL at frame 0 = last frame.
- **Headlines** from the site, one per scene, word by word on the beat, drawn by `TYPE.draw` in one
  style per film; an emphasis marks the claim's one word.
- **A real cursor with real clicks**: it arrives, rests, then clicks, under a camera at rest
  (release-film §3b; `clickcheck.mjs` measures it).
- **A 3D section**: the main screen tilted in perspective, its content lifted, flat again before it
  morphs out.
- **Holds need an event per beat**, even without music: a settled frame held for two seconds reads
  as dead time (`motioncheck.mjs` fails an unplanned hold over 1.5 s).
- **A whip pan needs no blur effect**: a camera key with f ≈ 2.5 and ζ ≈ 1.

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
  four families. *Quiet*: `fade`, `dip`, `blur`, `wipe`. *Move*: `push`, `cover`, `split`,
  `stripes`, `snap`, `whip`. *Depth*: `zoom`, `window`, `zoomblur`, `flip`, `cube`, `page`.
  *Reveal*: `iris` (a `portal` with `r0` and `zoom`), `shape`, `frost`, `sweep`, `tiles`, `ripple`,
  `halftone`, `liquid`. Two or three kinds a film, one family carrying most of them, one direction
  a film, and a cut starts where something happened (`at`). Read `references/transitions.md`
  before choosing them: what each one says, what the eight shader kinds cost and need (an `under`
  or a `bg`), `from` by kind, and which kinds join scenes that draw no backdrop.
- **Not a loop**: `PROMO_META.loop = false`, `seek` clamps instead of wrapping, and the
  film ends on its last frame. loopcheck says so and passes.
- **Review a long film by its checkpoints**: `node render.mjs sheet sheet` takes a still
  at each scene settled and each transition at its half-way point (a spring is half done
  well before half its time, so this is computed, not `dur / 2`).
- **Draft, then final**: `PREVIEW=1` renders the whole film at one subframe and half size,
  about 16x faster (a 17 s film at 720p: 15 s); `FROM=… TO=…` renders one chapter at full
  quality, its chunks apart from a stopped master's; `RESUME=1` picks up a stopped render; `KEEP=1`
  and a second run give another format in seconds. A chunk that fails is done again on a fresh
  browser (`references/render.md`), so one failed capture no longer stops a long render.

### Tutorials: a film that is told

A tutorial (`kind: 'tutorial'`, the Studio's Tutorial recipe) is one real task from start to finish,
with a voice and subtitles, as long as its story takes. It is told before it is drawn, and **the
voice sets the clock**. Read `references/voice.md` before step 1: which voice for which language,
the models and their setup on each machine, takes and seeds, word times, a walkthrough of one
surface, and what a tutorial costs.

1. **The story is the storyboard**: `story.json`, a step for each thing the viewer does, one
   sentence each (12-20 words). Show it to the user as sentences and wait.
2. **The voice**: `node voice.mjs story.json` for a voice model (English: Chatterbox for a
   tutorial; Italian: Qwen3's `vivian`, with the story's `lang` and one `direction` for the whole story, kept to pace and mood: a line's own that acts or imitates can sound like another speaker), `node narrate.mjs story.json` for a Mac voice, or
   `--from <dir>` for the user's recordings. It writes `narration.wav`, `narration.js`,
   `captions.srt` and `captions.vtt`. Exit 3 names what that machine lacks (a model, a voice): say
   it, set it up, and never tell the story with another voice to get past it. I cannot hear: a
   person hears the draft.
3. **The page follows it**: `FILM.narrated(NARRATION, …)` gives the timeline one scene a step,
   exactly as long as the voice takes. An action lands on the word that names it: `step.at`, or
   `step.word('menu')` after `node words.mjs story.json`. Never give a scene a length by hand.
4. **Subtitles**, from the brief's `captions`: **files beside the film by default** (`file`), nothing
   on the frame: burned-in ones never turn off and double YouTube's own, files are shown on request
   and translate. Burned in (`FILM.captions`) only when asked, for a platform watched muted
   (`references/voice.md`, step 4).
5. **Render** with `AUDIO=narration.wav AUDIO_LUFS=-16`. Music under a voice is mixed in before, by
   `mix.mjs`: ask before adding music the brief did not ask for.
6. **What it costs**: a render is about 29× the film's length at 1080p60, so tutorials are 30 fps
   and get a `PREVIEW=1` draft of the whole first.

### A film that speaks: a voice-over on any film

A promo, a film in chapters or a release film may speak, from the brief's `voice`. It is told as a
tutorial is, with what a film that is not a lesson changes (`references/voice.md`, *A film that
speaks*, has each step's commands):

1. **The lines**: a line a scene, 8 to 14 words, few of them (a 15 s promo says two or three), shown
   to the user as sentences, and waited on.
2. **The story**: `story.json`, a step a line (English: Orpheus "leah" for a promo). A person hears
   the draft before anything renders.
3. **The clock**: `duration: 0` is a film as long as its voice (`FILM.narrated`); a fixed length
   keeps its beat grid, each line starting on its scene's first beat. A line longer than its scene
   is a shorter line, never a faster voice.
4. **The mix**: with music, `mix.mjs`, then `AUDIO=mix.wav AUDIO_AT=0 AUDIO_LUFS=-16`, and say how
   far under the voice the music came out; without, `AUDIO=narration.wav AUDIO_LUFS=-16`.
5. **The subtitles**: as a tutorial's.
6. **Sound effects** (optional, off unless the user asks): `sfx.mjs`.

## 3 — Direction

- **Look** (§4): the base is the brand's own page neutral when it has one — a tinted brand
  neutral beside a colourful logo reads as the product, a generic warm grey reads as a
  template. The presets build light and texture on top of it. Say which look in the
  storyboard.
- **Type**: the brand's display and body faces, and the product's real UI font for
  the UI (`system-ui` is SF on macOS; the name "SF Pro Text" does not resolve in
  canvas). Without a brand face, a set from the kit's fonts (`template/fonts/`, the Studio's
  type sets) rather than the first sans that comes to mind.
- **Springs everywhere**, damping 0.78–0.92 (at most ~3 % overshoot).
- **The camera zooms so each moment fills the frame**; the smallest text on screen
  stays readable at that zoom (≥ ~14 px at 1080p).
- **Every headline and tagline reads on a phone**, where most people watch: at least 9 pt
  on a screen 390 pt wide, `9 × width / 390` px (45 px in a 1920-wide film, 25 px in a
  1080-wide vertical one), and a title well above that. Text inside the product drawn with
  `TYPE.draw` (a counter in a dashboard) takes `ui: true`: no phone minimum, the UI rule
  above, checked by eye on the stills. A title card on a big backdrop looks fine in a
  still at full size and shrinks to a line on a phone: `layoutcheck.mjs` fails a smaller one.
- **What converges onto a mark passes under it, or fades before it reaches a word.** Cards, notes or
  lines gathering on a logo are drawn before it (the logo covers them), never after: drawn after, a
  card's title shows round the logo for a few frames, mid-move, between two stills. Name the logo
  and the product's window as marks (`FILM.mark`, `PROMO_META.marks`) and `layoutcheck.mjs` fails
  any text drawn across one after it.
- **Camera language varies with the format**: locked off while the UI moves (a terminal),
  a slow push (type), a rack focus (a grid), a dive (zoom-through), an orbit or a
  cover-flow in 3D (devices), a whip pan between siblings. One per film carries it.
- **Effects that earn their place**, all in `film.js`/`fx.js`: depth of field and rack
  focus (`FILM.selective`), type as a window onto the product (`FILM.knockout`), typing
  with a human cadence (`FILM.typed`), frosted glass, click ripples, focus-pull words, 3D
  with reflections, and the transitions. Each one says something about the product; none
  is there because it exists.
- **Light and texture belong to the backdrop; the product stays clean.** The lights,
  the spot, the grain and the vignette are the stage. On the product, only what the
  product itself does: its logo, the sheen on its bars, its own glass.
- **Banned**: bouncy cartoon easing, particle bursts, lens flares, light leaks, glows
  or outlines on UI elements, chromatic aberration, glitches, gradient chrome,
  mismatched icon strokes (one icon set, one stroke width), dead time, anything that
  screams "template".

## 4 — The look: backdrop, light, texture

`fx.js` draws everything behind the product and the finish over it, as pure functions of
`t` and the camera, so stills, loop and render keep their guarantees. The page names its
look in one line — `FX.look({ preset, palette: C, …overrides })` — and the settings are
documented at the top of `fx.js`.

Twenty-three presets and `photo` (a picture you may publish): `plain`, `paper`, `dots` (the
templates' default), `grid`, `aura`, `spotlight`, `night`, `studio`, `mesh`, `meshdark`, `silk`,
`lava`, `aurora`, `sunrise`, `halo`, `caustics`, `topo`, `halftone`, `clouds`, `lines`, `dunes`,
`floor`, `ember`. Read `references/looks.md` before tuning one or writing a look of your own: what
each preset is, the fields and their periods, a picture an image model makes, a backdrop per
chapter (`FX.sequence`), parallax, `keys`, the effects (`LOOK.glass()`, `LOOK.ripple()`,
`FX.focus()`), and what was measured.

- **Choose on a sheet, not in words.** `dots` is the template's default, and a film that never
  looks at the sheet ends up on it. `node render.mjs looks looks 3.5` renders that frame once per
  preset, and `node contact.mjs looks looks.png 4` lays them out: use a frame with the UI, a
  headline and some empty backdrop. Then tune the chosen preset with overrides.
- **Two or three left: compare them over the whole film**, not one frame:
  `PAGE='promo.html#look=aura' node render.mjs sheet sheet-aura` for each candidate, then
  `node contact.mjs --compare aura=sheet-aura meshdark=sheet-meshdark looks-ab.png`.
- **A product with one brand colour and nothing else**:
  `FX.palette('#5B5BF7', { scheme: 'triad', tone: 'dark' })` gives the roles every preset reads.
- **A dark tone flips the ink** for text on the backdrop (`LOOK.ink`, `LOOK.dim`) and gives dark
  surfaces a hairline (`LOOK.edge`). UI text keeps its own colours.
- **What the measurements left as rules** (their numbers are in `references/looks.md`): a preset
  with a gradient keeps its `dither`, which is what stops the encoder banding it; moving `grain` is
  a choice made knowing its price in megabytes, seeded per frame, never per subframe; a
  `ctx.filter` blur is scaled by the zoom by hand (`glass` does it); glass belongs to the flat
  parts of the film, not inside an offscreen 3D layer; and **a scratch canvas is made once, at its
  final size**: a frame that depends on what was drawn before it is not a function of `t`, and
  `seekcheck` fails it.

## 5 — Build

- **Start from the template**: copy `template/promo.html` into `src/`, beside the engine files it loads (`film.js`, `fx.js`; `parts.js` and `type.js` only when the page adds their `<script>` tags), and edit that copy. A film in scenes starts from `template/reel.html` instead (§2b). Never write a page from scratch: the template opens and renders as is.
- One HTML file at the output resolution. `seek(t, opts)` is a pure function of `t`: no
  CSS transitions, no timers, no state between frames. The page exposes
  `window.PROMO_META = { width, height, fps, duration, bpm }` and `window.ready` (a promise
  resolved once the fonts and the look are loaded) — `render.mjs` reads both.
- **Springs are closed-form step responses that return exactly 1 once the residual is
  under 2e-5**, so an end state is exact and the loop can be pixel-identical. A value
  with several targets is the sum of one spring per change; a target may itself move
  (`S0 + Σ pᵢ·(Sᵢ(t) − Sᵢ₋₁(t))`), which is how a morph can land on a panel whose
  height is still animating.
- Camera: springs on x, y and **log** zoom.
- Everything must be at rest at the loop point, so check settle times against the end:
  `FILM.settle(f, ζ)` seconds: under ζ 1, ln(5·10⁴) / (ζ·2π·f); from ζ 1 up, longer (§0).

**The stage: nothing may step or shimmer in a slow move.** Three rules; `references/build.md` has
what each one measured, and the four edits that port a kit built before the stage.

- Every page installs `FILM.stage` on its frame's context and calls `STAGE.begin(opts)` first in
  `seek`.
- Every raster goes through `FILM.draw`, never a bare `drawImage`.
- What must stay on the pixel grid uses `ctx.rawSetTransform` (the dither, the grain, a WebGL layer
  that already carries the jitter); a full-frame fill overhangs the frame by 2 px.

**Canvas traps**, each measured on a real film. Read `references/build.md` before drawing a shadow,
digits that change, a word through a clip, a tilted or lifted layer, or a cursor. In one line each:
`shadowBlur` and shadow offsets are device pixels, so scale them by the camera zoom; digits go in
fixed cells (`TN`, `TW`); a word revealed through a clip travels at least 1.3 em; true perspective
needs WebGL, and a model three.js (§5b); a lifted layer fades at the scroll edges; the cursor lives
in world coordinates and is drawn at a size ∝ zoom^0.35; chrome at the frame's edge is framed fully
in or fully out. The same file ends with the tooling notes: a page opened over `file://`, fonts
loaded before the first `seek`, times as separate arguments under zsh, ffmpeg 7's `-fps_mode`.

## 5b — 3D: a model in the page, Blender beside it

A film can show an object in three dimensions, two ways: a model drawn by three.js inside `seek(t)`
(`space.js`; `space.html` is the demo), or a hero shot rendered by Blender and drawn by `t` like a
picture (`blender.mjs render`). The first is the default; the second is for what `space.js` does not draw.

- **When.** A physical product or a hero object: hardware, packaging, a thing people hold. **Never in
  place of the real UI**: a product's screens are rebuilt as vector (§1, `parts.js`), and a UI that
  must tilt is composited as `promo.html` does (§5). A product that is software and nothing else gets
  no 3D shot because one is possible; *Devices in 3D* stays the format for its surfaces.
- **The model is the product's own**, asked for like any asset (§1): its CAD export, its `.blend`, a
  GLB from the user or the product's repository. Never one taken from a model library to stand for
  the product, never a generated one. The Acme Pod (`template/models/`) is the kit's sample, for the
  templates and the tests: it is in no product's film.
- **Make it ready**: `node <this skill's dir>/scripts/blender.mjs prepare <model> src/models/<product>.glb`
  writes a plain GLB and `<product>.glb.js`, the script the page loads. Without Blender it stops
  with exit 3 and says where to get it: say that to the user, never install it unasked. A suitable
  GLB needs none: `blender.mjs embed <model.glb>`.
- **Into the film's `src/`**, only for a film with 3D: `three/` (the script and its LICENSE),
  `space.js`, `models/<product>.glb.js`. The page starts from `template/space.html`.
- **In the page**, the order in `seek(t)` is the method: the look's backdrop, then the shot, then
  what is 2D on top of it, then the look's finish. **Set from `t`, on every frame, everything that
  moves** (`model.turn`, `model.pose`, the camera's `SPACE.orbit`), then draw once (`SHOT.draw`):
  three.js keeps a scene between frames, so a thing set on one frame and not on the next is carried
  over.
- **The checks see a 3D shot as they see a window**: `SHOT.box(…)` as `PROMO_META.box` and as the
  box of `FILM.mark('product', …)`, `PROMO_META.moves` for its turn and its camera moves, `holds`
  for a title card. `space.html` does all four, and passes `layoutcheck.mjs`, `motioncheck.mjs`,
  `seekcheck` and `loopcheck`.
- **A hero shot from Blender** (`blender.mjs render`), for what `space.js` does not draw: glass and
  refraction, light that bounces, a simulation, a depth of field. It renders cool like
  `render.mjs`, and one render runs at a time, Chrome's or Blender's. Say the time before a Cycles
  shot starts (133 s a 1080p frame on the CPU, measured), try a frame or two first, and keep the
  shot to a few seconds.
- Read `references/3d.md` before building the shot: what `prepare` does to a model, every call of
  `space.js`, the light rigs, what a shot costs and where it runs, the Blender render's command,
  engines and times, Blender's versions and the optional Blender MCP.

## 6 — Stills before the render

Render one still per scene — the settled moment, plus one mid-morph where a morph
carries the scene — and build the contact sheet:

```sh
node render.mjs stills stills 0 1.5 4 …
node contact.mjs stills contact-sheet.png      # captions from stills/labels.json
node render.mjs sheet sheet                    # a timeline film: every scene settled, every cut half way
mv sheet sheet-v1 && node render.mjs sheet sheet                # after a fix: the same checkpoints again,
node contact.mjs --compare before=sheet-v1 after=sheet ab.png    # and each one before and after it
```

`--compare` takes one size per call: with several aspects (16:9 and 1:1), run it once per aspect.

Look at every frame yourself first: cramped, off-grid, illegible at that zoom, clip
remnants (descenders, cut glyphs), slivers at the frame edge, empty holds, a ripple
that is not on the cursor's tip. Run `node clickcheck.mjs <page>`: a click it fails is a click
the viewer will not see. Run `node layoutcheck.mjs <page>` too (headlines, the product's size, marks, reading time, and
the busiest frames between checkpoints), and `node motioncheck.mjs <page>` (no unplanned hold, every
move a spike). The stills `sheet` takes include the busiest frame between each two checkpoints
(`MOTION=0` leaves them out): look at those first, a crossing happens there. For a vertical cut look
at it as a phone does: `node contact.mjs sheet sheet-phone.png --phone`. Fix and re-render, then have it reviewed (§6b). Then show the user the contact
sheet with one line per scene — and the looks sheet (§4) while the look is still
open — and **wait for a go** before the full render. Review material stays in the work
folder, already in `~/Downloads`: end with its `open` command, never a copy in the delivery.
Scratch files too (a probe's output, a list, a test still): in the work folder, never in `/tmp`.

## 6b — The reviewer is not the builder

Whoever built a film has stopped seeing it. After your own checks pass and before the user is asked
for the go, someone who did not build it reviews it against the brief.

- **Make the draft**, from `src/`, of the film's own page and cut, with its sound, as the final
  render will have them:
  `PAGE='<page>#<cut>' AUDIO=<track> AUDIO_AT=<s> PREVIEW=1 node render.mjs video ../<name>-draft.mp4`
  (§2b). Without `PAGE`, `render.mjs` draws `promo.html`: name the film's page (`reel.html`,
  `space.html`, `release.html`) and the hash of its cut and look (`release.html#square`), one
  draft a cut. Leave `AUDIO` and `AUDIO_AT` out of a silent film, and add `AUDIO_LUFS` or
  `AUDIO_NORM` when the final has them. A transparent film has no .mp4 (`ALPHA=1` takes a `.mov`
  or a `.webm`, §7): the same line with `ALPHA=1` and `../<name>-draft.webm`. Below, `<draft>` is
  that file. The motion graph is `motion.png`, which `motioncheck.mjs` wrote beside the page (§6).
- **Pull the draft's frames**, for a reviewer that cannot play a video. From the work folder
  (`<name>-work/`, where the draft is), into a folder made first, since ffmpeg does not make it:
  `mkdir -p review/draft-frames && ffmpeg -i <draft> -vf fps=2 review/draft-frames/%03d.png`.
  For a transparent film's `.webm`, `ffmpeg -c:v libvpx-vp9 -i <draft> …`: ffmpeg's own VP9
  decoder drops the alpha, and the frames come out opaque.
- **Write `review/review.txt`** (in a folder, and a `.txt`: a loose file at the top of the work
  folder stops `trash`, `references/delivery.md`). It is all the reviewer receives, so it says
  what to return. Not the page's source, and not your notes or conclusions:

  ```
  You did not build this film. Review it against its brief, and change nothing.
  BRIEF: <the brief as it was said back, with its BANNED and DONE lists>
  STORYBOARD: <the rows of the one that was picked>
  FILES, from this folder: <the contact sheet; a vertical cut's phone sheet; motion.png; the draft;
    review/draft-frames/; the checks' output>
  RETURN, and nothing else:
  1. Findings, one a line: the time in seconds, or the still's name | the line of the brief or
     the BANNED entry it goes against, quoted | the change you would make.
  2. Every row of the storyboard: met or not met, and the time you looked at.
  ```
- **Who**: in Claude Code, a fresh subagent whose prompt is `review/review.txt`. In Codex, a fresh
  session that can change nothing; the work folder is not a git repository, which `codex exec`
  refuses without its flag:
  `codex exec --ephemeral --skip-git-repo-check -s read-only -C <work folder> - < <work folder>/review/review.txt`.
  In another agent without subagents, a new session started in the work folder with that file and
  nothing of this conversation. Where none can run, the user, given the same files and the same
  question.
- **The builder fixes or argues**: each finding is fixed (then the stills and the checks again) or
  answered in one line with why it stays. Show the user the findings and the answers with the
  contact sheet (§6), and wait for the go.

## 7 — Render and verify

```sh
SUB=16 node render.mjs video ../<name>.mp4  # 16 subframes per frame; the chip's heat sets the workers
node render.mjs loopcheck                   # PSNR must be inf
node render.mjs seekcheck                   # each sampled frame the same cold and after the one before it
```

Read `references/render.md` when a render fails, stops or is resumed (`RESUME=1`; `KEEP=1` keeps
the chunks, so another format is an encode, not a render), for another format (HEVC, ProRes, WebM,
GIF, a 4:4:4 master, alpha), to set the shutter, and before changing the workers;
`references/music.md` before a film gets a track.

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
- Then **extract three to five frames from the mp4 and look at them** — a clean render log proves
  nothing about the picture. **Pull one at every click time too**: a still at the exact time
  showed the clicked item, while the mp4's blended frame showed it already covered by what
  the click opened.

## 8 — Deliver: one folder to use, one to throw away

Two folders, so that the film can be moved without its scaffolding and the scaffolding thrown away
without the film:

| Folder | Holds | Lifetime |
| --- | --- | --- |
| `~/Downloads/<name>-work/` | `src/` (page, engine, fonts, tools, `node_modules`), stills, sheets, looks, drafts, the renders | until the film is out, then the Trash |
| `<delivery>` | only what gets used: every format and aspect of the film, a cover per aspect, a chapter list for a long film | the user's, to use |

`<delivery>` is a folder named `<name>/`. With `deliverToLibrary` on and a music library set (the Studio section) it is
`<library>/<Brand>/video/<name>/`; otherwise where the project's own instructions keep finished
media, else `<name>/` in the work root. `deliver.mjs` refuses a folder whose name the delivered
files do not start with.

Render the masters in the work folder, the poster too (`render.mjs stills stills 0`: frame 0 is the
loop's title card), then deliver them, renaming as they go:

```sh
node deliver.mjs <delivery> ../<name>.mp4 ../<name>-square.mp4 \
  stills/t00.00.png=<name>-poster.png stills-square/t00.00.png=<name>-poster-square.png
```

Read `references/delivery.md` before the first delivery of a film; for a film that goes to X
(`--for x`: every limit, and what is repaired) or to YouTube (`<name>-youtube.txt`: its three
sections and how each is counted); and before `trash` (what counts as safe).

- `deliver.mjs` **copies** and never overwrites: a new cut is `-v2`, a new name. A draft (`draft`, `preview`,
  `wip` in the name) is refused, and so is a delivery folder inside the work folder. Everything is
  checked before anything is copied.
- **Videos** are probed and printed; one with chapters gets `<name>-chapters.txt`. **Subtitles**
  are copied byte for byte, named like the film. **Covers** go through ImageOptim when it is
  installed, and each pair is compared.
- **A platform's limits**: `--for x`, or `node deliver.mjs check <file> --for x` for a file not
  delivered yet, measures each of X's limits on the finished file and stops the delivery on one not
  met. X takes 40 fps at most and a render is 60 by default: frame rate, loudness and true peak
  are fixed on the delivered copy (`--fix <out>`); anything else takes a new render.
- **A film that goes to YouTube also gets `<name>-youtube.txt`** beside it, written by hand after
  the delivery: a title (≤ 100 characters), a description (≤ 5,000) and tags (≤ 500).

Then report in one message: the delivery folder and its `open` command, the specs, the
YouTube title, description and tags (when there is a `-youtube.txt`) in a fenced block each, ready to paste, what was verified and how,
and the one limitation worth knowing, not a list of everything that went right.
The work folder's path and size go on the last line, with what happens to it.

**The work folder waits for the release, then goes to the Trash, and never by hand.** Its `src/` is
the product's film kit until the kit is committed (release-film §5), so when the user says the film
is out:

```sh
DRY=1 node deliver.mjs trash ~/Downloads/<name>-work --kit <repo>/scripts/film   # what would be lost
node deliver.mjs trash ~/Downloads/<name>-work --kit <repo>/scripts/film
```

- `trash` refuses while a source file is not reachable from a remote branch of the kit's repository, or
  a render that is not a draft has not been delivered: what fails is listed, with why. That list
  is the user's decision: show it, and pass `--discard` only on their word.
- **The folders beside the source are not judged**: read the line `trash` prints for them to the
  user before the folder goes.
- Ask before running it for real. A background job never throws a work folder away on its own.
