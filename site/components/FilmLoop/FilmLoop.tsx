'use client';

import { useEffect, useRef, useState } from 'react';
import guide from '@/components/guide/guide.module.css';
import classes from './FilmLoop.module.css';

export interface FilmLoopSource {
  src: string;
  type: string;
  media?: string | null;
}

export interface FilmLoopProps {
  /** The poster the page serves, the film's first frame */
  poster: string;
  posterSrcSet?: string;
  sizes?: string | null;
  /** The poster's size: the loop takes its aspect, 16:9 or a vertical cut's 9:16 */
  width: number;
  height: number;
  alt: string;
  /** The web encodes, best first: the browser plays the first it can */
  sources: FilmLoopSource[];
  /** A caption: the loop is then a figure of the guide */
  children?: React.ReactNode;
  className?: string;
  /** A small label over the loop's corner (the home's tile) */
  label?: string;
}

const prefersCalm = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * A rendered loop (the old `loop.js`): a poster the page serves, and the film over it. It plays
 * while at least half of it is on screen and the tab is visible, never under reduced motion or a
 * data saver until asked, and a button stops it. Without the script there is the poster and
 * nothing dead; nothing is kept in the browser.
 */
export function FilmLoop({
  poster,
  posterSrcSet,
  sizes,
  width,
  height,
  alt,
  sources,
  children,
  className,
  label,
}: FilmLoopProps) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  // null until the script runs: no button in the served page
  const [want, setWant] = useState<boolean | null>(null);
  const [shown, setShown] = useState(false);
  const [failed, setFailed] = useState(false);
  const inView = useRef(false);
  const wantRef = useRef(false);

  const sync = () => {
    const v = video.current;
    if (!v) {
      return;
    }
    if (wantRef.current && inView.current && !document.hidden) {
      // autoplay refused (a phone saving power): the poster, and a play button. Any other
      // rejection is a pause that overtook the play.
      v.play().catch((error: DOMException) => {
        if (error.name === 'NotAllowedError') {
          wantRef.current = false;
          setWant(false);
        }
      });
    } else {
      v.pause();
    }
  };

  useEffect(() => {
    const el = root.current;
    const v = video.current;
    if (!el || !v || !('IntersectionObserver' in window)) {
      return undefined; // the poster stays
    }
    wantRef.current = !prefersCalm();
    setWant(wantRef.current);
    const onPlaying = () => setShown(true); // frame 0 is the poster: the swap shows nothing
    v.addEventListener('playing', onPlaying, { once: true });
    const last = v.querySelector('source:last-of-type');
    const onError = () => setFailed(true); // no source played: the poster alone
    last?.addEventListener('error', onError);
    // fetched as it comes near (never v.load(): it would abort a play already asked for) ...
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          near.disconnect();
          if (wantRef.current) {
            v.preload = 'auto';
          }
        }
      },
      { rootMargin: '200px 0px' }
    );
    near.observe(el);
    // ... played while at least half of it is on screen: the threshold says when this runs, the
    // ratio whether half is on screen
    const half = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.intersectionRatio >= 0.5;
        sync();
      },
      { threshold: 0.5 }
    );
    half.observe(el);
    document.addEventListener('visibilitychange', sync);
    return () => {
      near.disconnect();
      half.disconnect();
      document.removeEventListener('visibilitychange', sync);
      v.removeEventListener('playing', onPlaying);
      last?.removeEventListener('error', onError);
      v.pause();
    };
  }, []);

  const toggle = () => {
    wantRef.current = !wantRef.current;
    setWant(wantRef.current);
    sync();
  };

  const loop = (
    <div
      ref={root}
      className={`${classes.loop} ${className ?? ''}`}
      style={{ aspectRatio: `${width} / ${height}` }}
      data-shown={shown || undefined}
      data-state={want === null ? undefined : want ? 'playing' : 'paused'}
    >
      <img
        src={poster}
        srcSet={posterSrcSet || undefined}
        sizes={sizes ?? undefined}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        alt={alt}
      />
      <video
        ref={video}
        muted
        loop
        playsInline
        preload="none"
        width={width}
        height={height}
        aria-hidden="true"
        tabIndex={-1}
        disablePictureInPicture
        disableRemotePlayback
      >
        {sources.map((source) => (
          <source
            key={source.src}
            src={source.src}
            type={source.type}
            media={source.media ?? undefined}
          />
        ))}
      </video>
      {label && <span className="cap">{label}</span>}
      {want !== null && !failed && (
        <button
          type="button"
          className={classes.toggle}
          onClick={toggle}
          aria-label={want ? 'Pause the film' : 'Play the film'}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
            {want ? <path d="M7 5h4v14H7zM13 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
          </svg>
        </button>
      )}
    </div>
  );

  return children ? (
    <figure className={`${guide.shot} ${classes.figure}`}>
      {loop}
      <figcaption className={guide.caption}>{children}</figcaption>
    </figure>
  ) : (
    loop
  );
}
