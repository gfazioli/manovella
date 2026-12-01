import { FilmLoop } from '@/components/FilmLoop/FilmLoop';
/** What sets it apart: the cards, one with the rendered 3D loop. */
export function Features() {
  return (
    <section id="apart" className="band" aria-labelledby="apart-h">
      <h2 id="apart-h" data-reveal="rise">
        What sets it apart
      </h2>
      <ul className="cards" data-scope="" data-stagger="">
        <li data-reveal="morph">
          <h3>Deterministic by construction</h3>
          <p>
            Not by a list of rules to keep: there is no timeline state and no timer to forbid.{' '}
            <code>seek(t)</code> draws the frame at <code>t</code> from scratch, so a still, a draft
            and the master are the same drawing.
          </p>
        </li>
        <li data-reveal="morph">
          <h3>Motion blur on every frame</h3>
          <p>
            Always on, never a setting to remember. Each frame is the mean of sixteen subframes on
            their own subpixel offsets, so it is a 16-sample antialias too; a fast move gets 48. The
            shutter goes from 360° to a film camera's crisper 180°.
          </p>
        </li>
        <li data-reveal="morph">
          <h3>Loops exact to the pixel</h3>
          <p>
            A promo loop ends on the very frame it began with, so a page or a feed plays it forever
            without a seam. Checked, not eyeballed.
          </p>
        </li>
        <li data-reveal="morph">
          <h3>Checked while it moves</h3>
          <p>
            Stills miss what happens between them, so before a render the film is measured in
            motion: a hold nobody planned, a move that does not move, a headline across the logo,
            gone too soon to read or under the buttons a 9:16 feed draws, a product too small, a
            frame that depends on the one before.
          </p>
        </li>
        <li data-reveal="morph">
          <h3>Your product's own UI, as vector</h3>
          <p>
            Rebuilt from its source: windows, menus, a cursor and real shortcuts, sharp at any
            resolution, never a screen recording.
          </p>
        </li>
        <li data-reveal="morph" id="pod-film">
          <FilmLoop
            className="loop"
            poster="/media/acme-pod-640.jpg"
            width={640}
            height={360}
            alt="The Acme Pod promo, rendered: the device in a dark studio beside its name"
            sources={[{ src: '/media/acme-pod-640.mp4', type: 'video/mp4; codecs="avc1.64001F"' }]}
          />
          <h3>A physical product in 3D</h3>
          <p>
            When the product is a thing you hold: its own model, drawn by three.js inside{' '}
            <code>seek(t)</code>, takes the same motion blur, looks and cuts as everything else. A
            hero shot comes from Blender, headless and cool. Never in place of the real UI. Above:
            the Acme Pod, a sample, rendered.{' '}
            <a href="#engine" data-film="pod">
              Scrub it live
            </a>
            .
          </p>
        </li>
        <li data-reveal="morph">
          <h3>Sound you hear before you choose</h3>
          <p>
            Six voice presets and sixteen voices from four local models say your line before you
            pick one. Your music, from a library of yours or a file, has its beat measured, the cuts
            land on it, and the voice is heard over it before you choose. Subtitles in the film,
            beside it, or both. On request, sound effects made in code and a time for each spoken
            word, so an action lands on the word that names it.
          </p>
        </li>
        <li data-reveal="morph">
          <h3>Release films from a tag</h3>
          <p>
            Name a version: what it changed is shown changing in place, between two version cards.
          </p>
        </li>
        <li data-reveal="morph">
          <h3>Storyboards in numbers</h3>
          <p>
            Not “snappy” but frames per beat, each spring’s damping and settle time, what is banned
            and which checks must pass. Before the final render, a reviewer that did not build the
            film reads its sheets and a draft against that brief.
          </p>
        </li>
        <li data-reveal="morph">
          <h3>Delivered to a platform’s limits</h3>
          <p>
            For X today: each upload limit is measured on the finished file and printed with its
            number, and a 60&nbsp;fps film, over X’s 40, goes out as a 30&nbsp;fps copy, the master
            untouched. A 4:4:4 master keeps thin coloured text that 4:2:0 softens.
          </p>
        </li>
        <li data-reveal="morph">
          <h3>On your machine, and cool</h3>
          <p>
            No upload, no render farm: every frame is drawn and encoded on your own machine. On a
            Mac a render runs in the <code>utility</code> QoS class on a third of the cores, and a
            governor holds the workers when the chip passes 80&nbsp;°C.
          </p>
        </li>
        <li data-reveal="morph">
          <h3>Small and steady</h3>
          <p>
            A 7&nbsp;MB plugin with no build step: pages and Node scripts that drive the Chrome and
            ffmpeg on your machine. One kind of film, made the same way every time.
          </p>
        </li>
      </ul>
    </section>
  );
}
