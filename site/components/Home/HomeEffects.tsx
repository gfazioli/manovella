'use client';

import { useEffect } from 'react';

const afterPaint = (fn: () => void) => requestAnimationFrame(() => setTimeout(fn, 0));

/**
 * What the home's script does to the page once it is there, each part taken away again when the
 * page goes (it is reached by client-side navigation too):
 * - the scroll reveals (`data-reveal`, `data-scope`, `data-stagger`; home.css): the served page is
 *   at rest, a scope is armed only when measured entirely off screen after the first paint, then
 *   revealed once as it comes in, or at once when the keyboard lands in it; never under reduced
 *   motion;
 * - a tile's light follows the pointer (pointer devices only);
 * - the law figures loop only while on screen;
 * - pictures full size in a dialog (`a.zoom`); without the script the link opens the file.
 */
export function HomeEffects() {
  useEffect(() => {
    const gone = new AbortController();
    const on = { signal: gone.signal };
    const observers: IntersectionObserver[] = [];

    const io = 'IntersectionObserver' in window;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- scroll reveals: this only moves scopes between rest, armed and revealed
    if (io && !calm) {
      // A [data-stagger] scope's items land one after another, the way the row is read.
      for (const scope of document.querySelectorAll('.home [data-stagger]')) {
        [...scope.querySelectorAll<HTMLElement>(':scope > [data-reveal]')].forEach((el, i) =>
          el.style.setProperty('--reveal-delay', `${Math.min(i, 6) * 70}ms`)
        );
      }
      const scopes = [...document.querySelectorAll<HTMLElement>('.home [data-scope]')];
      for (const el of document.querySelectorAll<HTMLElement>('.home [data-reveal]')) {
        if (!el.parentElement!.closest('[data-scope]')) {
          scopes.push(el);
        }
      }
      // Threshold 0 with a 64 px lag: a share of the scope would be a height a tall one never reaches.
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              reveal(e.target);
            }
          }
        },
        { threshold: 0, rootMargin: '0px 0px -64px 0px' }
      );
      observers.push(io);
      const reveal = (el: Element) => {
        el.setAttribute('data-revealed', '');
        io.unobserve(el);
      };
      // The keyboard can get there first: focus reveals every armed scope it lands in, at once.
      document.addEventListener(
        'focusin',
        (e) => {
          let el = e.target as Element | null;
          while (el && el.closest) {
            const s = el.closest('[data-armed]:not([data-revealed])');
            if (!s) {
              break;
            }
            reveal(s);
            el = s.parentElement;
          }
        },
        on
      );
      // Armed only if ENTIRELY off screen now: what the reader can already see never moves.
      // Measured right after the first paint, every box read before any scope is armed.
      afterPaint(() => {
        if (gone.signal.aborted) {
          return;
        }
        const h = innerHeight || document.documentElement.clientHeight;
        const off = scopes.filter((el) => {
          const b = el.getBoundingClientRect();
          return b.bottom <= 0 || b.top >= h;
        });
        for (const el of off) {
          el.setAttribute('data-armed', '');
          io.observe(el);
        }
      });
    }

    // ---- a tile's light follows the pointer
    if (matchMedia('(hover: hover)').matches) {
      for (const grid of document.querySelectorAll<HTMLElement>('.home .laws, .home .bento')) {
        grid.addEventListener(
          'pointermove',
          (e) => {
            const tile = (e.target as Element).closest<HTMLElement>('.tile');
            if (!tile) {
              return;
            }
            const r = tile.getBoundingClientRect();
            tile.style.setProperty('--mx', `${e.clientX - r.left}px`);
            tile.style.setProperty('--my', `${e.clientY - r.top}px`);
          },
          { passive: true, signal: gone.signal }
        );
      }
    }

    // ---- the law figures loop only while on screen
    if (io) {
      const figures = new IntersectionObserver((entries) => {
        for (const e of entries) {
          e.target.toggleAttribute('data-anim-off', !e.isIntersecting);
        }
      });
      for (const el of document.querySelectorAll('.home [data-anim]')) {
        el.setAttribute('data-anim-off', '');
        figures.observe(el);
      }
      observers.push(figures);
    }

    // ---- pictures, full size
    const dlg = document.getElementById('zoom') as HTMLDialogElement | null;
    if (dlg && dlg.showModal) {
      const big = dlg.querySelector('img')!;
      document.addEventListener(
        'click',
        (e) => {
          const a = (e.target as Element).closest<HTMLAnchorElement>('.home a.zoom');
          if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) {
            return;
          }
          e.preventDefault();
          const img = a.querySelector<HTMLImageElement>('img.on') ?? a.querySelector('img')!;
          big.width = +img.getAttribute('width')!;
          big.height = +img.getAttribute('height')!;
          big.alt = img.alt;
          big.src = a.href;
          dlg.showModal();
        },
        on
      );
      dlg.addEventListener('click', (e) => e.target === dlg && dlg.close(), on); // the backdrop
      dlg.addEventListener('close', () => big.removeAttribute('src'), on);
    }

    return () => {
      gone.abort();
      for (const observer of observers) {
        observer.disconnect();
      }
    };
  }, []);

  return null;
}
