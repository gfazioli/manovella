# Formats, and the patterns that land

Read this before writing the storyboards (§2): what each format is, the product it fits and what it
is built from; and when a storyboard uses one of the patterns. README.md has the formats in pictures.

## Why the format comes first

Every film made with this skill used to be the same film: a pill that morphs into the UI,
headlines beside it, the UI collapsing into the logo. Right for one product, a template
by the third. **The format is the first decision and the one to vary.**

## The twelve formats

| Format | What it is | Fits | Built from |
| --- | --- | --- | --- |
| One-object morph | one shape travels through the product's surfaces and back into the mark | an app with a strong shape language | `promo.html` |
| Kinetic type | the claim is the picture: words land on the beat, weight swelling, one word a window onto the product | a launch, a teaser, a manifesto | `reel.html` open, `FILM.knockout` |
| Browser walkthrough | the real page, clicked and scrolled, sections revealing | a web product, a site | `reel.html` web, `PARTS.browser` |
| Bento | a grid of live tiles, each one proof working; the camera racks focus onto one | a product with many small features | `reel.html` bento, `FILM.selective` |
| Terminal | a command typed by a person, output streaming, a summary line | a CLI, a developer tool | `reel.html` terminal, `FILM.typed`, `PARTS.terminal` |
| Devices in 3D | the surfaces as objects: a cover-flow, a turntable, on a glossy floor | cross-platform, "works everywhere" | `reel.html` devices (WebGL), `PARTS.laptop`, `PARTS.desktop`, `PARTS.phone`, `PARTS.tablet` |
| Product in 3D | a physical product as a model: it turns, the camera orbits it, a part of it moves | hardware, packaging, a hero object (§5b: never the UI as a model) | `space.html`, `space.js` |
| Zoom-through | each scene is inside a detail of the last: the camera dives through a letter, an icon, a row | nested products, a story of depth | the `iris` portal (`r0`, `zoom`) |
| Data story | a number that grows, a chart that draws itself, a line that extends: the measurement is the hero | monitoring, analytics, a quota, a GitHub year | `promo.html` tracks, `TN`, `PARTS.ring`; a year: `year.html` (`references/year.md`) |
| Before / after | the same task twice, the old way and the new, split or wiped | a speed-up, a redesign | `split`, `wipe` transitions |
| Tutorial | one real task end to end: keycaps, clicks, captions | onboarding, docs, a long film | `PARTS.keycap`, captions, chapters |
| What's new | one release's delta, shown changing in place | a release | the release-film skill |

## Patterns that land, whatever the format

- **One object** that morphs through the product's surfaces (pill → panel →
  notification → window → logo), in the Dynamic Island language: separate springs on
  width, height and corner radius; the old content leaves before the shape moves and
  the new content arrives after it settles.
- **The loop point is a title card**: logo lockup and URL at frame 0 = last frame. The
  film ends by collapsing the UI back into the logo — the product's own bars or
  shapes becoming the mark is the strongest version.
- **Headlines** from the site, one per scene, word by word on the beat, in the space
  the camera leaves free beside the UI, drawn by `TYPE.draw` (type.js) in one style per film:
  `rise` through a clip, `focus`, `settle`, `track` for a title, `wipe`, `cascade`, `weight` (a
  variable family), `split`, `flap`, `type`, `swap` (one word changing in its slot) — and
  `odometer` for the one number that matters. An emphasis (`highlight`, `underline`, `color`) marks
  the claim's one word after it lands. README.md has them in pictures.
- **A real cursor with real clicks** — a press, a ripple where it landed, a hover
  highlight, the UI answering (a pressed button, a selection that slides). People
  notice and like it. The cursor arrives, rests, then clicks, under a camera at rest: the
  click rule in release-film §3b, which `scripts/clickcheck.mjs` measures.
- **3D section**: tilt the main screen in perspective, lift its content layer above
  the base so it parallaxes, click through the panes, scroll inside them — then come
  back flat before morphing out.
- **Holds need an event per beat** even without music: the product's real
  micro-behaviour (a timestamp ticking every second, a reading that rotates, a
  countdown) and a slow camera drift. A settled frame held for two seconds reads as
  dead time.
- **A whip pan needs no blur effect**: a camera key with f ≈ 2.5 and ζ ≈ 1, and the 16
  subframes turn the move into real directional blur.
