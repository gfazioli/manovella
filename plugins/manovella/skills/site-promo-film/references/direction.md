# Direction

Read this (§3) before writing the storyboards, and again before building: the look's base, the
type, the springs and the camera, what reads on a phone, what crosses a mark, camera language,
and the effects.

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
- **Banned**: the list in SKILL.md §3.
