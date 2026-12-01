'use client';

import Link from 'next/link';
import { useState } from 'react';
import { IconPlay } from '@/components/Icons/Icons';
import { Chapter } from './Chapter';

const VIDEO = 'https://www.youtube.com/watch?v=sasFqM4CEtg';

/**
 * Made with Manovella: the launch film beside its words. The poster is a link to the video, so it
 * plays with no script; a plain click puts YouTube's player in its place, from
 * youtube-nocookie.com, the only time the page loads anything from YouTube (docs/privacy). A click
 * meant for a new tab or window stays the link's.
 */
export function LaunchFilm() {
  const [playing, setPlaying] = useState(false);
  const play = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    setPlaying(true);
  };

  return (
    <section className="sec wrap" id="film" aria-labelledby="film-h">
      <Chapter n="01">Made with Manovella</Chapter>
      <div className="made">
        <div data-reveal>
          <h2 className="t" id="film-h">
            Made with Manovella
          </h2>
          <p className="sub">
            The launch film, one minute long, made with the plugin itself: every frame drawn by the
            engine and rendered on a Mac, the voice made on that Mac, the scenes timed to the
            music’s bars.
          </p>
          <p className="small">
            The voice is Orpheus, run on the Mac; the music was generated with Google Gemini, and
            every track carries Google’s inaudible SynthID watermark. The player comes from YouTube
            and loads only when you press play (
            <Link className="link" href="/docs/privacy#youtube">
              privacy
            </Link>
            ), or{' '}
            <a className="link" href={VIDEO} target="_blank" rel="noopener noreferrer">
              watch it on YouTube
            </a>
            .
          </p>
        </div>
        {playing ? (
          <iframe
            className="film film-player"
            src={`https://www.youtube-nocookie.com/embed/${new URL(VIDEO).searchParams.get('v')}?autoplay=1&rel=0&playsinline=1`}
            title="Manovella: the launch film, from YouTube"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            // YouTube refuses an embed that names no site
            referrerPolicy="strict-origin-when-cross-origin"
            ref={(frame) => frame?.focus()}
          />
        ) : (
          <a
            className="film"
            data-reveal="lift"
            href={VIDEO}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Play the launch film, 0:59, from YouTube"
            onClick={play}
          >
            <img
              src="/film-poster-800.jpg"
              srcSet="/film-poster-800.jpg 800w, /film-poster.jpg 1600w"
              sizes="(min-width: 992px) 680px, 92vw"
              width={1600}
              height={900}
              loading="lazy"
              decoding="async"
              alt='A frame of the launch film: the headline "Every choice moves on the real engine, in your colour, on your device." beside the Studio&apos;s Which look? step, with the aurora look chosen'
            />
            <span className="film-play" aria-hidden="true">
              <IconPlay width={30} height={30} />
            </span>
            <span className="film-len" aria-hidden="true">
              0:59
            </span>
          </a>
        )}
      </div>
    </section>
  );
}
