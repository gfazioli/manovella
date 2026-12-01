import Link from 'next/link';
import { FilmLoop } from '@/components/FilmLoop/FilmLoop';
import { Chapter } from './Chapter';

/** The sound tile's waveform: 64 bars on a beat grid of eight, every eighth at full strength */
const WAVE = Array.from({ length: 64 }, (_, i) => ({
  height: Math.min(
    96,
    18 + 62 * Math.abs(Math.sin(i * 0.5) * Math.cos(i * 0.17 + 1)) + (i % 8 === 0 ? 16 : 0)
  ),
  opacity: i % 8 === 0 ? 1 : 0.55,
}));

const PRESETS = ['Promo', 'Launch', 'Narrator', 'Conversational', 'Recap', 'Lesson'];

const BARS = [38, 62, 48, 84, 70, 96, 58];

/**
 * What sets it apart: three laws, each with its figure and its number, then a bento of nine. Every
 * figure is inline SVG or CSS (no request); its labels quote the card's own words, illustrations,
 * not readouts of a real check.
 */
export function Features() {
  return (
    <section className="sec wrap" id="apart" aria-labelledby="apart-h">
      <Chapter n="02">Features</Chapter>
      <h2 className="t" id="apart-h" data-reveal>
        What sets it apart
      </h2>

      <div className="laws" data-scope data-stagger>
        <article className="tile" data-reveal>
          <div className="fig fig-seek" data-anim aria-hidden="true">
            <svg viewBox="0 0 344 176" preserveAspectRatio="xMidYMid meet">
              <path d="M24 150H320M24 150V22" stroke="rgba(201,166,255,.3)" />
              <path
                d="M24 132 C 70 132 84 30 128 30 S 176 96 214 78 S 268 60 320 62"
                stroke="#C9A6FF"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path d="M24 62H320" stroke="rgba(201,166,255,.25)" strokeDasharray="3 5" />
              <circle
                className="dot"
                r="7"
                fill="#fff"
                style={{ filter: 'drop-shadow(0 0 8px #8934FA)' }}
              />
            </svg>
            <span className="cap">frame = f(t)</span>
          </div>
          <p className="big">seek(t)</p>
          <h3>Deterministic by construction</h3>
          <p>
            Not by a list of rules to keep: there is no timeline state and no timer to forbid.{' '}
            <code>seek(t)</code> draws the frame at <code>t</code> from scratch, so a still, a draft
            and the master are the same drawing.
          </p>
        </article>
        <article className="tile" data-reveal>
          <div className="fig fig-blur" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <i key={i} />
            ))}
            <span className="cap">16 subframes, one frame</span>
          </div>
          <p className="big">
            16<small>×</small>
          </p>
          <h3>Motion blur on every frame</h3>
          <p>
            Always on, never a setting to remember. Each frame is the mean of sixteen subframes on
            their own subpixel offsets, so it is a 16-sample antialias too; a fast move gets 48. The
            shutter goes from 360° to a film camera's crisper 180°.
          </p>
        </article>
        <article className="tile" data-reveal>
          <div className="fig fig-loop" data-anim aria-hidden="true">
            <svg viewBox="0 0 320 176" preserveAspectRatio="xMidYMid meet">
              <circle
                cx="160"
                cy="88"
                r="56"
                stroke="rgba(201,166,255,.28)"
                strokeWidth="10"
                strokeDasharray="1.5 9.5"
              />
              <circle cx="160" cy="88" r="56" stroke="#C9A6FF" strokeWidth="2" />
              <path d="M160 18v28" stroke="#fff" strokeWidth="2" />
              <g className="orbit">
                <circle
                  cx="160"
                  cy="32"
                  r="7"
                  fill="#fff"
                  style={{ filter: 'drop-shadow(0 0 8px #8934FA)' }}
                />
              </g>
              <text x="172" y="24" fontFamily="var(--mv-mono)" fontSize="10.5" fill="#B5A9C8">
                f 0 = f 480
              </text>
            </svg>
            <span className="cap">no seam</span>
          </div>
          <p className="big">
            0<small>px</small>
          </p>
          <h3>Loops exact to the pixel</h3>
          <p>
            A promo loop ends on the very frame it began with, so a page or a feed plays it forever
            without a seam. Checked, not eyeballed.
          </p>
        </article>
      </div>

      <div className="bento" data-scope data-stagger>
        <article className="tile s7" data-reveal>
          <div className="fig fig-vec" aria-hidden="true">
            <div className="win">
              <div className="win-bar">
                <i />
                <i />
                <i />
              </div>
              <div className="win-body">
                <div className="win-side">
                  <b />
                  <b />
                  <b />
                  <b />
                </div>
                <div className="bars">
                  {BARS.map((h, i) => (
                    <b key={i} style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
            </div>
            <span className="lens-x">800%</span>
            <div className="lens">
              <div className="bars">
                {BARS.slice(3, 7).map((h, i) => (
                  <b key={i} style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
          </div>
          <h3>Your product's own UI, as vector</h3>
          <p>
            Rebuilt from its source: windows, menus, a cursor and real shortcuts, sharp at any
            resolution, never a screen recording.
          </p>
        </article>
        <article className="tile s5" data-reveal id="pod-film">
          <FilmLoop
            className="loop"
            label="rendered loop"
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
            <a className="link" href="#engine" data-film="pod">
              Scrub it live
            </a>
            .
          </p>
        </article>
        <article className="tile s5" data-reveal>
          <div className="fig fig-sound" aria-hidden="true">
            {WAVE.map((bar, i) => (
              <b key={i} style={{ height: `${bar.height}%`, opacity: bar.opacity }} />
            ))}
            <div className="chips">
              {PRESETS.map((name, i) => (
                <span key={name} className={i === 0 ? 'chip on' : 'chip'}>
                  {name}
                </span>
              ))}
            </div>
          </div>
          <h3>Sound you hear before you choose</h3>
          <p>
            Six voice presets and sixteen voices from four local models say your line before you
            pick one. Your music, from a library of yours or a file, has its beat measured, the cuts
            land on it, and the voice is heard over it before you choose. Subtitles as files beside
            the film, so a player shows them on request and in other languages, or burned in for a
            feed watched muted. On request, sound effects made in code and a time for each spoken
            word, so an action lands on the word that names it.
          </p>
        </article>
        <article className="tile s7" data-reveal>
          <div className="fig" aria-hidden="true">
            <svg viewBox="0 0 640 176" preserveAspectRatio="none">
              <path d="M0 150H640" stroke="rgba(201,166,255,.25)" />
              <path
                d="M20 140 C 70 140 80 40 130 40 S 170 120 210 120 H 330 C 370 120 380 60 420 60 S 470 136 520 136 S 580 80 620 76"
                stroke="#C9A6FF"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M210 120H330"
                stroke="#FFC069"
                strokeWidth="3.5"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M270 120V30M520 136V10"
                stroke="#FFC069"
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <span className="fl" style={{ left: 'calc(42.2% + 8px)', top: '19%' }}>
              a hold nobody planned
            </span>
            <span className="fl b" style={{ right: 'calc(18.75% + 8px)', top: '7%' }}>
              gone too soon to read
            </span>
            <span className="cap">motion, measured before the render</span>
          </div>
          <h3>Checked while it moves</h3>
          <p>
            Stills miss what happens between them, so before a render the film is measured in
            motion: a hold nobody planned, a move that does not move, a headline across the logo,
            gone too soon to read or under the buttons a 9:16 feed draws, a product too small, a
            frame that depends on the one before.
          </p>
        </article>
        <article className="tile s4" data-reveal>
          <span className="tag">release-film</span>
          <h3>Release films from a tag</h3>
          <p>
            Name a version: what it changed is shown changing in place, between two version cards.
          </p>
        </article>
        <article className="tile s4" data-reveal>
          <span className="tag">storyboard</span>
          <h3>Storyboards in numbers</h3>
          <p>
            Not “snappy” but frames per beat, each spring’s damping and settle time, what is banned
            and which checks must pass. Before the final render, a reviewer that did not build the
            film reads its sheets and a draft against that brief.
          </p>
        </article>
        <article className="tile s4" data-reveal>
          <span className="tag">deliver --for x</span>
          <h3>Delivered to a platform’s limits</h3>
          <p>
            For X today: each upload limit is measured on the finished file and printed with its
            number, and a 60&nbsp;fps film, over X’s 40, goes out as a 30&nbsp;fps copy, the master
            untouched. A 4:4:4 master keeps thin coloured text that 4:2:0 softens.
          </p>
        </article>
        <article className="tile s7" data-reveal>
          <div className="fig" aria-hidden="true">
            <svg viewBox="0 0 640 176" preserveAspectRatio="none">
              <path
                d="M0 56H640"
                stroke="#FFC069"
                strokeDasharray="4 6"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M0 150 C 80 150 120 64 190 62 C 230 61 240 74 280 70 S 330 60 370 68 S 430 60 470 70 S 540 58 640 66"
                stroke="#C9A6FF"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <span className="fl" style={{ right: 14, top: 'calc(31.8% - 18px)' }}>
              80 °C: workers held
            </span>
            <span className="cap">utility QoS · a third of the cores</span>
          </div>
          <h3>On your machine, and cool</h3>
          <p>
            No upload, no render farm: every frame is drawn and encoded on your own machine. On a
            Mac a render runs in the <code>utility</code> QoS class on a third of the cores, and a
            governor holds the workers when the chip passes 80&nbsp;°C.
          </p>
        </article>
        <article className="tile s5 spread" data-reveal>
          <p className="big">
            7<small>MB</small>
          </p>
          <h3>Small and steady</h3>
          <p>
            A 7&nbsp;MB plugin with no build step: pages and Node scripts that drive the Chrome and
            ffmpeg on your machine. One kind of film, made the same way every time.
          </p>
        </article>
      </div>
      <p className="more-link" data-reveal>
        <Link className="link" href="/docs/compare">
          How it compares with similar tools →
        </Link>
      </p>
    </section>
  );
}
