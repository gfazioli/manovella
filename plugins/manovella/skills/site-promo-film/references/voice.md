# A voice: tutorials and films that speak

Read this before a film gets a voice-over (§2b, *Tutorials* and *A film that speaks*): which voice
for which language, the voice models and their setup, takes and seeds, word times, the mix with
music, subtitles and sound effects. Music alone and the beat are `references/music.md`.

## Tutorials: a film that is told

A tutorial (`kind: 'tutorial'`, the Studio's Tutorial recipe) is one real task from start to finish,
with a voice and subtitles, as long as its story takes. It is told before it is drawn, and **the
voice sets the clock**.

**Which voice is settled for a film in English**: a voice
model, Chatterbox for a tutorial and Orpheus "leah" for a promo that speaks (step 2). **For a film in
Italian**: Qwen3's `vivian` (`"mlx": { "model": "qwen3" }` and the story's `"lang": "it-IT"`), heard first on
one passage against Kokoro's `if_sara`, Chatterbox's multilingual model and Mistral's Voxtral (Kokoro came
last), with one `"direction"` for the whole story, kept to pace and mood (below). Off an Apple Silicon
Mac Qwen3 does not run: on Linux and Windows Kokoro's `if_sara` (`"mlx": { "model": "kokoro", "voice": "if_sara" }`), on an
Intel Mac (no voice model runs there) a Mac voice in Italian or recordings. A Mac voice
(`voice: 'mac'`) is for any other language the models were not tried in, or for the user who asks for one
in words: for an English film, never propose one and never name one to download.

1. **The story is the storyboard.** Write `story.json` from the brief's `task` and the product's
   own strings: a step for each thing the viewer does, one sentence each (12-20 words: a voice says
   160 to 190 a minute), `chapter` on the step where a new part begins, `hold` where the picture needs
   a moment after the sentence, `silence` for a step nobody speaks over. Show it to the user as
   sentences and wait: a line rewritten now costs nothing, after the render it costs the render.
