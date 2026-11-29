# Music and the beat

Read this (§7) before a film gets a track: what `AUDIO=` does to it, and how the page is put on its
beat. A voice, alone or over music, is `references/voice.md`.

- **Music**: `AUDIO=track.mp3 AUDIO_AT=12.4 node render.mjs video …` muxes the track from
  12.4 s in (AAC 192k, 48 kHz), faded out over the last 0.6 s (a loop rendered whole only over 3 ms at
  each end, so its sound goes round without a hole), and brings it to -14 LUFS: two-pass
  loudnorm on the stretch the film uses and nothing after it, one gain for the whole of it (linear)
  as long as that leaves the true peak at or under -1.5 dBTP, raised by 12 dB at most. When one gain
  would pass the peak, the log says so before the render: loudnorm then rides the level, which
  changes the dynamics (a voice with high peaks; lower `AUDIO_LUFS`, or limit the track first, to
  keep one gain). Under 3 s of sound loudnorm cannot ride anything: such a range gets the one gain
  the peak allows and stays under the target, which the log says too. The log prints the track's loudness and the file's, measured on the file, and
  which of the two it was. `AUDIO_LUFS=-16`
  for another target, `AUDIO_NORM=0` to keep the track as it is. (Measured: a -8.9 LUFS track came out at -14.6, a -26.7 one at -15.1.) `AUDIO=click` muxes a
  metronome on the page's `bpm` instead, never normalized — the way to hear whether the cuts land
  on the beat before any music is chosen. The track is checked before the first frame: a file with no sound in it, or an `AUDIO_AT` past its end, stops the render
  there; a track that ends before the film does, and every second or more under -60 dB in the
  stretch it uses (a wrong `AUDIO_AT` on an intro's silence shows as silence from 0), are said in the
  log, and the render goes on. A voice over music is one track before the render: `mix.mjs`
  (*A film that speaks*, §2b: `references/voice.md`).
- **The beat**: `node beats.mjs track.mp3` before the storyboard's
  beat grid is fixed. It prints the tempo, whether it holds (every four bars within 25 ms of one
  grid), the bars, the section starts, and what the page needs. A steady track: its bpm in
  `PROMO_META`, and `AUDIO_AT` on a bar's first beat, so `B(0)` is a downbeat and every `B(4n)` a
  bar; a section start is where the film's big moment goes. A track that drifts (a band, an edit):
  `--out src/beats.js`, `<script src="beats.js">`, and `const B = FILM.beats(BEATS.beats,
  <AUDIO_AT>)`: the cuts follow it. Every `render.mjs video` with `AUDIO=<track>` first measures
  the page's `B(n)` against the track's beats and prints where they part and what makes them land;
  `render.mjs beats` does only that, exit 1 when they miss, 2 when nothing was measured. The bars are a guess from the bass and
  the harmony (right on eight grooves of nine): if the bar lands a beat late, move `AUDIO_AT` a beat.
  No pulse (a pad, a drumless track) is said as such, and the film keeps its own grid.
