# `brief.json`, field by field

Read this when a film starts from a brief (the argument `brief <path>`, a `BRIEF` line from the
Studio): what each field means and how the page takes it. The brief answers §0, and a `null` is my
pick, except the look's: the user picks that on the looks sheet. The sections it names (§0 to §8) are SKILL.md's.

- `formats: []` is my pick of three. For a promo or a film in chapters, one, two or three named are
  the storyboards' formats, in that order, and I pick the rest, each a different one; a release's
  and a tutorial's one format is theirs (`whatsnew`, `tutorial`), never filled. `look: null` is the
  looks sheet (§4).
- `year` (a Year reel, `recipe: "year"`): `source`, the year's JSON as the user named it, and `data`, its
  copy in `src/year.json` (both `null`: ask for the file); `scenes`, the ones to show, in the film's
  order; `login`, `year`, `finished` and `through` as the file says them. `references/year.md` is the
  film: the brief's `duration`, `motion`, `look` and `type` go into the page's `SETUP`.
- `frame`: what the product is shown in, whatever the format; `null` is each format's own (a
  browser for a walkthrough, a terminal for a command line, a Mac window for a tutorial), my pick.
  - `window`: the app in its macOS window (`PARTS.window`).
  - `macbook`: a MacBook from the front, the app's window or the site's browser on its screen
    (`PARTS.laptop`, `PARTS.notch` drawn last).
  - `imac`: an iMac from the front, on its stand, the app's window or the site's browser on its
    desktop (`PARTS.desktop`: its rect is the body, 547 : 375, and the stand is drawn under it;
    `color` is one of Apple's seven, or the brand's accent for the nearest of them). No notch:
    the camera is in the white bezel.
  - `iphone`, `ipad`: the device (`PARTS.phone` with `PARTS.island` drawn last; `PARTS.tablet`,
    lying down or upright by its rect, the camera on its long edge), **the product's own layout on
    it** (§1), and every click a touch: a soft disc that presses, with the look's ripple, never
    `PARTS.ARROW`; a tutorial says *tap*.
  - `browser`: the product as a page in `PARTS.browser`, its real address in the field.
  - `terminal`: `PARTS.terminal`, typed with `FILM.typed`.
  - `bare` (the Studio's *Just the UI*): the product's UI on its own, a floating panel with
    rounded corners and a shadow, no window chrome and no device round it. The product is still
    on screen: a film with none is the Kinetic type format, not this.

  The frame holds for every scene that shows the product, in each storyboard: a tutorial of an
  iPhone app is told on an iPhone from its first step to its last. A format that is itself a
  surface bends to it: Browser walkthrough with `iphone` is the site in the phone at that width;
  Terminal with `macbook` or `imac` is the terminal's window on the Mac's desktop. **Devices in 3D** is
  the one format that shows several: the chosen device leads the cover-flow (the first card to
  face the camera, and the one it comes back to), and the others follow it. Where the frame and
  a format cannot be reconciled (`terminal` and a Browser walkthrough), say so with the request
  line and ask which gives way.
- `accent: null` is the brand's own colour; `accentHint` is what the previews used, and
  `accentFrom` where it came from.
- `kind: release` goes to release-film §1, with `release.tag` and its `frame`: on an iPhone or an
  iPad its clicks are taps (release-film §3b).
- `duration` is in seconds: one of the kind's own lengths or one typed in the Studio (a promo's loop
  from 3 to 60, a film in chapters or a tutorial from 30 to 900: `duration.range` in
  `studio/schema.json`), or `0`: as long as its voice (a promo, a film), its story (a tutorial) or
  its changes (a release).
- Its `work` folder is the work folder, already made, with what the brief needs in `src/`; its
  `deliver` is where the finished film goes, as Review showed it, in §8's order: the music
  library's when it takes films, kept as it is; otherwise the work root's `<name>/`, a default that
  a place the project's instructions keep finished media in wins over.
