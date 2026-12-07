# Looks

Read this at §4, before the look is chosen: its first section is the step itself. Then, before
tuning a preset or writing a look of your own, for a picture as the backdrop, and when a gradient
bands or a film with grain comes out heavy. README.md has the presets in pictures.

## Choosing the look

`fx.js` draws everything behind the product and the finish over it, as pure functions of
`t` and the camera, so stills, loop and render keep their guarantees. The page names its
look in one line — `FX.look({ preset, palette: C, …overrides })` — and the settings are
documented at the top of `fx.js`.

Twenty-three presets and `photo` (a picture you may publish): `plain`, `paper`, `dots` (the
templates' default), `grid`, `aura`, `spotlight`, `night`, `studio`, `mesh`, `meshdark`, `silk`,
`lava`, `aurora`, `sunrise`, `halo`, `caustics`, `topo`, `halftone`, `clouds`, `lines`, `dunes`,
`floor`, `ember`. Below: what each preset is, the fields and their periods, a picture an image
model makes, a backdrop per chapter (`FX.sequence`), parallax, `keys`, the effects
(`LOOK.glass()`, `LOOK.ripple()`, `FX.focus()`), and what was measured.

- **What the measurements left as rules** (their numbers are below, *Measured while building it*): a preset
  with a gradient keeps its `dither`, which is what stops the encoder banding it; moving `grain` is
  a choice made knowing its price in megabytes, seeded per frame, never per subframe; a
  `ctx.filter` blur is scaled by the zoom by hand (`glass` does it); glass belongs to the flat
  parts of the film, not inside an offscreen 3D layer; and **a scratch canvas is made once, at its
  final size**: a frame that depends on what was drawn before it is not a function of `t`, and
  `seekcheck` fails it.

## The presets

| Preset | What it is |
| --- | --- |
| `plain` | the brand canvas, flat |
| `paper` | canvas, a fine paper texture, a soft vignette: editorial |
| `dots` | a dot matrix on the UI's plane (the templates' default) |
| `grid` | a fine grid behind the UI, parallax, fading out: technical |
| `aura` | the brand colours as soft light, drifting |
| `spotlight` | a light studio: one pool of light behind the subject |
| `night` | dark, the brand colours glowing |
| `studio` | dark, one soft light, a deep vignette: cinematic |
| `mesh` | a mesh gradient of pale brand tints, drifting: airy, light |
| `meshdark` | a deep mesh of the brand colours: rich, dark |
| `silk` | a slow flowing field of brand tints with a lustre: satin, not smoke |
| `lava` | dark, large soft blobs of colour orbiting slowly |
| `aurora` | dark, curtains of light rising from a wandering edge |
| `sunrise` | a pastel dawn in several stops, warm light low |
| `halo` | light, a faint sheen swaying around the subject |
| `caustics` | light, the network sunlight draws on a pool floor, in the brand tint |
| `topo` | light, the contour lines of a slowly shifting terrain: technical, quiet |
| `halftone` | light, a halftone screen whose dots swell toward a soft light: editorial |
| `clouds` | light, a soft sky with clouds drifting across: airy |
| `lines` | light, fine parallel lines at an angle, in parallax: Swiss |
| `dunes` | light, layered ridges in the brand tints, swaying, in depth |
| `floor` | dark, a stage: a floor grid in perspective and a glow on the horizon |
| `ember` | dark and warm, a low glow and a grainy texture: filmic |
| `photo` | a picture you may publish, cover-fit: `blur`, `tint`, `duotone`, a Ken Burns `drift` (the Studio's pictures, or one an image model makes: below) |

## Fields

Most of them are **fields**, `base: { kind, … }` in the header of `fx.js`: `mesh`, `flow`,
`blobs`, `aurora`, `caustics`, `topo`, `halftone` and `clouds` are computed in WebGL (one context
per look, made once; Chrome allows 16 a page, and `render.mjs` fails a capture whose page lost one), mixed in OKLab and dithered in the shader before
the 8-bit write; `linear`, `radial` and `conic` are 2D gradients of many stops, pre-sampled so the
ramp is mixed in OKLab too, and `dunes` is drawn in 2D, a layer per ridge. Their
motion has a `period` in seconds, a whole number of cycles over the film: a 60 s film moves at
the speed of an 8 s one (0.82–1.01x, measured), never faster.

## Using them

- **A colour scheme from one hex**: `FX.palette('#5B5BF7', { scheme: 'triad', tone: 'dark' })`
  gives the roles every preset reads (canvas, ink, dim, accent, a, b, c, pale, deep), in
  OKLCH, inside the sRGB gamut. For a product with one brand colour and nothing else.
- **A picture nobody has** (a room, a desk, a scene for the product to sit in): an image model
  makes it. For example Codex's built-in image generation runs unattended, on the ChatGPT plan's
  quota, with no API key; any other image model does as well. With Codex, run
  `codex exec --ephemeral --skip-git-repo-check -c model_reasoning_effort="high" -s workspace-write -C <dir> [-i ref.png …] - < prompt.txt`,
  detached. In the prompt, ask for the built-in `image_gen`, exactly one image, no text or logos,
  the native size kept, and a copy in the working directory. The service never reports which model
  it served. A 16:9 frame came out at 1672×941, a square at 1254×1254, in 45–80 s; the original
  also stays under `~/.codex/generated_images/`. `-i` takes style references, or an edit base
  ("every element where it is, change only the light"). Upscale it if the film needs more pixels.
  Put the picture in `~/Pictures` (or a picture folder the user has added in Settings), where the Studio's pictures list it, with its prompt beside it
  as the making-of record, and say in the delivery notes that the scene is AI-made. Animated GIF
  output needs Codex 0.168 or later with `-c features.image_generation_animation=true`. SVG,
  markup, `complexity` and the choice between Flare and Sunburst are API-only.
- **A backdrop per chapter**: `FX.sequence([[0, lookA], [24, lookB], …], { fade: 0.8 })` is used
  like one look and cross-fades between them. Or give each timeline scene its own look, as
  `reel.html` does: then the transition carries the change.
- **Choose on a sheet, not in words.** Twenty-three presets now; the sheet is still one command,
  and the Studio shows them moving.
  `dots` is the template's default, and a film that never looks at the sheet ends up on it.
- **Render the sheet from a real frame.** `node render.mjs looks looks 3.5` renders that
  frame once per preset (through `#look=` in the URL), and `node contact.mjs looks
  looks.png 4` lays them out. Use a frame with the UI, a headline and some empty backdrop.
  Then tune the chosen preset with overrides; its colours come from the palette's roles.
- **Two or three left: compare them on one sheet**, over the whole film, not one frame.
  `PAGE='promo.html#look=aura' node render.mjs sheet sheet-aura`, the same for each candidate,
  then `node contact.mjs --compare aura=sheet-aura meshdark=sheet-meshdark looks-ab.png`: a
  column per look (the label is any word), a row per moment. Rows pair stills by name, that is by
  time: two takes of a scene compare the same way when they share their times (`render.mjs
  stills <dir> t…` at fixed times gives them).
- **Depth is the parallax.** Each backdrop layer follows the camera by a factor k — 0
  painted on the frame, 1 on the UI's plane — seeing it at (x·k, y·k, z^k): lights ≈ 0.1,
  a spot 0.2, a grid 0.5, dots 1. A camera move then reads as depth without any 3D.
- **A chapter can own a colour**: `keys` recolours the lights on the beat (mixed in OKLab;
  sRGB mixing goes through grey). The last key must bring the first colours back, or
  `FX.look` refuses to load.
- **A dark tone flips the ink** for text on the backdrop (`LOOK.ink`, `LOOK.dim`) and gives
  dark surfaces a hairline (`LOOK.edge`), without which they sink into it. UI text keeps
  its own colours.
- **Effects that lean on the backdrop**: `LOOK.glass()` for a frosted surface — a menu, a
  popover, a sheet: what is behind shows through, blurred and saturated; `LOOK.ripple()`
  for a click, a ring from the cursor's tip (`clicks: 'none'` drops it); `FX.focus()` for
  a word that arrives by pulling focus.

## Measured while building it

- **Noise is what stops the encoder banding a gradient.** A dark ramp that Chrome itself
  dithers (22 px flat runs) comes out of x264 with 51 px runs; σ 1.5 of static dither
  brings them to 7, σ 2 to 5. So every preset with a gradient in it (lights, a spot, a
  vignette) carries a `dither` of 1.5–2.
- **Moving grain is the most expensive thing a film can contain; static noise is nearly
  free.** The encoder stores a static pattern once and references it. On a 640×360 test, a
  second of grey carrying σ 3 was 1.94 MB as moving grain and 91 KB as dither. The 8 s demo
  in `aura` came to 99.7 MB with σ 2.5 of moving grain under the UI (115.7 MB over
  everything), 4.6 MB with the preset's dither, 1.9 MB with no noise. So the presets
  dither, and `grain` is a choice made for a filmic look, knowing its price; `grainEvery:
  2–3` takes 17–37 % off it at σ 3.
- **Grain is seeded per frame, never per subframe.** Per subframe, the 16-subframe blend
  and x264 took σ 3 down to 0.12 — a flat frame. Per frame it came out at 2.97.
- **`ctx.filter` blur ignores the transform**, like `shadowBlur`: blur(2px) spread 9 px
  under scale 1 and under scale 4. Scale it by the zoom yourself; `glass` does.
- **A click lands on a cursor that has arrived, under a camera that has.** Clicked 0.5 s into
  a move, the cursor was still 51–57 px short and kept gliding, and the ripple was left behind
  it. Both templates check it on load and print the beat that lands short; `clickcheck.mjs`
  measures the camera too, and the press (release-film §3b): the templates now give each move
  about two seconds on slower springs (f 0.85 / 0.75) and pass it.
- **An eased drift is only asymptotically still**: the last frame's start differed from
  frame 0 by a handful of pixels, one level each (PSNR 103, not inf). The lights now hold
  still for half a second either side of the loop point.
- **Glass sees only the main canvas.** Inside an offscreen 3D layer there is nothing
  beneath it yet, so a glass surface belongs to the flat parts of the film.
- **A scratch canvas is made once, at its final size.** The glass's, first grown to the menu
  bar's size and then to the menu's, blurred that first frame differently from every later
  one (PSNR 77.7 between two seeks of the same t). A frame that depends on what was drawn
  before it is not a function of t: it breaks the loop check and makes stills disagree with
  the video.
