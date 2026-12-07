'use client';

import { useEffect } from 'react';
import { ProductHunt } from './ProductHunt';

/** The demo films the player loads, from the engine's own files (scripts/engine.mjs copies them). */
const SRC: Record<string, string> = {
  ui: '/demo/promo.html#accent=8934FA&look=meshdark',
  pod: '/demo/acme-pod.html',
};
const WORD: Record<string, string> = {
  idle: '',
  loading: 'Loading',
  ready: 'Live',
  failed: 'Failed',
};

interface DemoWindow extends Window {
  ready?: Promise<unknown>;
  seek?: (t: number) => void;
  PROMO_META: { width: number; height: number; duration: number };
}

interface Film {
  id: string;
  tab: HTMLElement;
  poster: HTMLImageElement;
  name: string;
  t: number;
  dur: number;
  state: 'idle' | 'loading' | 'ready' | 'failed';
  frame: HTMLIFrameElement | null;
  win: DemoWindow | null;
  told: boolean;
  decoded?: Promise<unknown>;
}

/**
 * The engine, live: two demo films in one player, a tab each. Every frame is `seek(t)` of the
 * engine's own page in an iframe; the scrubber asks for one, the play button for one a display
 * frame. A film's size and length come from its `PROMO_META`. The chosen film loads only as the
 * stage comes near the viewport, the 3D one (three.js, the model, a face: about 1 MB) only when
 * its tab is chosen. A link elsewhere that names a film (`data-film`) chooses it.
 *
 * The markup is the page's; this component's script drives it (the old site.js, unchanged in
 * behaviour), and takes every listener and observer away when the page goes.
 */