- `backdrop` (with `look: 'photo'`): the picture, prepared, in `src/backdrops/`. The look is
  `FX.look({ preset: 'photo', palette, base: { image: 'backdrops/<file>', blur, …, drift } })`:
  treatment `dim` → `dim: 0.32`, `tint` → `tint: { color: 'accent', a: 0.42 }`, `duotone` →
  `duotone: ['deep', 'pale']`; `drift: true` → `drift: 0.04`. Set `tone` yourself after looking at
  it: over file:// the page cannot read the picture back. `original` says where it came from:
  unless it is the user's own photo, ask once whether it may be published before the delivery.
- `type`: each role's family, `source` and weight. A `kit` family's faces are in `src/fonts/`
  (`faces`, `base`): `await TYPE.load(family, faces, 'fonts/')` before frame 0. A `mac` family is
  used by its name and renders only where it is installed: keep it out of a kit in a public
  repository. `display` sets every headline, `text` the sublines and captions, `mono` a terminal;
  the product's UI keeps its own face. `type: null` is the brand's own faces (§3).
- `motion`: `text` is the TYPE style of every headline (one per film), `emphasis` a mark on the
  claim's one word, `transition` the family of most cuts (the timeline's `trans`), `pace` a factor
  for TYPE, the camera's springs and the length of a cut (calm 0.8, measured 1, brisk 1.25: the
  Studio played a cut at 1 s / pace), `shutter` the degrees of
  each frame the motion blur gathers: `PROMO_META.shutter` (360, the default, needs nothing). `null`
  is my pick. Every style carries every mark: a flap board marks the word's tiles, swap any word but
  its slot's.
- `tutorial` (`kind: 'tutorial'`): `task` is what it teaches, in the user's words. See *Tutorials*, §2b (`references/voice.md`).
- `voice`, any film's (`null`: it says nothing): `kind` is `model` (a voice model on the Mac:
  `model` `chatterbox`, `orpheus`, `kokoro` or `qwen3`, `speaker` Orpheus's, Kokoro's or Qwen3's voice (`vivian`, `serena`, `ryan` and Kokoro's `if_sara` speak Italian), `tone` `calm` / `warm` / `bright`
  and `tempo`, what the story's `"mlx"` takes), `mac` (`name`, its `quality`: `Premium`,
  `Enhanced` or `compact`, its `lang` and `rate`, the number `say` takes, not words a minute) or
  `mine` (they record one file a line); `human` is the story's `"human"` (`clean`, `natural`,
  `expressive`); `script` their lines (`null`: I write them, and show them first); `captions` is
  `file` (the default: `.srt` and `.vtt` beside the film and nothing on the frame, so YouTube or a
  player shows them on request, never doubled over its own, and a translation is one more file),
  `burned` (always on: for a platform watched muted, Instagram or TikTok), `both` or `none`. The Studio let them hear a model's voice at that tone, speed
  and touch, through `voice.mjs` itself: the film's lines are said the same way; and, with a track
  chosen, over that track through `mix.mjs` at the brief's `musicMix`, from the track's first bar. See *Tutorials*
  and *A film that speaks*, §2b (`references/voice.md`). Schema 2 briefs kept a tutorial's voice under `tutorial`.
- `music`: `none`, `track`, `generate` or `click`. A `track` (one of the music library's, a file, or
  one dropped) is copied into `src/audio/` (`musicFile`; `musicSource`: where it came from, the
  library's `brand` (the track's folder in it, or null for a track at its top), `file` and `about`, its paragraph in that folder's notes file, and `path`) and
  measured (`musicBeats`, §7, The beat): `bpm` goes in `PROMO_META`, `at` (its first bar) or one
  of `sections` is the `AUDIO_AT`; `steady: false` is a track the page follows with `FILM.beats`;
  `bpm: null`, no beat to follow. `generate` carries `musicPrompt`: I cannot make music. Give the
  prompt to the user for Gemini (its app; every track carries Google's SynthID watermark), wait
  for the track, copy it into `src/audio/`, and with a music library save it there
  with its paragraph in the notes file (`references/studio.md`), measure it (`beats.mjs`), then go
  on as with a track. `musicMix` (a voice and music): `under` (LU) and `lift` (dB) for `mix.mjs`.

Say its `request` line back, ask only what it leaves open, then the storyboards, and wait.
