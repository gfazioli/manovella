import Link from 'next/link';

/** The launch film: the poster links to YouTube, and a plain click puts YouTube's player in its place (LaunchFilmPlayer). */
export function LaunchFilm() {
  return (
    <section id="film" className="band" aria-labelledby="film-h">
      <h2 id="film-h" data-reveal="rise">
        Made with Manovella
      </h2>
      <p className="sub" data-reveal="rise">
        The launch film, one minute long, made with the plugin itself: every frame drawn by the
        engine and rendered on a Mac, the voice made on that Mac, the scenes timed to the music’s
        bars.
      </p>
      <figure className="film" data-reveal="lift">
        {/* A link to the video, so it plays with no script; site.js swaps in YouTube's player on a plain click. */}
        <a
          className="film-open"
          id="film-open"
          href="https://www.youtube.com/watch?v=sasFqM4CEtg"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Play the launch film, 0:59, from YouTube"
        >
          <img
            src="/film-poster.jpg"
            srcSet="/film-poster-800.jpg 800w, /film-poster.jpg 1600w"
            sizes="(min-width: 1120px) 1024px, 92vw"
            width={1600}
            height={900}
            loading="lazy"
            decoding="async"
            alt='A frame of the launch film: the headline "Every choice moves on the real engine, in your colour, on your device." beside the Studio&apos;s Which look? step, with the aurora look chosen'
          />
          <span className="film-play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width={30} height={30}>
              <path d="M8 5v14l11-7z" fill="currentColor" />
            </svg>
          </span>
          <span className="film-len" aria-hidden="true">
            0:59
          </span>
        </a>
      </figure>
      <p className="note" data-reveal="rise">
        The voice is Orpheus, run on the Mac; the music was generated with Google Gemini, and every
        track carries Google’s inaudible SynthID watermark. The player comes from YouTube and loads
        only when you press play (<Link href="/docs/privacy#youtube">privacy</Link>), or{' '}
        <a
          href="https://www.youtube.com/watch?v=sasFqM4CEtg"
          target="_blank"
          rel="noopener noreferrer"
        >
          watch it on YouTube
        </a>
        .
      </p>
    </section>
  );
}
