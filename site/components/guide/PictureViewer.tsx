'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import classes from './PictureViewer.module.css';

/**
 * The guide's picture viewer (the old `docs.js` gallery). The stills are 1600 px wide in a column
 * of about 700, so a sheet of twenty-three looks is too small to read in place: a click on one
 * fills the window, the arrow keys walk the page's pictures, 1:1 shows it at its own size when
 * that shows more. The frames become buttons only here: the behaviour needs the script, so the
 * served markup promises nothing a page without it cannot do.
 */
export function PictureViewer() {
  const [shots, setShots] = useState<HTMLImageElement[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [canZoom, setCanZoom] = useState(false);
  const opener = useRef<Element | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  const open = useCallback((index: number) => {
    opener.current = document.activeElement;
    setZoomed(false);
    setAt(index);
  }, []);

  // The page's stills, made buttons
  useEffect(() => {
    const images = [
      ...document.querySelectorAll<HTMLImageElement>('[data-docs-article] [data-shot] img'),
    ];
    setShots(images);
    const undo = images.map((img, index) => {
      const frame = img.closest<HTMLElement>('[data-shot]')!;
      const onClick = () => open(index);
      const onKey = (event: KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open(index);
        }
      };
      frame.dataset.zoomable = '';
      frame.setAttribute('role', 'button');
      frame.tabIndex = 0;
      frame.setAttribute('aria-label', `Enlarge picture: ${img.alt || `picture ${index + 1}`}`);
      frame.addEventListener('click', onClick);
      frame.addEventListener('keydown', onKey);
      return () => {
        frame.removeEventListener('click', onClick);
        frame.removeEventListener('keydown', onKey);
        delete frame.dataset.zoomable;
        frame.removeAttribute('role');
        frame.removeAttribute('tabindex');
        frame.removeAttribute('aria-label');
      };
    });
    return () => undo.forEach((fn) => fn());
  }, [open]);

  const isOpen = at !== null;
  const shot = isOpen ? shots[at] : undefined;
  const count = shots.length;
  const show = useCallback(
    (index: number) => {
      setZoomed(false);
      setAt(((index % count) + count) % count);
    },
    [count]
  );
  const shut = useCallback(() => {
    setAt(null);
    setZoomed(false);
    if (opener.current instanceof HTMLElement) {
      opener.current.focus();
    }
  }, []);

  // While it is open: the page behind is inert and does not scroll, the keys walk the pictures
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const main = document.getElementById('main-content');
    const header = document.querySelector<HTMLElement>('header');
    main?.setAttribute('inert', '');
    header?.setAttribute('inert', '');
    document.body.style.overflow = 'hidden';
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      const keys: Record<string, () => void> = {
        Escape: shut,
        ArrowLeft: () => show(at! - 1),
        ArrowRight: () => show(at! + 1),
        Home: () => show(0),
        End: () => show(count - 1),
      };
      if (keys[event.key]) {
        event.preventDefault();
        keys[event.key]();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      main?.removeAttribute('inert');
      header?.removeAttribute('inert');
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, at, count, show, shut]);

  // 1:1 is offered only when it would show more than the fitted view
  const measure = useCallback(() => {
    const img = picture.current;
    const box = stage.current;
    if (img && box) {
      setCanZoom(
        img.naturalWidth > box.clientWidth - 36 || img.naturalHeight > box.clientHeight - 36
      );
    }
  }, []);

  if (!isOpen || !shot) {
    return null;
  }
  const several = count > 1;
  return createPortal(
    <div
      className={classes.viewer}
      data-zoomed={zoomed || undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Picture viewer"
      onClick={(event) => {
        if (event.target === event.currentTarget || event.target === stage.current) {
          shut();
        }
      }}
    >
      <div className={classes.bar}>
        <span className={classes.count}>
          {at + 1} / {count}
        </span>
        <span className={classes.caption}>{shot.alt}</span>
        {several && (
          <button
            type="button"
            className={classes.button}
            onClick={() => show(at - 1)}
            aria-label="Previous picture"
          >
            ←
          </button>
        )}
        {several && (
          <button
            type="button"
            className={classes.button}
            onClick={() => show(at + 1)}
            aria-label="Next picture"
          >
            →
          </button>
        )}
        {canZoom && (
          <button type="button" className={classes.button} onClick={() => setZoomed((z) => !z)}>
            {zoomed ? 'fit' : '1:1'}
          </button>
        )}
        <button
          ref={close}
          type="button"
          className={classes.button}
          onClick={shut}
          aria-label="Close viewer"
        >
          esc
        </button>
      </div>
      <div className={classes.stage} ref={stage}>
        <img
          ref={picture}
          src={shot.currentSrc || shot.src}
          alt={shot.alt}
          onLoad={measure}
          onClick={() => canZoom && setZoomed((z) => !z)}
        />
      </div>
    </div>,
    document.body
  );
}