2. **`node narrate.mjs story.json`** (the brief's `voice: 'mac'`; a model's voice is the next
   paragraph) says each sentence (`say`, with the brief's `voiceName` and
   `rate`; the same sentence gives the same file to the byte, so a re-run changes nothing), measures
   it, and writes `narration.wav`, `narration.js`, `captions.srt` and `captions.vtt`. With
   `voice: 'mine'`, the user records one file a step, named as `narrate.mjs` names them, and
   `--from <dir>` takes those instead. It lists every subtitle shown for under a second or read
   faster than 20 characters a second: shorten that sentence.
   **A voice model** (`voice: 'model'`, the Tutorial recipe's default: `say`'s best
   voice is fluent and still a machine, so four models were chosen by ear). The story carries
   `"mlx": { "model": "chatterbox", "tempo": 0.88, "level": -18, "seed": 1000 }` (the brief's
   `voice.model`, `voice.tempo` and, when not `warm`, `voice.tone`; `"orpheus"` speaks as
   `voice.speaker`, "leah" unless another is named; `"kokoro"` likewise, "af_heart" unless it is "af_bella", "am_michael" or "if_sara"; `"qwen3"` likewise, "vivian" unless it is another of its nine ("serena" and "ryan" were heard in Italian too); the brief's `voice.human` is the story's
   `"human"`) and is told with **`node
   voice.mjs story.json`** instead: it says each step with the model, paces and levels it, and calls
   `narrate.mjs` itself, which stops (exit 3) on such a story when run alone. Chatterbox, even and
   calm, is a lesson's voice; Orpheus "leah", warmer, a promo's (`--recordings` leaves the lines as
   files for a film that lays them on beats of its own). Chatterbox and Orpheus were chosen in US English
   and tried in no other language; Kokoro (330 MB, quick, no tone: it has no temperature) was heard in US
   English (`af_heart`, `af_bella`, `am_michael`) and Italian (`if_sara`): in any other language, `mac` or `mine`.
   `--setup kokoro` installs the packages it needs (about 160 MB); a Python made before it lacks them.
   Qwen3 (4.5 GB, Apache 2.0, MLX only) was heard in Italian (`vivian`, `serena`, `ryan`) and speaks ten
   languages, told by the story's `"lang"` (`"it-IT"`; none: it guesses from the text). It has no tone:
   **`"direction"`** in `"mlx"` says, in English words, how the story is read ("Amused, dry irony,
   unhurried"), and a step's own replaces it for that line. **Keep a direction to pace and mood**:
   one that acts or imitates moves the voice far enough to sound like another speaker. Measured on
   a 5:20 film in Italian (33 lines, `serena`), lines directed "Comic timing, savouring the
   revenge", "gently mocking the pompous host", "theatrical", "like a self-important host" and
   "tender" sat +37 %, +28 %, +18 %, +15 % and −21 % off the film's median pitch (231 Hz), and
   were heard as another voice. So one narrator gets one direction in `"mlx"`, and a step's own is
   heard against its neighbours. A direction is part of the take: another one says the line again.
   **`"design"`** in `"mlx"` describes the voice instead of naming one ("A warm Italian female narrator
   in her forties, clear and soft, gently ironic"; `--setup qwen3-design`, another 4.5 GB): the voice
   is made again from the words at every line, so a long story is heard through before it is kept.
   Two things heard in Italian: a year in digits came out as another year, so a number is written in
   words in `say` (`voice.mjs` says so of every line with digits) and in digits in `caption`; and a
   sound a voice runs together is parted with an ellipsis (`s… ciàvo` came out *s-ciàvo* from `vivian`).
   - The model's text is plain: pauses are punctuation (`[[slnc …]]` is taken out), and a name it
     would misread is written as it is said in `say` and as it is spelled in `caption`.
   - **A take is a seed**: the same model, voice, words and seed give the same audio on the same Mac
     and versions; another seed reads the line another way. I cannot hear. `--audition 3` says
     three takes a step into `voice-mlx/audition` and prints their lengths: I take the median, write
     its `seed` on the step, say that this is how it was picked, and hand over the draft to be
     listened to (names above all); the user who wants to choose by ear listens to that folder. A take the
     user has heard is never said again at another seed without their ear.
   - **Off an Apple Silicon Mac** (Linux, Windows; an Intel Mac has no PyTorch build: `say` or recordings there) the models run on PyTorch
     (`voice-torch.py`), from a Python 3.12 (`uv python install 3.12` where the system's is
     newer). Kokoro ("af_heart" in English, "if_sara" in Italian) runs on the CPU: `node voice.mjs
     --setup kokoro` (about 1.3 GB). Chatterbox and Orpheus want an NVIDIA GPU: `--setup chatterbox
     orpheus` (about 4 and 6.6 GB of weights; Orpheus wants 7 GB of a GPU's memory or 13 GB of RAM; on
     a CPU a line takes tens of seconds to minutes: say so before choosing them there). A take said through PyTorch is the same voice and words as on
     MLX, not the same file. Copy `voice.mjs` with `voice-mlx.py`, `voice-torch.py` and the
     `voice-constraints*.txt` beside it, or run `--setup` from the skill's own `scripts/`.
   - **The Python and the models are per Mac.** When `voice.mjs` stops for lack of them (exit 3),
     say in one line what is about to be downloaded (a 600 MB Python environment in
     `~/.local/share/film-voice`, and 3 to 3.5 GB a model from Hugging Face, once) and run `node
     voice.mjs --setup <model>`: these are the voices the skill promises. Never tell the
     story with `say` to get past it. `--setup` ends by saying whether this Mac says the probe line
     as the take recorded in `voice.mjs`: pass on "NOT the take" in those words, because a film
     approved on another machine then needs its recordings brought over (its `voice-mlx` folder), or new
     takes heard.
   **The Mac's voice is per Mac too.** A Premium or Enhanced voice is a download on each Mac (System Settings,
   Accessibility, Read & Speak, which older macOS calls Spoken Content, System voice, Manage Voices;
   give the user the names as macOS shows them in their own language), and `say -v` with a voice that is
   not there does not fail: it speaks with the default one. `narrate.mjs` stops instead (exit 3) and
   names the voice to download: pass that on to the user in those words, never tell the story with
   another voice to get past it. When the brief's `voice.quality` is `compact`, say once, before the
   story, what would sound better: in English a voice model (above), in another language a voice
   marked Premium, and where it is downloaded; it is their call. The pace `narrate.mjs` prints is the real one
   (`rate` 175 is 185 words a minute with Samantha, 211 with Tara): a lesson wants 150 to 170, so
   lower `rate` (the Studio's Calm is 130) or write pauses into the sentence, `[[slnc 280]]`, which
   the subtitles leave out.
3. **The page follows it**: `<script src="narration.js">`, then
   `FILM.narrated(NARRATION, (step, i) => ({ draw(g, lt) { … } }))` gives `FILM.timeline` one scene a
   step, each beginning a moment before its sentence (`step.at` is when the voice starts, in the
   scene's own seconds) and exactly as long as the voice takes; chapters come from the steps. An
   action lands on the word that names it: time it from `step.at`, or, with the words' own times,
   `step.word('menu')` (below). Never give a scene a length by hand.
   **Word times** (optional): `node words.mjs story.json`, after `voice.mjs` or `narrate.mjs`, has
   Whisper (base) hear each recording, matches what it heard to the step's sentence letter by
   letter and writes `words: [{ w, t, end }]` beside each step's `t` in `narration.js` (it runs
   `narrate.mjs` again). `FILM.word(NARRATION, 'open', 'menu')` is the film second that word starts
   (a word said twice takes a fourth argument, counted from 0: `FILM.word(NARRATION, 'open', 'menu', 1)` is the second "menu"; a number in place of the word is its index in the sentence), and in
   `FILM.narrated`'s `make(step)` `step.word('menu')` is the same second in the scene's own time,
   as `step.at` is the sentence's. Measured on Kokoro's own word times (English, 41 words): the
   start is within a median 30 ms, 60 ms at the 90th percentile, 127 ms at the worst; read the
   ends as looser (median 32 ms, 260 ms at the 90th: a word before a pause keeps part of it).
   The model is a download: `voice.mjs --setup words` (150 MB through MLX, 290 MB through PyTorch).
   It says when under 80 % of a sentence's letters were heard: the recording is not the sentence.
   **A walkthrough of one surface is one world, not a scene a step.** When every step happens in the
   same window (a product's kit page: a camera, a cursor, a list that changes), cutting between
   scenes of the same picture gains nothing and breaks the cursor's path. Keep the page's single
   `seek`, and give it no time of its own: `const at = (id, dt = 0) => STEP[id].t + dt` over
   `NARRATION.steps`, and every click, key and camera move is `at('<step>', seconds into its
   sentence)`; `PROMO_META.duration` is `NARRATION.duration`, the chapters and a checkpoint a step
   come from the steps, `FILM.captions` is drawn last. Made this way from a release film's page
   (a tutorial made from a release film's page): the beats the lesson does not have became `NEVER`, the changes
   the app already has `DONE`, and four blocks marked THE LESSON (the times, the camera, the keys,
   the cursor) are all the next tutorial rewrites. `clickcheck.mjs` holds as for a release film.
4. **Subtitles**: `captions: 'file'`, the default, or `'both'` → the `.srt` and `.vtt` are
   delivered beside the film, and the `.srt` goes into the mp4 as a track the player can turn on:
   `ffmpeg -i film.mp4 -i captions.srt -map 0 -map 1 -c copy -c:s mov_text -metadata:s:s:0
   language=<the voice's> out.mp4`. Files are the default because burned-in subtitles never turn
   off and, on YouTube or a YouTube embed, double the player's own; files are shown on request,
   and a translation is one more pair, `<name>.<lang>.srt` and `.vtt`. `'burned'` or `'both'`, only
   when asked, for a platform watched muted (Instagram, TikTok) → `over: (g, t) => FILM.captions(g,
   t, NARRATION.cues)` on the timeline, in the brief's text face; a film that goes to YouTube too
   gets that cut as a version of its own.
5. **Render** with `AUDIO=narration.wav AUDIO_LUFS=-16` (speech sits a little under music's -14);
   the beat check says the track has no beat, which is right. Music under a voice is mixed in
   before, by `mix.mjs` (*A film that speaks*, step 4), as far under as the brief's `musicMix`
   says: ask before adding music the brief did not ask for.
6. **What it costs**: a render is about 29× the film's length at 1080p60, so tutorials are 30 fps
   (the recipe's default, half the time) and get a `PREVIEW=1` draft of the whole first: a
   five-minute tutorial is over an hour at full quality. The voices that ship with macOS are compact
   (22 kHz); when the user has downloaded an Enhanced or Premium one it is first in the Studio's
   list, which says under it what that Mac still lacks.

## A film that speaks: a voice-over on any film

A promo, a film in chapters or a release film may speak, from the brief's `voice`: the voice, its
tone, its speed and how human it sounds are the user's choice. It is told as a tutorial is (above), with what a film that is not a lesson changes:

1. **The lines**: the brief's `voice.script`, or mine from the product's own claim and strings: a
   line a scene, 8 to 14 words, few of them (a 15 s promo says two or three). Shown to the user as
   sentences, and waited on, as a tutorial's story is.
2. **The story** is `story.json` with a step a line, the brief's `voice.human` as `"human"` and, for
   a model, `"mlx": { "model", "voice": <speaker>, "tone", "tempo", "seed": 1000 }`. With
   `expressive` I may write one sound where a line invites it (`[chuckle]` on a light line, `[sigh]`
   on a relief; one line in four at the most, never on the claim): `voice.mjs` gives each model its
   own spelling and leaves out one it cannot make, saying so; the subtitles never show one. A
   person hears the draft before anything renders, as for a tutorial: a tone or a sound is judged by
   ear, and I cannot hear.
3. **The clock**: `duration: 0` is a film as long as its voice: `voice.mjs story.json` (or
   `narrate.mjs`), then `FILM.narrated`, as a tutorial. A fixed length (a 15 s loop) keeps its beat
   grid: `voice.mjs story.json --recordings`, then `narrate.mjs story.json --from voice-mlx` with
   `lead` and each step's `hold` set so each line starts on its scene's first beat (it prints when
   each starts: read them against the grid). A line longer than its scene is a shorter line, never a
   faster voice; a loop that speaks ends its last line a beat before the loop point.
4. **The mix**: with music, `node mix.mjs --voice narration.wav --music src/audio/<track> --at
   <musicBeats.at> --under <musicMix.under> --lift <musicMix.lift> [--length <the film's s>] --out
   mix.wav`, then `AUDIO=mix.wav AUDIO_AT=0 AUDIO_LUFS=-16`: the music starts on its first bar with
   the film, so the beat check still holds. It prints how far under the voice the music came out,
   measured on the mix: say it. Without music, `AUDIO=narration.wav AUDIO_LUFS=-16`.
5. **The subtitles**: as a tutorial's (step 4 above), from `voice.captions`.
6. **Sound effects** (optional, off unless the user asks): `node sfx.mjs <page> --out sfx.wav` lays a
   synthesised click on each of the page's `CLICKS`, a breath on each timeline cut and a tick on
   each typed letter (a page that types declares `const SFX = { typing: [{ t0, text, cps, seed }] }`,
   the arguments it gives `FILM.typed`), each one frame after its picture event, deterministic and
   quiet (peaks -18, -24 and -28 dBFS). It prints each event with its sample. With a voice and
   music add `--sfx sfx.wav` to the `mix.mjs` call of step 4; alone, `AUDIO=sfx.wav
   AUDIO_NORM=0`. I cannot hear them: the user does, before they are kept.
