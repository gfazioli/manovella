# The Studio: running it, its settings, changing it

Read this when the Studio is run from an agent other than Claude Code, when a film uses the music
library or the settings file (a film made without the Studio too), and before changing the Studio
itself. SKILL.md's *Studio* section has when to open it and what its ending line means.

## Running it from an agent other than Claude Code

- In any other agent (Codex, Copilot CLI, Antigravity CLI, Gemini CLI…), always this way, even
  where your shell can keep a command running and read it later: a Studio held by your shell ends with your
  session or the command's time limit, while the user is still choosing. Add
  `--detach --agent codex` (or `copilot`, `agy`, `gemini`: the Studio then names you and shows your
  command). Run that command outside your
  sandbox (in Codex, with escalated permissions): the Studio writes its cache, listens on
  127.0.0.1 and starts its window, which a sandbox may forbid (it then says so and exits 1). It returns at once with `STUDIO <url>` and `STATE <file>`. Then run
  `node <this skill's dir>/studio/studio.mjs --wait <file> --for <seconds>`, a `--for` below
  your shell tool's command timeout (`--for 50` under a 60 s limit; 240 when not given), or
  the command's timeout set above it: it prints the ending line, or `WAITING`; run it again
  until it prints the ending. `--wait` needs no escalation. To close the Studio before that,
  end the `pid` the state file names (outside the sandbox too). Where nothing may run outside
  the sandbox, the Studio cannot open: use the guided mode (SKILL.md, *Guided mode*) instead.

## The window

- **The window** is the Studio's own app where this Mac has built it
  (`~/Applications/Manovella.app`, its name, version and icon in the Dock), else a Chrome app window; `MANOVELLA_WINDOW=chrome` keeps Chrome. Without either it opens the default
  browser; `--no-open` prints the URL instead, for a session whose screen is elsewhere.

## The music library and the settings file

- **The music library** is optional: a folder with the music of the user's films, kept wherever
  they like (a synced drive, a project folder). It is where `MANOVELLA_MUSIC` points for one run,
  else `musicLibrary` in `~/Library/Application Support/manovella/settings.json`
  (`~/.config/manovella/settings.json` off macOS; a leading `~` is expanded); `musicLibraryIgnore`
  in the same file lists folder names in it to skip, and `deliverToLibrary` (true or false, default
  false) says whether finished films go into it too. Nothing is auto-detected. An older file with
  `brandLibrary` and `brandLibraryIgnore` is read as `musicLibrary` and `musicLibraryIgnore` with
  `deliverToLibrary` on, what it did before, and is rewritten with the new keys at the first change
  made in the Studio's Settings. The same file takes `projectFolders` (where the
  Studio looks for products), `pictureFolders` (its backdrop pictures; unset: `~/Pictures`) and
  `workRoot` (where `<name>-work` and, unless the film is delivered into the library or the project
  has an instruction, `<name>/` go; unset: `~/Downloads`); the Studio's Settings window (the gear
  beside the logo, or ⌘, in `Manovella.app`) writes all of them, and `deliver.mjs` reads `workRoot`
  too. Nothing else in the code reads the library keys: for a film made without the Studio, this
  paragraph is the instruction for me.
  - The Studio offers every audio file (mp3, m4a, aac, wav, aiff, flac, ogg) at the library's top level
    and in each folder in it, directly or in that folder's `audio/` folder; dot-folders and the
    names in `musicLibraryIgnore` are skipped. A folder per brand is optional and groups its tracks;
    the folder named after the product is listed first ("this product's"). An optional notes file
    beside the tracks (`…notes.txt` or `.md`: one paragraph a track, starting with the track's file
    name: what it is, its mood, where it fits) says what each is for, and the Studio shows it.
  - Finished films: with `deliverToLibrary` on and a library set, `<library>/<Brand>/video/<name>/`
    (§8); otherwise where the project's own instructions keep finished media, else `<name>/` in the
    work root (`~/Downloads/<name>/` by default).
  - A new track that has been made (`references/brief.md`, `music`) is saved in the library, in the product's folder when
    the library keeps one per brand, with its paragraph in that folder's notes file, when a library
    exists; otherwise it just goes in the film's `src/audio/`. A folder in a file provider (Google
    Drive, iCloud Drive, Dropbox) may hold its files "dataless" until they are opened, so open or
    copy a file before measuring it. Files a library keeps are copied, never moved out of it.

## Changing the Studio

- **`studio/schema.json` is the wizard's single source**: fields, recipes, formats, looks, type
  sets, motion, picture options, a model's voices and the voice presets (a voice and its reading at
  once; a recipe names one by id, `voicePreset`). A new look, style, transition or format goes there as well, or the
  Studio does not offer it. `stage.html` is the stand-in product everything is previewed on (modes
  `stage`, `text`, `trans`, `tutorial`; `say=1` writes a voice-over's subtitles under the stage; `ui=` is
  what the product is in: the brief's `frame` when one is chosen, from that frame's `stage`
  (`window`, `macbook`, `imac`, `iphone`, `ipad`, `browser`, `terminal`, `bare`), else the shape of the first
  format chosen, from that format's `stage`: `terminal`, `none` for words alone, else a window. The
  stand-in is laid out again for each: an app on an iPhone, an app on an iPad lying down or upright, a
  page in a browser, and on the two that are touched a finger taps; `on=product` puts the camera on
  the product alone, for the device tiles). The
  templates' own demos take the user's colour from their hash (`#accent=5B5BF7&scheme=…`), and every
  preview asks fx.js for its WebGL backdrops at a share of the frame's pixels (`?gl=0.5`): WebKit
  copies a WebGL canvas through the CPU, 50 ms a 1080p frame. A film's URL has neither. After a change to the Studio, run `studio/selftest.mjs --shots <dir>`
  and look at the shots. After a change to a transition, or a new one, run `studio/transcheck.mjs`:
  every kind must start on the scene it leaves and end on the one it brings, to the pixel (it found
  a pop on the first frame of `cover` and of `frost`, which had shipped).
- **`studio/studio.json` is the Studio's identity**: name, id and **version**, shown beside its
  name in the sidebar and in the window app's About. Its version is Manovella's, the same number as
  the plugin's `.claude-plugin/plugin.json` and the marketplace entry (the selftest checks they
  agree): bump all three with every change, patch for a fix, minor for a feature. The app is built
  from it and `icon-1024.png` by `<this skill's dir>/studio/window/build.sh <this skill's
  dir>/studio`, once per Mac and again after a change to the kit or to `studio.json` (the bundle is not in git; the
  kit's README has the traps). The page then runs in WebKit, not Chrome: look at a change in the
  app's window too.
- **`studio/about.json` is the Studio's About**: the links, the sponsors (a new one is a GitHub
  login added to `sponsors`) and the maker's other apps, with their icons in `studio/about/`. The sidebar's logo opens it, and
  so does the app menu's About item (`"pageItems"` in `studio.json`: the kit sends the page
  `studio:menu` with the item's id). The Studio is dark only
  (`"appearance": "dark"`: the window too).
