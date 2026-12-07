# Asking, and the storyboards in numbers

Read this at §0, before the first question: what to ask in one message, each with its default;
then how the brief is said back and every storyboard written, in numbers, with the DONE table of
what makes each check pass, and a storyboard's rows. The sections it names (§0 to §8) are
SKILL.md's.

## The questions

Ask all of these in one message, each with its default, and **wait**:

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

## The brief and the storyboards, in numbers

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
