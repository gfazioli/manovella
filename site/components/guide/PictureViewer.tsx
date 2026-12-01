'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@mantine/core';
import { useWindowEvent } from '@mantine/hooks';
import classes from './PictureViewer.module.css';

/**
 * The guide's picture viewer (the old `docs.js` gallery), on Mantine's `Modal`, which keeps the
 * focus in it, locks the page's scroll, closes on Escape and gives the focus back. The stills are
 * 1600 px wide in a column of about 700, so a sheet of twenty-three looks is too small to read in
 * place: a click on one fills the window, the arrow keys walk the page's pictures, 1:1 shows it
 * at its own size when that shows more. The frames become buttons only here: the behaviour needs
 * the script, so the served markup promises nothing a page without it cannot do.
 */
export function PictureViewer() {
  const [shots, setShots] = useState<HTMLImageElement[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [canZoom, setCanZoom] = useState(false);
  const count = shots.length;
  const show = (index: number) => {
    setZoomed(false);
    setAt(((index % count) + count) % count);
  };

  // The page's stills, made buttons
  useEffect(() => {
    const images = [
      ...document.querySelectorAll<HTMLImageElement>('[data-docs-article] [data-shot] img'),
    ];
    setShots(images);
    const undo = images.map((img, index) => {
      const frame = img.closest<HTMLElement>('[data-shot]')!;
      const open = () => {
        setZoomed(false);
        setAt(index);
      };
      const onKey = (event: KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      };
      frame.dataset.zoomable = '';
      frame.setAttribute('role', 'button');
      frame.tabIndex = 0;
      frame.setAttribute('aria-label', `Enlarge picture: ${img.alt || `picture ${index + 1}`}`);
      frame.addEventListener('click', open);
      frame.addEventListener('keydown', onKey);
      return () => {
        frame.removeEventListener('click', open);
        frame.removeEventListener('keydown', onKey);
        delete frame.dataset.zoomable;
        frame.removeAttribute('role');
        frame.removeAttribute('tabindex');
        frame.removeAttribute('aria-label');
      };
    });
    return () => undo.forEach((fn) => fn());
  }, []);

  useWindowEvent('keydown', (event) => {
    if (at === null) {
      return;
    }
    const to = (
      { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: count - 1 } as Record<string, number>
    )[event.key];
    if (to !== undefined) {
      event.preventDefault();
      show(to);
    }
  });

  const shot = at === null ? undefined : shots[at];
  const toggleZoom = () => canZoom && setZoomed((z) => !z);
  return (
    <Modal
      opened={shot !== undefined}
      onClose={() => setAt(null)}
      fullScreen
      withCloseButton={false}
      padding={0}
      title="Picture viewer"
      classNames={{ content: classes.viewer, header: classes.hidden, body: classes.body }}
      data-zoomed={zoomed || undefined}
    >
      {shot && (
        <>
          <div className={classes.bar}>
            <span className={classes.count}>
              {at! + 1} / {count}
            </span>
            <span className={classes.caption}>{shot.alt}</span>
            {count > 1 && (
              <>
                <button
                  type="button"
                  className={classes.button}
                  onClick={() => show(at! - 1)}
                  aria-label="Previous picture"
                >
                  ←
                </button>
                <button
                  type="button"
                  className={classes.button}
                  onClick={() => show(at! + 1)}
                  aria-label="Next picture"
                >
                  →
                </button>
              </>
            )}
            {canZoom && (
              <button type="button" className={classes.button} onClick={toggleZoom}>
                {zoomed ? 'fit' : '1:1'}
              </button>
            )}
            <button
              type="button"
              className={classes.button}
              onClick={() => setAt(null)}
              aria-label="Close viewer"
              data-autofocus
            >
              esc
            </button>
          </div>
          <div
            className={classes.stage}
            onClick={(event) => event.target === event.currentTarget && setAt(null)}
          >
            {/* 1:1 is offered only when it would show more than the fitted view */}
            <img
              src={shot.currentSrc || shot.src}
              alt={shot.alt}
              onLoad={(event) => {
                const img = event.currentTarget;
                const box = img.parentElement!;
                setCanZoom(
                  img.naturalWidth > box.clientWidth - 36 ||
                    img.naturalHeight > box.clientHeight - 36
                );
              }}
              onClick={toggleZoom}
            />
          </div>
        </>
      )}
    </Modal>
  );
}