export function LivePlayer() {
  useEffect(() => {
    const $ = (id: string) => document.getElementById(id)!;
    const stage = $('stage');
    const play = $('play') as HTMLButtonElement;
    const scrub = $('scrub') as HTMLInputElement;
    const time = $('time');
    const player = $('player');
    const panel = $('engine-panel');
    const live = $('live');
    const say = $('engine-say');
    const msg = $('stage-msg');
    const tabs = [...player.querySelectorAll<HTMLElement>('[role=tab]')];
    const notes = [...document.querySelectorAll<HTMLElement>('#engine .notes [data-film]')];
    const gone = new AbortController();
    const on = { signal: gone.signal };
    const observers: (IntersectionObserver | ResizeObserver)[] = [];
    // The next task, after the browser has had its turn; true once the page has gone.
    const yieldTask = () =>
      new Promise<boolean>((resolve) => setTimeout(() => resolve(gone.signal.aborted), 0));

    // A film: its tab, its poster, its own moment and length; its frame and window once it runs.
    // state: idle (a poster, nothing asked for) -> loading -> ready | failed.
    const FILMS: Record<string, Film> = {};
    for (const tab of tabs) {
      const id = tab.dataset.film!;
      const poster = stage.querySelector<HTMLImageElement>(`img[data-film="${id}"]`)!;
      FILMS[id] = {
        id,
        tab,
        poster,
        name: tab.textContent ?? '',
        t: +poster.dataset.t!,
        dur: +scrub.max,
        state: 'idle',
        frame: null,
        win: null,
        told: false,
      };
    }
    let cur = FILMS[tabs.find((x) => x.getAttribute('aria-selected') === 'true')!.dataset.film!];
    // what the visitor (or the default) asks for: the player's, not a film's
    // A data saver waits for the play button: nothing loads, nothing is asked to play, until then
    const saveData = Boolean(
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    );
    let want = !saveData && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let inView = false;
    let dragging = false;
    let last = 0;
    let raf = 0;

    const ruler = $('ruler');
    const nums = $('ruler-nums');
    const codeT = $('code-t');
    const frameOut = $('frame');
    const FPS = 60;
    // The ruler's second marks, the film's length
    let marked = 0;
    function marks(dur: number) {
      const n = Math.round(dur);
      if (n === marked) {
        return;
      }
      marked = n;
      nums.replaceChildren(
        ...Array.from({ length: n + 1 }, (_, i) => {
          const span = document.createElement('span');
          span.textContent = `${i}s`;
          return span;
        })
      );
      ruler.style.setProperty('--secs', String(n));
    }
    let said = ''; // the readouts, written only when they change (a hundredth of a second)
    function render() {
      const f = cur;
      if (f.win) {
        try {
          f.win.seek!(f.t);
        } catch (error) {
          console.error(error);
        }
      }
      scrub.value = String(f.t);
      ruler.style.setProperty('--p', `${(f.t / f.dur) * 100}%`);
      const text = f.t.toFixed(2);
      if (text !== said) {
        said = text;
        time.replaceChildren(
          'seek(',
          Object.assign(document.createElement('b'), { textContent: text }),
          ')'
        );
        codeT.textContent = text;
        frameOut.textContent = `frame ${Math.floor(f.t * FPS)} / ${Math.round(f.dur * FPS)}`;
        scrub.setAttribute('aria-valuetext', `${f.t.toFixed(1)} s of ${f.dur.toFixed(1)} s`);
      }
    }
    const running = () => cur.win && want && inView && !document.hidden && !dragging;
    // One frame: advance while running, draw, and keep going while running. A scrub asks for a
    // single frame, so a fast drag draws once per display frame, not once per input event.
    function tick(now: number) {
      raf = 0;
      const go = running();
      const f = cur;
      if (go) {
        f.t = (f.t + Math.min(0.1, Math.max(0, (now - last) / 1000))) % f.dur;
      }
      last = now;
      render();
      if (go) {
        raf = requestAnimationFrame(tick);
      }
    }
    const kick = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    function update() {
      // the intent: a click while the engine loads must not flip a play already asked for
      play.dataset.on = want ? '1' : '0';
      play.setAttribute('aria-label', want ? 'Pause' : 'Play');
      if (running()) {
        kick();
      }
    }

    // The bar and the strip, the chosen film's.
    function bar() {
      const f = cur;
      scrub.max = String(f.dur);
      scrub.disabled = f.state !== 'ready';
      play.disabled = f.state === 'failed';
      player.toggleAttribute('data-loading', f.state === 'loading');
      live.dataset.state = f.state;
      live.firstElementChild!.textContent = WORD[f.state];
      marks(f.dur);
      render();
      update();
    }
    // The stage as the chosen film stands now: its frame once it runs, its poster until then.
    function show() {
      const f = cur;
      const layer = f.state === 'ready' ? f.frame! : f.poster;
      if (layer === f.poster && !f.poster.complete) {
        return; // select() calls again once it is decoded
      }
      bar(); // its frame drawn (render), in the task that shows it
      for (const el of stage.querySelectorAll('.on')) {
        if (el !== layer) {
          el.classList.remove('on');
        }
      }
      layer.classList.add('on');
      msg.hidden = f.state !== 'failed';
    }

    // A film's poster, fetched and decoded: the second film's is not asked for until its tab is.
    function posterReady(f: Film) {
      if (!f.decoded) {
        const p = f.poster;
        if (p.hidden) {
          p.loading = 'eager';
          p.hidden = false;
        }
        f.decoded = p.decode ? p.decode().catch(() => {}) : Promise.resolve();
      }
      return f.decoded;
    }

    function fit() {
      const w = stage.clientWidth;
      for (const f of Object.values(FILMS)) {
        if (f.win && f.frame) {
          f.frame.style.transform = `scale(${w / f.win.PROMO_META.width})`;
        }
      }
    }
    function load(f: Film) {
      if (f.state !== 'idle') {
        return;
      }
      f.state = 'loading';
      if (f === cur) {
        bar();
      }
      const frame = (f.frame = document.createElement('iframe'));
      frame.title = `Manovella demo film (${f.name}), driven by the scrubber below`;
      frame.setAttribute('aria-hidden', 'true');
      frame.tabIndex = -1;
      frame.addEventListener('load', async () => {
        const w = frame.contentWindow as DemoWindow | null;
        // A film that failed to start (no WebGL, a file that did not come) never sets ready or
        // seek: its poster stays, its controls off, and the other film is untouched.
        try {
          if (!w || !w.ready || typeof w.seek !== 'function') {
            throw new Error('the demo film did not start');
          }
          await w.ready;
          // Yield between the film's start and each of our steps, so a slow phone does not run
          // them as one long task.
          if (await yieldTask()) {
            return;
          }
          w.seek(f.t);
        } catch (error) {
          console.error(error);
          frame.remove();
          f.frame = null;
          f.state = 'failed';
          if (f === cur) {
            show();
            if (f.told) {
              say.textContent = `The ${f.name} film did not start in this browser.`;
            }
          }
          return;
        }
        if (await yieldTask()) {
          return;
        }
        const { width, height, duration } = w.PROMO_META;
        Object.assign(frame.style, { width: `${width}px`, height: `${height}px` });
        f.win = w;
        f.dur = duration;
        f.t = Math.min(f.t, duration - 0.001);
        f.state = 'ready';
        fit();
        if (f === cur) {
          stage.style.aspectRatio = `${width} / ${height}`;
          show();
          if (f.told) {
            say.textContent = `${f.name} film ready.`;
          }
        }
      });
      frame.src = SRC[f.id];
      stage.appendChild(frame);
    }
    const resize = new ResizeObserver(fit);
    resize.observe(stage);
    observers.push(resize);

    // Choosing a film. Nothing of the film that leaves is drawn from here on: the loop reads `cur`.
    async function select(id: string) {
      const f = FILMS[id];
      if (!f || f === cur) {
        return;
      }
      cur = f;
      for (const x of tabs) {
        const chosen = x === f.tab;
        x.setAttribute('aria-selected', String(chosen));
        x.tabIndex = chosen ? 0 : -1;
      }
      panel.setAttribute('aria-labelledby', f.tab.id);
      for (const n of notes) {
        n.classList.toggle('off', n.dataset.film !== id);
      }
      if (f.state === 'failed') {
        f.state = 'idle'; // asked for again: one more try
      }
      if (f.state !== 'ready') {
        f.told = true;
        say.textContent = `Loading the ${f.name} film.`;
      }
      load(f); // at once; nothing unless idle
      bar(); // the bar is the new film's already
      if (f.state !== 'ready') {
        await posterReady(f);
        if (cur !== f) {
          return;
        }
      }
      if (f.win) {
        stage.style.aspectRatio = `${f.win.PROMO_META.width} / ${f.win.PROMO_META.height}`;
      }
      show();
    }
    for (const tab of tabs) {
      tab.addEventListener('click', () => select(tab.dataset.film!), on);
      // the poster is small: it comes at the first sign of interest, so the click finds it there
      for (const ev of ['pointerenter', 'focus']) {
        tab.addEventListener(ev, () => posterReady(FILMS[tab.dataset.film!]), on);
      }
    }
    // Arrows move the focus between tabs; Enter or Space (the button's own click) chooses. Not
    // automatic: the 3D film is a megabyte, and a visitor passing over a tab did not ask for it.
    tabs[0].parentElement!.addEventListener(
      'keydown',
      (e) => {
        const i = tabs.indexOf(document.activeElement as HTMLElement);
        const n = (
          { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 } as Record<
            string,
            number
          >
        )[e.key];
        if (i < 0 || n === undefined) {
          return;
        }
        e.preventDefault();
        tabs[(n + tabs.length) % tabs.length].focus();
      },
      on
    );
    // a link elsewhere that names a film (the 3D card's "Scrub it live"): chosen, and the link
    // still jumps
    document.addEventListener(
      'click',
      (e) => {
        const a = (e.target as Element).closest<HTMLElement>('a[data-film]');
        if (a) {
          select(a.dataset.film!);
        }
      },
      on
    );

    play.addEventListener(
      'click',
      () => {
        want = !want;
        load(cur);
        update();
      },
      on
    );
    scrub.addEventListener(
      'input',
      () => {
        cur.t = Math.min(+scrub.value, cur.dur - 0.001);
        kick();
      },
      on
    );
    scrub.addEventListener('pointerdown', () => (dragging = true), on);
    const release = () => {
      if (dragging) {
        dragging = false;
        update();
      }
    };
    addEventListener('pointerup', release, on);
    addEventListener('pointercancel', release, on); // a touch on the scrubber that becomes a scroll
    // the ratio: isIntersecting is true for a sliver too
    const seen = new IntersectionObserver(
      ([e]) => {
        inView = e.intersectionRatio >= 0.25;
        update();
      },
      { threshold: 0.25 }
    );
    seen.observe(stage);
    observers.push(seen);
    document.addEventListener('visibilitychange', update, on);

    // The chosen film loads after the page has (in idle time: never in the way of the LCP), and
    // only as the stage comes within 100 px of the viewport; with a data saver, at the play button.
    const near = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          near.disconnect();
          load(cur);
        }
      },
      { rootMargin: '100px 0px' }
    );
    observers.push(near);
    let idle = 0;
    const start = () => {
      const later = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 1));
      idle = later(() => near.observe(stage), { timeout: 1500 });
    };
    if (!saveData) {
      if (document.readyState === 'complete') {
        start();
      } else {
        addEventListener('load', start, on);
      }
    }
    bar();

    return () => {
      window.cancelIdleCallback?.(idle);
      gone.abort();
      for (const observer of observers) {
        observer.disconnect();
      }
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="wrap stage-sec" id="engine" aria-labelledby="engine-h">
      <div className="player" id="player">
        <div className="p-top">
          <div className="tabs" role="tablist" aria-label="Demo film">
            <button
              type="button"
              className="tab"
              role="tab"
              id="tab-ui"
              data-film="ui"
              aria-selected="true"
              aria-controls="engine-panel"
            >
              Interface
            </button>
            <button
              type="button"
              className="tab"
              role="tab"
              id="tab-pod"
              data-film="pod"
              aria-selected="false"
              aria-controls="engine-panel"
              tabIndex={-1}
            >
              3D product
            </button>
          </div>
          <span className="p-code" aria-hidden="true">
            every frame = seek(<b id="code-t">5.20</b>)
          </span>
          <span className="live" id="live" data-state="idle" aria-hidden="true">
            <span />
          </span>
        </div>
        <div id="engine-panel" role="tabpanel" aria-labelledby="tab-ui">
          <div className="screen" id="stage">
            <img
              className="on"
              src="/hero-poster.jpg"
              srcSet="/hero-poster-800.jpg 800w, /hero-poster.jpg 1600w"
              sizes="(min-width: 1296px) 1200px, 100vw"
              width={1600}
              height={900}
              fetchPriority="high"
              data-film="ui"
              data-t="5.2"
              alt='A frame of the demo film: a dashboard card turned in perspective beside the headline "One object, every surface."'
            />
            <img
              src="/acme-pod-poster.jpg"
              width={1600}
              height={900}
              data-film="pod"
              data-t="0.6"
              loading="lazy"
              hidden
              alt="A frame of the 3D demo film: the Acme Pod, a small white and navy device with a metal dial, beside its name"
            />
            <p className="screen-msg" id="stage-msg" hidden>
              3D did not start in this browser. <a href="#pod-film">Watch it rendered</a>.
            </p>
          </div>
          <div className="p-bar">
            <button type="button" className="play" id="play" aria-label="Play">
              <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden="true">
                <path className="i-play" d="M8 5v14l11-7z" />
                <path className="i-pause" d="M7 5h4v14H7zM13 5h4v14h-4z" />
              </svg>
            </button>
            <div className="ruler" id="ruler">
              <div className="ruler-fill" />
              <div className="ruler-nums" id="ruler-nums" aria-hidden="true" />
              <input
                type="range"
                id="scrub"
                min={0}
                max={8}
                step={0.01}
                defaultValue={5.2}
                aria-label="Film time in seconds"
                disabled
              />
            </div>
            <div className="p-time">
              <output id="time" htmlFor="scrub">
                seek(<b>5.20</b>)
              </output>
              <span id="frame">frame 312 / 480</span>
            </div>
          </div>
        </div>
        <span className="sr" id="engine-say" role="status" />
      </div>
      <div className="stage-cap">
        <div>
          <h2 id="engine-h">The engine, live</h2>
          <p>
            This is the real engine, running in your browser. Every frame is a function of time,{' '}
            <code>seek(t)</code>: drag the scrubber and the film is drawn at that instant, from
            scratch. Two films to try: an interface rebuilt as vector, and a product in 3D.
          </p>
        </div>
        <div className="notes">
          <p className="note" data-film="ui">
            An 8 s loop at 60 fps. Here it plays at screen speed; the renderer asks the same
            function for sixteen subframes per frame and blends them, which is where the motion blur
            comes from.
          </p>
          <p className="note off" data-film="pod">
            The Acme Pod, a sample product: its model drawn by three.js inside the same{' '}
            <code>seek(t)</code>, an 8 s loop. three.js and the model load only when this tab is
            picked. No motion blur at screen speed:{' '}
            <a className="link" href="#pod-film">
              the rendered film
            </a>{' '}
            has it.
          </p>
        </div>
      </div>
      <div className="agents" data-reveal>
        <span>Free and MIT-licensed · renders on your machine</span>
        <b>Claude Code</b>
        <b>Codex CLI</b>
        <b>Copilot CLI</b>
        <b>Antigravity CLI</b>
        <span className="os">macOS · Linux · Windows</span>
        <ProductHunt />
      </div>
    </section>
  );
}
