# Stills, the checks and the reviewer

Read this (§6, §6b) before the first still: the stills and the contact sheet, what to look for,
the checks, and the review by someone who did not build the film, with its commands and its
prompt word for word. The sections it names (§0 to §8) are SKILL.md's.

## Stills before the render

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
planned move there, and no blank stretch: half a second or more between two scenes with only the backdrop
on stage, which a viewer takes for dead air. One meant as a breath goes in `PROMO_META.blanks`). The stills `sheet` takes include the busiest frame between each two checkpoints
(`MOTION=0` leaves them out): look at those first, a crossing happens there. For a vertical cut look
at it as a phone does: `node contact.mjs sheet sheet-phone.png --phone`. Fix and re-render, then have it reviewed (§6b). Then show the user the contact
sheet with one line per scene — and the looks sheet (§4) while the look is still
open — and **wait for a go** before the full render. Review material stays in the work
folder, already in `~/Downloads`: end with its `open` command, never a copy in the delivery.
Scratch files too (a probe's output, a list, a test still): in the work folder, never in `/tmp`.

## The reviewer is not the builder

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
