# Delivery

Read this at §8, before the first delivery of a film: its first section is the step itself. Then
for a film that goes to X (`--for x`: every limit, and what is repaired) or to YouTube
(`<name>-youtube.txt`: its three sections and how each is counted), and before `trash` (what
counts as safe).

## Delivering a film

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
loop's title card), then deliver them, renaming as they go (the command is SKILL.md §8's).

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

## Why two folders

A film that ends as one folder holding the masters beside the drafts, stills, contact sheets and
`src/` with its `node_modules` (641 MB for three films) cannot be moved without the scaffolding or
cleaned up without losing the film. So there are two folders:

## What `deliver.mjs` does

- It **copies** (an APFS clone, so no extra space) and never overwrites: a name already delivered
  with other content is refused, so a new cut is `-v2`, a new name. A draft (`draft`, `preview`,
  `wip` in the name) is refused, and so is a delivery folder inside the work folder, which would go
  to the Trash with it. Everything is checked before anything is copied.
- **Videos** are probed and printed: size, fps, duration, frames, codec, colour tags, with a warning
  for frames ≠ fps × duration or tags that are not BT.709. A video with chapters gets
  `<name>-chapters.txt` beside it, the list a YouTube description wants.
- **Subtitles** (`.srt`, `.vtt`) and other text files (`.txt`) are copied byte for byte, no optimising and
  no probing; name them like the film, a translation with its language (`<name>.srt`, `<name>.fr.vtt`).
- **Covers** go through ImageOptim when `/Applications/ImageOptim.app` is installed (an optional
  step: without it the copy is delivered as rendered): the delivered copy is
  optimised, the work folder's stays as rendered, and each pair is compared: same size, SSIM
  printed, a warning under 0.995 and over 2 MB (YouTube's limit for a thumbnail). Measured on a
  real release film's posters: 1.0 MB → 0.13 MB at SSIM 0.9995. Look at a cover on a gradient
  look anyway.
- It records what it delivered in `<name>-work/.delivered.json`: a second run skips what is there,
  and `trash` knows which renders left.

## A platform's limits: `--for x`

- **A platform's limits** (`--for x`, and `node deliver.mjs check <file> --for x` for a file not
  delivered yet): each limit is measured on the finished file and printed with its number, and one
  not met stops the delivery with nothing copied, naming what would meet it. A video already
  delivered earlier is checked as it is there, never skipped. `--for x` is X's ordinary upload (the
  compose box and the apps) at the limits of an account without a paid plan, as help.x.com/en/using-x/x-videos
  lists them (read 2026-11-28): 32x32 to 1920x1200 (1200x1900 upright), 1:2.39 to 2.39:1, **40 fps
  at most**, 25 Mbps, 140 s, 512 MB; plus H.264 High, `yuv420p`, AAC, faststart, -14 LUFS (within
  1) and a true peak at or under -2 dBTP, which X's page does not list: the delivery practice this kit holds a video to. Media Studio is another method
  (8 GB, 1920x1080, 60 fps) and is not covered. A render is 60 fps by default, so a 60 fps film
  cannot be posted as it is. What fails on frame rate, loudness or true peak alone is fixed on the
  delivered copy (or `check <file> --for x --fix <out>`): the frame rate written at 30 fps (every
  other frame), the audio re-encoded through a two-pass loudnorm aimed at -14 LUFS and -3 dBTP
  (AAC raises the peak: a render aimed at -1.5 measured -1.8), every other stream (subtitles,
  chapters) carried over, the video otherwise copied. The copy is measured against every limit and
  that decides, and it is moved into place only once it passes. What Manovella never makes is refused by name, not repaired: more than one audio stream, non-square pixels, colour not tagged BT.709 on a frame-rate repair, data or extra video streams. The render's own file is never touched, and a repaired copy is recorded as one: `trash` does not take it as the render's safe copy (it lists that master as lost, for `--discard`, until the render is also delivered as it is). The frame rate is the highest rate the file is presented at, from its packet timestamps, so a variable-rate file is held to 40 too. A resolution, shape, bitrate, length or
  size over the limit takes a new render (`SCALE=`, a range). X GIF: at most 15 MB, 1280x1080,
  350 frames and 300 million pixels in all (`GIF_W`, `GIF_FPS`, `FROM`/`TO` bring one under); a
  GIF is what the file holds, not its extension. The targets are a table in `deliver.mjs`
  (`TARGETS`): another platform is one more entry.

