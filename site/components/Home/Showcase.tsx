'use client';

import { useState } from 'react';
import { FilmLoop } from '@/components/FilmLoop/FilmLoop';
import { IconPlay } from '@/components/Icons/Icons';
import { Chapter } from './Chapter';
import { FILMS, PLAYLIST, type ShowcaseFilm } from './showcase-films';
import { tablistKeys } from './tablist-keys';

const MEDIA = '/media/showcase';
/** H.264 High at a level, as the browser is told: 1F is 3.1, 28 is 4.0 */
const h264 = (level: string) => `video/mp4; codecs="avc1.6400${level}"`;
const OUT = { target: '_blank', rel: 'noopener noreferrer' } as const;

const tabId = (slug: string) => `showcase-tab-${slug}`;
const panelId = (slug: string) => `showcase-${slug}`;
const number = (i: number) => String(i + 1).padStart(2, '0');

/**
 * One film on the stage: its name and what it shows, the links to YouTube it has, the 16:9 loop
 * beside its 9:16 cut (both the same height, the cut in a phone's bezel) and its slate. Every path
 * comes from the entry's `slug` (showcase-films.ts).
 */
function Film({
  film,
  n,
  tabbed,
  chosen,
  entering,
}: {
  film: ShowcaseFilm;
  n: string;
  tabbed: boolean;
  chosen: boolean;
  entering: boolean;
}) {
  const base = `${MEDIA}/${film.slug}`;
  const titleId = `${panelId(film.slug)}-h`;

  return (
    <article
      className="reel"
      id={panelId(film.slug)}
      role={tabbed ? 'tabpanel' : undefined}
      aria-labelledby={tabbed ? tabId(film.slug) : titleId}
      hidden={!chosen}
      data-entering={entering || undefined}
    >
      <header className="reel-head">
        <p className="reel-n">
          <i>Film {n}</i> Made with Manovella.mov
        </p>
        <h3 id={titleId}>{film.title}</h3>
        <p>{film.text}</p>
      </header>
      {(film.youtube || film.short) && (
        <p className="reel-links">
          {film.youtube && (
            <a
              className="btn btn-ghost"
              href={`https://www.youtube.com/watch?v=${film.youtube}`}
              {...OUT}
            >
              <IconPlay />
              Watch on YouTube<span className="sr">: {film.title}</span>
            </a>
          )}
          {film.short && (
            <a
              className="btn btn-ghost"
              href={`https://www.youtube.com/shorts/${film.short}`}
              {...OUT}
            >
              Watch the Short<span className="sr"> of {film.title}, on YouTube</span>
            </a>
          )}
        </p>
      )}
      <div className="reel-body" data-solo={!film.vertical || undefined}>
        <figure className="cut">
          <FilmLoop
            className="cut-loop"
            poster={`${base}-960.jpg`}
            posterSrcSet={`${base}-640.jpg 640w, ${base}-960.jpg 960w, ${base}-1280.jpg 1280w`}
            sizes="(min-width: 992px) min(46vw, 600px), (min-width: 601px) 66vw, 84vw"
            width={960}
            height={540}
            alt={film.alt}
            sources={[
              { src: `${base}-640.mp4`, type: h264('1F'), media: '(max-width: 600px)' },
              { src: `${base}-960.mp4`, type: h264('28') },
            ]}
          />
          <figcaption>
            <b>16:9</b> {film.wide}
          </figcaption>
        </figure>
        {film.vertical && (
          <figure className="cut cut-v">
            <FilmLoop
              className="cut-loop"
              poster={`${base}-vertical-432.jpg`}
              width={432}
              height={768}
              alt={`${film.alt}, in its 9:16 cut`}
              sources={[{ src: `${base}-vertical-432.mp4`, type: h264('28') }]}
            />
            <figcaption>
              <b>9:16</b> {film.vertical}
            </figcaption>
          </figure>
        )}
        <dl className="slate">
          <div>
            <dt>Style</dt>
            <dd>{film.style}</dd>
          </div>
          <div>
            <dt>Length</dt>
            <dd className="num">
              {film.seconds} s · {film.fps} fps
            </dd>
          </div>
          <div>
            <dt>Sound</dt>
            <dd>{film.sound}</dd>
          </div>
          {film.says.length > 0 && (
            <div>
              <dt>On screen</dt>
              <dd>
                {film.says.map((line) => (
                  <q key={line}>{line}</q>
                ))}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </article>
  );
}

/**
 * The Showcase: the films made with Manovella, one on the stage at a time. With one film there is
 * the stage alone; from two on, a row of tabs over it (arrow keys move, as the catalogue's), and
 * every film's words are in the served HTML, the hidden ones `display: none`, so only the chosen
 * film's posters and loops are requested (and each tab's thumbnail). The loops are the site's own
 * files, muted; YouTube is a plain link, and nothing is loaded from it.
 */
export function Showcase() {
  // null until the reader picks a film: the served page is at rest, and only a picked film comes
  // in moving
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = picked ?? FILMS[0].slug;
  const tabbed = FILMS.length > 1;
  // a tab half past the strip's edge is brought in whole: focus alone leaves it cut
  const pick = (slug: string) => {
    setPicked(slug);
    document.getElementById(tabId(slug))?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  return (
    <section className="sec wrap" id="showcase" aria-labelledby="showcase-h">
      <Chapter n="02">Showcase</Chapter>
      <h2 className="t" id="showcase-h" data-reveal>
        Showcase
      </h2>
      <p className="sub" data-reveal>
        <b>Made with Manovella.mov</b>: short films, each in its own style, each built to show what
        the engine does. They loop here without their sound, from files of a few hundred kilobytes.
      </p>
      {tabbed && (
        <div
          className="reel-tabs"
          role="tablist"
          aria-label="The films"
          onKeyDown={tablistKeys(
            FILMS.map((film) => film.slug),
            chosen,
            pick,
            tabId
          )}
          data-reveal
        >
          {FILMS.map((film, i) => (
            <button
              key={film.slug}
              type="button"
              className="reel-tab"
              role="tab"
              id={tabId(film.slug)}
              aria-selected={film.slug === chosen}
              aria-controls={panelId(film.slug)}
              tabIndex={film.slug === chosen ? 0 : -1}
              onClick={() => pick(film.slug)}
            >
              <img
                src={`${MEDIA}/${film.slug}-640.jpg`}
                width={640}
                height={360}
                loading="lazy"
                decoding="async"
                alt=""
              />
              <span>
                <i>{number(i)}</i>
                <b>{film.title}</b>
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="reels" data-reveal="lift">
        {FILMS.map((film, i) => (
          <Film
            key={film.slug}
            film={film}
            n={number(i)}
            tabbed={tabbed}
            chosen={film.slug === chosen}
            entering={picked !== null}
          />
        ))}
      </div>
      {PLAYLIST && (
        <p className="more-link" data-reveal>
          <a className="link" href={`https://www.youtube.com/playlist?list=${PLAYLIST}`} {...OUT}>
            All the films on YouTube →
          </a>
        </p>
      )}
    </section>
  );
}
