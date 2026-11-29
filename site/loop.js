'use strict';
// The rendered loops ([data-loop]): a poster the page serves, and the film over it. It plays while at least
// half of it is on screen and the tab is visible, never under reduced motion or a data saver until asked,
// and a button, made here (without the script there is a poster and nothing dead), stops it. Nothing is
// kept in the browser.
(() => {
  if (!('IntersectionObserver' in window)) return; // the poster stays
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
  for (const el of document.querySelectorAll('[data-loop]')) {
    const v = el.querySelector('video'), btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'loop-toggle';
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path class="i-play" d="M8 5v14l11-7z"/><path class="i-pause" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
    let want = !calm, inView = false;
    function sync() {
      el.dataset.state = want ? 'playing' : 'paused';
      btn.setAttribute('aria-label', want ? 'Pause the film' : 'Play the film');
      // autoplay refused (a phone saving power): the poster, and a play button. Any other rejection is a pause that overtook the play.
      if (want && inView && !document.hidden) v.play().catch((e) => { if (e.name === 'NotAllowedError') { want = false; sync(); } });
      else v.pause();
    }
    v.addEventListener('playing', () => el.setAttribute('data-shown', ''), { once: true }); // frame 0 is the poster: the swap shows nothing
    v.querySelector('source:last-of-type').addEventListener('error', () => btn.remove()); // no source played: the poster alone
    btn.addEventListener('click', () => { want = !want; sync(); });
    el.append(btn);
    // fetched as it comes near, played while at least half of it is on screen
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); if (want) v.preload = 'auto'; } }, { rootMargin: '200px 0px' }); // never v.load(): it would abort a play already asked for
    near.observe(el);
    new IntersectionObserver(([e]) => { inView = e.intersectionRatio >= 0.5; sync(); }, { threshold: 0.5 }).observe(el); // the threshold says when this runs; the ratio, whether half is on screen
    document.addEventListener('visibilitychange', sync);
    sync();
  }
})();