## A film that goes to YouTube

- **A film that goes to YouTube also gets `<name>-youtube.txt`** beside it, written by hand after
  the delivery, so the title and description are ready to paste. Three sections, each with its
  count, in the film's language:
  - **Title**, ≤ 100 characters.
  - **Description**, ≤ 5,000: what the product is in one or two sentences taken from its site, then
    the chapter list from `<name>-chapters.txt` when there is one, then the links. Chapters show only
    with the first at 0:00, at least three, each at least 10 s long (YouTube Help, *Video chapters*):
    the description IS where they go, there is no other field.
  - **Tags**, one comma-separated line, pasted as is into Studio's Tags field: the product's name and
    its spellings (`Acme App`, `acmeapp`), the platform, the stack, what the film shows; no
    duplicates. ≤ 500 characters counted as YouTube counts them (Data API, `snippet.tags`): the commas
    count, and a tag with a space counts two more for its implied quotes. YouTube says tags play a
    minimal role in discovery, so keep them few and true rather than many.
  - No `<` or `>` anywhere: YouTube refuses them as invalid characters.
- **A film that speaks goes up with its subtitles as files**: `<name>.srt` in YouTube Studio's
  *Subtitles* (upload a file, with timing), and one more file a language (`<name>.<lang>.srt`). The
  picture carries none: burned-in subtitles never turn off and double the player's own.

## The work folder to the Trash

- It takes only a folder in the work root (`~/Downloads` unless `workRoot` says otherwise) whose name ends in `-work` and that holds a film's source:
  a delivery folder is refused by construction. A film begun before the work root changed is
  judged against the root it is in: `--root <that folder>`.
- **Every source file must be safe**: its content reachable from a remote branch of the kit's
  repository, at any path and in any commit, so a kit edited after the film, or reorganised,
  still counts. Source is code wherever it sits, and every other file in the page's own folder: a
  picture, a font or a track the page uses exists nowhere else either. A file the kit's
  `.gitignore` ignores is generated and skipped, so a kit says there what it can make again
  (frames, assets a tool writes); what the tools write to be looked at (folders named `stills*`,
  `sheet*`, `looks*`, `poster*`, `drafts*`, and `contact*.png`, `sheet*.png`, `looks*.png`) is skipped too. Every render that
  is not a draft must have been delivered, and its delivered copy must still be in place with the
  bytes it left with: a copy deleted or replaced later no longer counts. A loose file at the top
  of the folder (a poster, notes, a track) must have been delivered as well. What fails is listed,
  with why (not in the kit, differs, not committed, not pushed, delivered copy gone, kept
  nowhere), and refused.
- **The folders beside the source are not judged**: `trash` prints each with its file count and
  size (`beside the source, not checked: codex/ 2 files, 8.1 MB · stills/ 40 files, 31.0 MB`).
  Read that line to the user before the folder goes: a generated picture's original or a recording kept there
  is in no kit.
- Measured on two real kits: one work folder had 15 of 17 source files in its kit, one generated
  file skipped, and one data file kept nowhere else; the other had its final page only in the
  kit's history (edited after the film) and five older versions nowhere. That list is the user's
  decision: show it, and pass `--discard` only on their word. Committing the kit first is the
  answer for a product that gets a film at every release; a public repository keeps no kit
  unless the user says so (release-film §5).
- Old folders from before the split: deliver their finished files first, then rename the folder
  `<name>-work`, then `trash`. The move is `/usr/bin/trash`: the folder can still be taken back
  out of the Trash.
- Ask before running it for real. A background job never throws a work folder away on its own.
