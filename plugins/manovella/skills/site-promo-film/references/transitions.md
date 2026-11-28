# Transitions

Read this before choosing the cuts of a film on a timeline (§2b), and before joining scenes that draw
no backdrop. README.md has the twenty-four in pictures.

- **Transitions** are part of the language, not decoration. FILM.TRANSITIONS lists the
  twenty-four, in four families:
  - *quiet* (the cut is not the point): `fade`, `dip`, `blur`, `wipe`;
  - *move* (the frame travels): `push` between siblings, `cover`, `split`, `stripes`, `snap` (a
    cut on the move: one scene leaves accelerating, the next lands decelerating, their speeds
    matched where they meet; fast, on the beat), `whip` (a whip pan, smeared along the move);
  - *depth* (toward the camera, or a surface turning): `zoom`, `window` (a card or a window
    opening into the next scene), `zoomblur` (a dive with the speed drawn in), `flip` (the
    other side: before and after), `cube` (the next face: platforms, plans), `page` (a page
    curling off: editorial, docs);
  - *reveal* (the next scene through a shape): `iris` from where the cursor clicked, a `portal`
    through a letter's counter (`iris` with `r0` and `zoom`), `shape` with the product's own
    mark, `frost` (a pane of glass), `sweep` (a line in the accent), `tiles` and `ripple` (both
    from where the cursor clicked), `halftone` (dots in the accent), `liquid` (one scene melts
    into the next, its front lit in the accent).
- **The shader kinds** (`FILM.GL_TRANSITIONS`: `whip`, `zoomblur`, `liquid`, `ripple`,
  `halftone`, `flip`, `cube`, `page`) share one WebGL2 context a page, made at the first frame
  that needs it: one of Chrome's sixteen (§7), whatever their number. Their frames cost about
  twice a 2D cut's (the same half second of `reel.html`, 48 subframes: 93 s with `cube`, 50 s
  with `push`) and nothing outside the cut. What `flip` and `cube` uncover is transparent: give
  the timeline an `under` (the backdrop) or the transition a `bg`, or it is black.
- **How the cuts hang together** (what the films made here keep to): two or three kinds a film, repeated, and one family carrying most of them;
  **one direction a film** (`from` the same side on every cut, unless a cut means "back");
  **depth is a sign** — a scene that leaves toward the camera is answered by one that arrives
  from further back (`zoom`, `zoomblur`), never by one that shrinks; and a cut **starts where
  something happened** (`at`: the click, the button, the letter), not at the centre by default.
- **`from` is a side, a rectangle or a scale, by kind** (`push`, `window`, `zoom`): a scene's
  `in` inherits the film's `trans`, and each kind ignores a `from` that is not its own type.
- **Scenes that draw no backdrop** (`transparent: true`, over the timeline's `under`) are joined
  with `fade`, `dip`, `push`, `frost`, `snap`, `tiles` or a shader kind. The others (`cover`,
  `zoom`, `iris`, `wipe`, `blur`, `split`, `shape`, `window`, `stripes`, `sweep`) lay one scene
  over the other and take the upper for opaque: what the lower still shows through it goes at
  once on the cut's last frame (up to 223 levels, measured: `studio/transcheck.mjs --sheer`).
