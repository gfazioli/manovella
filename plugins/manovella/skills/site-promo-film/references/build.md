# Build: the stage, the canvas traps, tooling notes

Read this at §5, before the page is built: its first section is the step itself. Then before
drawing a raster, a shadow, digits that change, a word through a clip, a tilted or lifted layer,
or a cursor; when a slow move steps or shimmers; and to port a kit built before the stage. It ends
with the tooling notes (a page over `file://`, fonts, zsh, ffmpeg 7).

## Building the page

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

## The stage

**The stage: nothing may step or shimmer in a slow move.** Zooms and moving images flickered a
little in finished films, and it was measured on a lab film and on a real 28 s release film:

- **Every page installs `FILM.stage` on its frame's context and calls `STAGE.begin(opts)`
  first in `seek`.** render.mjs gives each of the 16 subframes a different subpixel offset
  on a stratified 4x4 grid; the blend then antialiases as well. Text in a slow drift
  stopped stepping (its centroid wobble went from 0.33 px to 0.05 px), at no cost in render
  time. On a real 28 s release film, ported: its 14 worst blocks in slow moves flicker
  37–76 % less, four in five of the blocks that flickered improved, the mp4 came out 9 %
  smaller, and it rendered in 179 s against 178.
- **Every raster goes through `FILM.draw`**, never a bare `drawImage`: at the default
  'low' smoothing a 1024 px icon drawn at 90–150 px shimmers (up to 2.5x the flicker of 'high', in a drift),
  and Chrome ignores the smoothing setting entirely for a canvas source — which every
  tinted SF Symbol is. `FILM.draw` mipmaps both, the canvas by a trilinear copy baked once per
  size: a canvas drawn into and then drawn from in the same frame forces a GPU sync, and a first
  version that did that per call rendered the same film 77 % slower.
- **What must stay on the pixel grid uses `ctx.rawSetTransform`**: the dither and the grain
  (fx.js does), and a canvas that already carries the jitter, like a WebGL layer (the
  templates add the jitter to the quads instead). A full-frame fill overhangs the frame
  by 2 px, since the frame moves by up to 0.4 px.
- A kit built before the stage ports in four edits: load `film.js`, `FILM.stage` on the
  frame's context, `STAGE.begin(opts)` in `seek`, `FILM.draw` for every `drawImage` of an
  icon or symbol.

## Canvas traps

Canvas traps, each measured on a real film:

- **`shadowBlur` and shadow offsets are device pixels**, untouched by the transform —
  scale them by the camera zoom (and by the supersample when drawing offscreen).
- **Canvas has no `font-variant-numeric`.** Lay digits in fixed cells (`TN`) and
  place whatever sits beside them with the same measure (`TW`), or a counter jitters
  and an icon collides with the number it labels.
- **Type of about 160 to 256 device pixels is not the same twice.** Chrome draws it through an
  atlas of paths, and a few edge pixels then differ by one level with what was drawn before it:
  `seekcheck` fell to 97 dB on one large number (below 160 px and from 300 px up it is exact, at
  any zoom). For now the way round it is local to `year.html`: its `T()` draws type of that size on a
  canvas the CPU rasterizes (`willReadFrequently`) and lays it on the frame pixel for pixel. The
  engine's own text (`TYPE.draw`, the other templates' `T`) does not have it yet, an engine-wide
  fix being a follow-up: until then, copy that `T()` into a film whose numbers are that large, with
  what it draws through: `bigText()` and the `RULER`, `SLOW`, `slow` and `BOXES` declared beside it.
- **A word revealed through a clip must travel ≥ 1.3 em.** At 1.05 em the exiting
  word's descender stays inside the clip box — a stray "y" tail over the next scene.
- **True perspective needs WebGL.** Canvas 2D is affine only: draw each layer into an
  offscreen canvas (3× supersample), composite them as WebGL2 quads with clip-space
  `w` for perspective-correct mapping, mipmaps plus anisotropic filtering. An identity
  rig reproduces the flat frame, so switch between the 2D and GL paths only while
  something is moving.
- **A model is another thing**: a physical product as a 3D object, lit and turned, is drawn by
  three.js through `space.js`, not by these quads: §5b.
- **A lifted layer overhangs its base in projection.** Fade it at the scroll edges
  (a `destination-out` gradient on the offscreen layer), in proportion to the lift.
- **The cursor lives in world coordinates** (springs on x and y at different
  frequencies, so paths arc) and is drawn in screen space at a size ∝ zoom^0.35. A
  click target on a tilted plane is that point *projected at the click time*.
- **Watch the frame edges**: a camera that frames the hero can leave a 20 px sliver of
  some chrome along the top. Frame it fully in or fully out.

## Tooling notes

- `page.setContent()` cannot show `file://` images (about:blank origin): write the HTML
  to a file and `goto` it — `contact.mjs` does.
- **`fx.js` is a classic script, not a module**: Chrome refuses module scripts over
  `file://` (CORS, origin 'null'), and the page is opened from disk.
- Self-host the brand fonts (woff2 beside the page) and load every face before the first `seek`:
  `TYPE.load(family, faces, 'fonts/')` registers and awaits them all (a face left to load on first
  use draws that frame in the fallback). The kit's own fonts are in `template/fonts/`, each with its
  OFL licence, which travels with it.
- Times are separate arguments. Under zsh a variable holding `0 1.5 4` does not split,
  `render.mjs` receives one argument and writes a single `t00NaN.png`: use an array.
- ffmpeg 7+ removed `-vsync`; extract frames with `-fps_mode passthrough`.
