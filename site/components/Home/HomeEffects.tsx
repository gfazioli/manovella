'use client';

import { useEffect } from 'react';

/** The Product Hunt launch's post id: the badge under the hero shows once it is set. */
const PRODUCT_HUNT_POST_ID = '';

const afterPaint = (fn: () => void) => requestAnimationFrame(() => setTimeout(fn, 0));

/**
 * What the home's script does to the page once it is there (the old site.js), each part taken
 * away again when the page goes:
 * - the scroll reveals (`data-reveal`, `data-scope`, `data-stagger`; home.css, "scroll reveals"):
 *   the served page is at rest, a scope is armed only when measured entirely off screen after
 *   the first paint, revealed once as it comes in, or at once when the keyboard lands in it;
 * - the bar's brand, which arrives once the hero's logo has gone under the bar;
 * - the launch film: a plain click on its poster puts YouTube's player in its place, from
 *   youtube-nocookie.com, the only time the page loads anything from YouTube (docs/privacy); a
 *   click meant for a new tab or window stays the link's;
 * - the GitHub stars, shown only when the public API answers; nothing is kept in the browser;
 * - the Product Hunt badge, once the post id is set;
 * - pictures full size in a dialog (`a.zoom`); without the script the link opens the file.
 */
export function HomeEffects() {
  useEffect(() => {
    const gone = new AbortController();
    const on = { signal: gone.signal };
    const observers: IntersectionObserver[] = [];

    // ---- scroll reveals: this only moves scopes between rest, armed and revealed
    if ('IntersectionObserver' in window) {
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

    // ---- the bar's brand arrives once the hero's logo has gone under the bar. The state sits on
    // the bar, not on <html>: a change there would restyle the whole document.
    const logo = document.querySelector('.home .hero .logo');
    const nav = document.querySelector('.home .nav');
    if (logo && nav && 'IntersectionObserver' in window) {
      afterPaint(() => {
        if (
          !gone.signal.aborted &&
          logo.getBoundingClientRect().bottom > 64 &&
          !nav.hasAttribute('data-past')
        ) {
          nav.setAttribute('data-armed', '');
        }
      });
      const past = new IntersectionObserver(
        ([e]) =>
          nav.toggleAttribute('data-past', !e.isIntersecting && e.boundingClientRect.top < 64),
        { rootMargin: '-64px 0px 0px 0px' }
      );
      past.observe(logo);
      observers.push(past);
    }

    // ---- the launch film
    const film = document.getElementById('film-open') as HTMLAnchorElement | null;
    film?.addEventListener(
      'click',
      (e) => {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
          return;
        }
        e.preventDefault();
        const player = document.createElement('iframe');
        player.src = `https://www.youtube-nocookie.com/embed/${new URL(film.href).searchParams.get('v')}?autoplay=1&rel=0&playsinline=1`;
        player.title = 'Manovella: the launch film, from YouTube';
        player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        player.allowFullscreen = true;
        player.referrerPolicy = 'strict-origin-when-cross-origin'; // YouTube refuses an embed that names no site
        film.replaceWith(player);
        player.focus();
      },
      on
    );

    // ---- GitHub stars, once the page has loaded
    const stars = async () => {
      let n: unknown;
      try {
        const r = await fetch('https://api.github.com/repos/gfazioli/manovella', {
          signal: gone.signal,
        });
        if (!r.ok) {
          return;
        }
        n = (await r.json()).stargazers_count;
      } catch {
        return;
      }
      if (typeof n !== 'number') {
        return;
      }
      const label =
        n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n);
      for (const el of document.querySelectorAll<HTMLElement>('.home [data-stars]')) {
        el.textContent = label;
        el.hidden = false;
      }
      for (const el of document.querySelectorAll<HTMLElement>('.home [data-stars-item]')) {
        el.hidden = false;
      }
      document
        .querySelector('.home .nav-gh')
        ?.setAttribute('aria-label', `Manovella on GitHub, ${label} stars`);
    };
    if (document.readyState === 'complete') {
      stars();
    } else {
      addEventListener('load', stars, on);
    }

    // ---- Product Hunt
    const ph = document.getElementById('ph');
    if (ph && PRODUCT_HUNT_POST_ID) {
      ph.querySelector('img')!.src =
        `https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=${encodeURIComponent(PRODUCT_HUNT_POST_ID)}&theme=dark`;
      ph.hidden = false;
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
          const img = a.querySelector('img')!;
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
