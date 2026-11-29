'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const afterPaint = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));

  // ---- copy button: the commands as the page shows them, without their prompts
  const copy = $('copy');
  copy.addEventListener('click', async () => {
    const text = $('install-cmd').textContent.replace(/^\$ /gm, '');
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
    catch {
      const r = document.createRange(); r.selectNodeContents($('install-cmd'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = 'Press Ctrl+C';
    }
    setTimeout(() => { copy.textContent = 'Copy'; }, 1800);
  });

  // ---- the live engine: two films in one player, a tab each. A film's size and length come from its PROMO_META.
  const stage = $('stage'), play = $('play'), scrub = $('scrub'), time = $('time');
  const player = $('player'), panel = $('engine-panel'), live = $('live'), say = $('engine-say'), msg = $('stage-msg');
  const tabs = [...player.querySelectorAll('[role=tab]')];
  const notes = [...document.querySelectorAll('#engine .note[data-film]')];
  const SRC = { ui: 'demo/promo.html#accent=8934FA&look=meshdark', pod: 'demo/acme-pod.html' };
  const WORD = { idle: '', loading: 'Loading', ready: 'Live', failed: 'Failed' };

  // A film: its tab, its poster, its own moment and length; its frame and window once it runs.
  // state: idle (a poster, nothing asked for) -> loading -> ready | failed.
  const FILMS = {};
  for (const tab of tabs) {
    const id = tab.dataset.film, poster = stage.querySelector(`img[data-film="${id}"]`);
    FILMS[id] = { id, tab, poster, name: tab.textContent, t: +poster.dataset.t, dur: +scrub.max, state: 'idle', frame: null, win: null, told: false };
  }
  let cur = FILMS[tabs.find((x) => x.getAttribute('aria-selected') === 'true').dataset.film];
  let want = !matchMedia('(prefers-reduced-motion: reduce)').matches; // what the visitor (or the default) asks for: the player's, not a film's
  let inView = false, dragging = false, last = 0, raf = 0;

  const fmt = (v) => v.toFixed(1) + ' s';
  let said = ''; // the scrubber's spoken value, written only when it changes (ten times a second at most)
  function render() {
    const f = cur;
    if (f.win) try { f.win.seek(f.t); } catch (e) { console.error(e); }
    scrub.value = f.t;
    scrub.style.setProperty('--p', (f.t / f.dur * 100) + '%');
    const text = `${fmt(f.t)} of ${fmt(f.dur)}`;
    if (text !== said) { said = text; time.textContent = fmt(f.t); scrub.setAttribute('aria-valuetext', text); }
  }
  const running = () => cur.win && want && inView && !document.hidden && !dragging;
  // One frame: advance while running, draw, and keep going while running. A scrub asks for a single
  // frame, so a fast drag draws once per display frame, not once per input event.
  function tick(now) {
    raf = 0;
    const go = running(), f = cur;
    if (go) f.t = (f.t + Math.min(0.1, Math.max(0, (now - last) / 1000))) % f.dur;
    last = now; render();
    if (go) raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function update() {
    play.dataset.on = want ? '1' : '0'; // the intent: a click while the engine loads must not flip a play already asked for
    play.setAttribute('aria-label', want ? 'Pause' : 'Play');
    if (running()) kick();
  }

  // The stage as the chosen film stands now: its frame once it runs, its poster until then.
  function show() {
    const f = cur, layer = f.state === 'ready' ? f.frame : f.poster;
    if (layer === f.poster && !f.poster.complete) return;               // select() calls again once it is decoded
    bar();                                                              // its frame drawn (render), in the task that shows it
    for (const el of stage.querySelectorAll('.on')) if (el !== layer) el.classList.remove('on');
    layer.classList.add('on');
    msg.hidden = f.state !== 'failed';
  }
  // The bar and the strip, the chosen film's.
  function bar() {
    const f = cur;
    scrub.max = f.dur; scrub.disabled = f.state !== 'ready'; play.disabled = f.state === 'failed';
    player.toggleAttribute('data-loading', f.state === 'loading');
    live.dataset.state = f.state; live.firstElementChild.textContent = WORD[f.state];
    render(); update();
  }

  // A film's poster, fetched and decoded: the second film's is not asked for until its tab is.
  function posterReady(f) {
    if (!f.decoded) {
      const p = f.poster;
      if (p.hidden) { p.loading = 'eager'; p.hidden = false; }
      f.decoded = p.decode ? p.decode().catch(() => {}) : Promise.resolve();
    }
    return f.decoded;
  }

  function fit() { const w = stage.clientWidth; for (const f of Object.values(FILMS)) if (f.win) f.frame.style.transform = `scale(${w / f.win.PROMO_META.width})`; }
  function load(f) {
    if (f.state !== 'idle') return;
    f.state = 'loading';
    if (f === cur) bar();
    const frame = f.frame = document.createElement('iframe');
    frame.title = `Manovella demo film (${f.name}), driven by the scrubber below`;
    frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
    frame.addEventListener('load', async () => {
      const w = frame.contentWindow;
      // A film that failed to start (no WebGL, a file that did not come) never sets ready or seek:
      // its poster stays, its controls off, and the other film is untouched.
      try {
        if (!w.ready || typeof w.seek !== 'function') throw new Error('the demo film did not start');
        await w.ready; w.seek(f.t);
      } catch (e) {
        console.error(e); frame.remove(); f.frame = null; f.state = 'failed';
        if (f === cur) { show(); if (f.told) say.textContent = `The ${f.name} film did not start in this browser.`; }
        return;
      }
      const { width, height, duration } = w.PROMO_META;
      Object.assign(frame.style, { width: width + 'px', height: height + 'px' });
      f.win = w; f.dur = duration; f.t = Math.min(f.t, duration - 0.001); f.state = 'ready';
      fit();
      if (f === cur) { stage.style.aspectRatio = `${width} / ${height}`; show(); if (f.told) say.textContent = `${f.name} film ready.`; }
    });
    frame.src = SRC[f.id];
    stage.appendChild(frame);
  }
  new ResizeObserver(fit).observe(stage);

  // Choosing a film. Nothing of the film that leaves is drawn from here on: the loop reads `cur`.
  async function select(id) {
    const f = FILMS[id];
    if (!f || f === cur) return;
    cur = f;
    for (const x of tabs) { const on = x === f.tab; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; }
    panel.setAttribute('aria-labelledby', f.tab.id);
    for (const n of notes) n.classList.toggle('off', n.dataset.film !== id);
    if (f.state === 'failed') f.state = 'idle';                     // asked for again: one more try
    if (f.state !== 'ready') { f.told = true; say.textContent = `Loading the ${f.name} film.`; }
    load(f);                                                         // at once; nothing unless idle
    bar();                                                           // the bar is the new film's already
    if (f.state !== 'ready') { await posterReady(f); if (cur !== f) return; }
    if (f.win) stage.style.aspectRatio = `${f.win.PROMO_META.width} / ${f.win.PROMO_META.height}`;
    show();
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => select(tab.dataset.film));
    // the poster is small: it comes at the first sign of interest, so the click finds it there
    for (const ev of ['pointerenter', 'focus']) tab.addEventListener(ev, () => { posterReady(FILMS[tab.dataset.film]); });
  }
  // Arrows move the focus between tabs; Enter or Space (the button's own click) chooses. Choosing is
  // not automatic: the 3D film is a megabyte, and a visitor passing over a tab did not ask for it.
  tabs[0].parentElement.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (i < 0 || n === undefined) return;
    e.preventDefault(); tabs[(n + tabs.length) % tabs.length].focus();
  });
  // a link elsewhere that names a film (the 3D card's "Scrub it live"): chosen, and the link still jumps
  document.addEventListener('click', (e) => { const a = e.target.closest('a[data-film]'); if (a) select(a.dataset.film); });

  play.addEventListener('click', () => { want = !want; load(cur); update(); });
  scrub.addEventListener('input', () => { cur.t = Math.min(+scrub.value, cur.dur - 0.001); kick(); });
  scrub.addEventListener('pointerdown', () => { dragging = true; });
  const release = () => { if (dragging) { dragging = false; update(); } };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release); // a touch on the scrubber that turns into a page scroll
  new IntersectionObserver(([e]) => { inView = e.intersectionRatio >= 0.25; update(); }, { threshold: 0.25 }).observe(stage); // the ratio: isIntersecting is true for a sliver too
  document.addEventListener('visibilitychange', update);

  // The chosen film loads once the page has, and only as the stage comes near the viewport.
  // The 3D film (three.js, the model, a face: about 1 MB before compression) loads only when its tab is chosen.
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); load(cur); } }, { rootMargin: '100px 0px' });
  const start = () => { near.observe(stage); stars(); };
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
  bar();

  // ---- the launch film: the poster is a link to the video, so it plays with no script. A plain click
  // puts YouTube's player in its place, from youtube-nocookie.com: the only time the page loads
  // anything from YouTube (guide/privacy.html). A click meant for a new tab or window stays the link's.
  const film = $('film-open');
  film.addEventListener('click', (e) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const player = document.createElement('iframe');
    player.src = `https://www.youtube-nocookie.com/embed/${new URL(film.href).searchParams.get('v')}?autoplay=1&rel=0&playsinline=1`;
    player.title = 'Manovella: the launch film, from YouTube';
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin'; // YouTube refuses an embed that names no site
    film.replaceWith(player);
    player.focus();
  });

  // ---- scroll reveals (site.css, "scroll reveals"): this only moves scopes between rest, armed and revealed
  (function reveals() {
    if (!('IntersectionObserver' in window)) return; // nothing armed where nothing can say a scope came into view
    // A [data-stagger] scope's items land one after another, the way the row is read.
    for (const scope of document.querySelectorAll('[data-stagger]')) {
      [...scope.querySelectorAll(':scope > [data-reveal]')].forEach((el, i) => el.style.setProperty('--reveal-delay', Math.min(i, 6) * 70 + 'ms'));
    }
    const scopes = [...document.querySelectorAll('[data-scope]')];
    for (const el of document.querySelectorAll('[data-reveal]')) if (!el.parentElement.closest('[data-scope]')) scopes.push(el);
    // Threshold 0 with a 64 px lag: a share of the scope would be a height a tall one never reaches.
    const io = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) reveal(e.target); }, { threshold: 0, rootMargin: '0px 0px -64px 0px' });
    function reveal(el) { el.setAttribute('data-revealed', ''); io.unobserve(el); }
    // The keyboard can get there first: focus reveals every armed scope it lands in, at once.
    document.addEventListener('focusin', (e) => {
      let el = e.target;
      while (el && el.closest) { const s = el.closest('[data-armed]:not([data-revealed])'); if (!s) break; reveal(s); el = s.parentElement; }
    });
    // Armed only if ENTIRELY off screen now: what the reader can already see never moves. Measured
    // right after the first paint, when the layout is already there to read: before it, the
    // measurement forced a layout of the whole page inside the script (90 ms of blocking at 4x CPU).
    // Every box is read before any scope is armed: a read after a write would force a style
    // recalculation per scope.
    afterPaint(() => {
      const h = innerHeight || document.documentElement.clientHeight;
      const off = scopes.filter((el) => { const b = el.getBoundingClientRect(); return b.bottom <= 0 || b.top >= h; });
      for (const el of off) { el.setAttribute('data-armed', ''); io.observe(el); }
    });
  })();

  // ---- the nav's brand arrives once the hero's logo has gone under the nav (site.css, "the nav").
  // The state sits on the nav, not on <html>: a change there would restyle the whole document.
  const logo = document.querySelector('.hero .logo'), nav = document.querySelector('.nav');
  if (logo && nav && 'IntersectionObserver' in window) {
    afterPaint(() => { if (logo.getBoundingClientRect().bottom > 64 && !nav.hasAttribute('data-past')) nav.setAttribute('data-armed', ''); });
    new IntersectionObserver(([e]) => { nav.toggleAttribute('data-past', !e.isIntersecting && e.boundingClientRect.top < 64); }, { rootMargin: '-64px 0px 0px 0px' }).observe(logo);
  }

  // ---- the year in the legal line
  for (const el of document.querySelectorAll('[data-year]')) el.textContent = new Date().getFullYear();

  // ---- GitHub stars: shown only when the public API answers (a private repository answers 404)
  // Nothing is kept in the browser: the privacy page says the site writes nothing to its storage.
  async function stars() {
    let n;
    try {
      const r = await fetch('https://api.github.com/repos/gfazioli/manovella');
      if (!r.ok) return;
      n = (await r.json()).stargazers_count;
    } catch { return; }
    if (typeof n !== 'number') return;
    const label = n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n);
    for (const el of document.querySelectorAll('[data-stars]')) { el.textContent = label; el.hidden = false; }
    for (const el of document.querySelectorAll('[data-stars-item]')) el.hidden = false;
    document.querySelector('.nav-gh')?.setAttribute('aria-label', `Manovella on GitHub, ${label} stars`);
  }

  // ---- Product Hunt: the badge shows once the page names the launch's post
  const ph = $('ph');
  if (ph && ph.dataset.postId) {
    ph.querySelector('img').src = `https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=${encodeURIComponent(ph.dataset.postId)}&theme=dark`;
    ph.hidden = false;
  }

  // ---- pictures, full size: without the script the link opens the file, with it a dialog
  const dlg = $('zoom');
  if (dlg && dlg.showModal) {
    const big = dlg.querySelector('img');
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a.zoom');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      const img = a.querySelector('img');
      big.width = +img.getAttribute('width'); big.height = +img.getAttribute('height');
      big.alt = img.alt; big.src = a.href;
      dlg.showModal();
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // a click on the backdrop
    dlg.addEventListener('close', () => big.removeAttribute('src'));
  }
})();
