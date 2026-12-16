/*
 * year-plan.js — the Year reel's plan, as arithmetic: which scenes a year shows, how long each one and each cut
 * lasts, how fast the titles arrive, and whether a length is enough for every title to be read.
 *
 * One file, three readers, so they cannot disagree: year.html lays the film by it, the Studio says under Scenes
 * what the ones chosen need, and its check() refuses a brief too short. No canvas, no DOM: a page loads it as a
 * script, Node imports it for its side effect; both find YEAR_PLAN on globalThis.
 *
 *   YEAR_PLAN.shown(scenes, year?)   the scenes of `scenes` the film shows, in its order: with a year (window.YEAR,
 *                                    year.mjs's yearData), without the ones its data has nothing for
 *   YEAR_PLAN.plan(o)  → { plan, dur, cut, pace, tight }
 *       o: { duration, scenes (as shown() gives them), style ('rise'), cut (seconds, 0.6; 0: none), titles ({ id:
 *       its title }; the kit's own, of o.year, where none is given) }
 *       plan  [{ id, weight }]: 'open', the card the film opens on when it closes on it, then the scenes
 *       dur   each one's seconds; cut[j]: the transition's, between plan[j] and plan[j + 1]
 *       pace  how fast the titles arrive (type.js's `pace`): 1, or up to PACE_MAX in a film too short for them
 *       tight the ones whose title is not up long enough to be read even so: [] is a film that reads
 *   YEAR_PLAN.fits(o)                is every title read at o.duration? (plan(o).tight is empty)
 *   YEAR_PLAN.shortest(o, from, to)  the shortest whole number of seconds, from..to (3..60), that fits and that
 *                                    every longer one fits too; null when none does
 *
 * The time a title needs: layoutcheck's reading time (half a second and 0.3 s a word) and a beat for the frames
 * it samples, counted from the moment the title is whole or the cut in ends, whichever is later, to the start of
 * the cut out. The scenes share the film's length by weight; one whose share is short of that takes it from the
 * others. When the length cannot give every title its time at the style's own speed, the titles arrive faster,
 * all of them alike, by as little as it takes and never more than PACE_MAX: the same look, only quicker.
 */
(function (root) {
  'use strict';
  const ORDER = ['calendar', 'counters', 'months', 'repos', 'highlights', 'closing'];
  const WEIGHT = { open: 1.2, calendar: 5, counters: 3.5, months: 3, repos: 3.5, highlights: 3, closing: 2.3 };
  // the titles as year.html's COPY has them: what the Studio counts on before a film has words of its own
  const TITLE = { calendar: (y) => `${y}, day by day`, counters: 'The year in numbers', months: 'Month by month', repos: 'Where the commits went', highlights: 'Highlights' };
  // a scene the data has nothing for is left out
  const HAS = { repos: (y) => Array.isArray(y.repos) && y.repos.length > 0, highlights: (y) => !!(y.longest || y.busiestDay || y.activeDays) };
  const CUT = 0.6, CUT_MIN = 0.15; // seconds: the film's own transition; a shorter one than CUT_MIN is a flicker, so those scenes just cut
  const HEAD_AT = 0.2; // seconds into its scene a title starts to arrive
  const READ = { base: 0.5, perWord: 0.3, beat: 0.1 };
  const FLOOR = { open: 0.6, closing: 1.2 }; // the cards have no title: this long at least, to be seen
  const PACE_MAX = 2; // at twice its speed a flap still shows each flip for two frames of sixty, and a typed line is still typed
  // How long a style takes to have a title whole, as layoutcheck credits it, at pace 1: seconds between its units
  // and seconds for the last one to be there. Measured on the kit's titles, every 1/120 s, and rounded up (rise:
  // 0.42 to 0.70 s from the scene's start for one to four words; this says 0.5 to 0.77).
  const STYLE = {
    rise: ['word', 0.09, 0.3], swap: ['word', 0.09, 0.3], focus: ['word', 0.11, 0.13], settle: ['word', 0.1, 0.15], weight: ['word', 0.14, 0.18],
    cascade: ['letter', 0.026, 0.1], decode: ['letter', 0.035, 0.31],
    track: ['line', 0, 0.4], split: ['line', 0, 0.14], wipe: ['line', 0, 0.85], // wipe: a line of up to forty letters
  };
  const hash01 = (n) => { let h = Math.imul((n | 0) ^ 0x9E3779B9, 0x85EBCA6B); h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }; // film.js's
  const count = (title) => ({ word: title.trim().split(/\s+/).length, letter: [...title.replace(/\s/g, '')].length, line: 1 });
  /** Seconds from the moment a title starts to arrive to the moment it is whole, in `style` at `pace`. */
  function arrives(title, style, pace) {
    title = String(title).trim();
    if (style === 'type') { // FILM.typed's cadence, as type.js asks for it (15 letters a second, seed 3): a pause after punctuation keeps its length
      let at = 0;
      for (let n = 0; n < title.length; n++) { const prev = title[n - 1] || ''; let d = (0.55 + 0.9 * hash01(3 * 7919 + n)) / (15 * pace); if (prev === ' ') d *= 1.6; if (/[.,;:!?]/.test(prev)) d += 0.18; at += d; }
      return at + 0.02;
    }
    if (style === 'flap') // every cell flips three to eight times, 0.06 s a flip, the next cell 0.03 s later: the last to land
      return Math.max(0, ...[...title].map((ch, i) => (ch === ' ' ? 0 : i * 0.03 + (3 + Math.floor(hash01(i * 131 + 7) * 6)) * 0.06))) / pace + 0.02;
    const n = count(title);
    if (style === 'odometer') { // the digits roll, slowly, one column after the other; the letters fade in at a speed of their own
      const digits = (title.match(/\d/g) || []).length;
      return Math.max(digits ? (0.05 * (digits - 1) + 1.65) / pace : 0, (0.02 * (n.letter - 1)) / pace + 0.15);
    }
    const [unit, stagger, up] = STYLE[style] || STYLE.rise;
    return (stagger * (n[unit] - 1) + up) / pace;
  }
  const reads = (title) => READ.base + READ.perWord * count(String(title)).word + READ.beat;
  /** `total` seconds shared by weight. A scene whose share is under its floor takes its floor, and the others share
   *  what is left; null when the floors alone are more than there is. */
  function share(plan, total, floor) {
    const pinned = plan.map(() => false);
    for (;;) {
      const left = total - plan.reduce((a, p, i) => a + (pinned[i] ? floor[i] : 0), 0), sum = plan.reduce((s, p, i) => s + (pinned[i] ? 0 : p.weight), 0);
      if (left < -1e-9) return null;
      const unit = sum ? left / sum : 0, low = plan.map((p, i) => !pinned[i] && p.weight * unit < floor[i] - 1e-9);
      if (!low.some(Boolean)) return plan.map((p, i) => (pinned[i] ? floor[i] : p.weight * unit));
      low.forEach((l, i) => { if (l) pinned[i] = true; });
    }
  }
  /** The plan's times with the titles at `pace`. When there is not enough for every title the film keeps its
   *  weights and `tight` names the scenes not up long enough. A cut is the film's own, shortened where a scene it
   *  joins is too short for it (a scene's cuts take half of it at most), and none is under CUT_MIN. Lengths and
   *  cuts depend on each other: a few rounds settle them. */
  function lay(plan, DUR, own, need, pace) {
    const n = plan.length;
    const floors = (ov) => plan.map((p, i) => FLOOR[p.id] ?? (need[i] ? need[i].reads + Math.max(ov[i - 1] ?? 0, HEAD_AT + need[i].arrives(pace)) + (ov[i] ?? 0) : 0));
    const durs = (ov) => {
      const total = DUR + ov.reduce((a, v) => a + v, 0), unit = total / plan.reduce((s, p) => s + p.weight, 0);
      return share(plan, total, floors(ov)) || plan.map((p) => p.weight * unit);
    };
    let ov = Array.from({ length: Math.max(0, n - 1) }, () => own);
    for (let round = 0; round < 12; round++) {
      const cap = durs(ov).map((d, i) => (d * 0.5) / ((i > 0) + (i < n - 1) || 1));
      ov = ov.map((v, j) => Math.min(own, cap[j], cap[j + 1]));
    }
    ov = ov.map((v) => (v < CUT_MIN ? 0 : v));
    const dur = durs(ov), floor = floors(ov);
    return { plan, dur, cut: ov, pace, tight: plan.filter((p, i) => dur[i] < floor[i] - 1e-6).map((p) => p.id) };
  }
  const shown = (scenes, year) => ORDER.filter((id) => scenes.includes(id) && !(year && HAS[id] && !HAS[id](year)));
  function setup(o) {
    const on = ORDER.filter((id) => o.scenes.includes(id)), loop = on.includes('closing'), only = on.length === 1 && loop; // the card alone: it stands
    const plan = only ? [{ id: 'open', weight: 1 }] : [...(loop ? [{ id: 'open', weight: WEIGHT.open }] : []), ...on.map((id) => ({ id, weight: WEIGHT[id] }))];
    const style = o.style || 'rise', title = (id) => o.titles?.[id] ?? (typeof TITLE[id] === 'function' ? TITLE[id](o.year ?? 2000) : TITLE[id]);
    const need = plan.map((p) => (TITLE[p.id] ? { reads: reads(title(p.id)), arrives: (pace) => arrives(title(p.id), style, pace) } : null));
    return [plan, Number(o.duration), o.cut ?? CUT, need];
  }
  function plan(o) {
    const a = setup(o), slow = lay(...a, 1);
    if (!slow.tight.length) return slow;
    const fast = lay(...a, PACE_MAX);
    if (fast.tight.length) return fast; // not enough even so: as fast as they go, and `tight` says which
    let lo = 1, hi = PACE_MAX, best = fast; // the least that reads
    for (let k = 0; k < 16; k++) { const mid = (lo + hi) / 2, at = lay(...a, mid); if (at.tight.length) lo = mid; else { hi = mid; best = at; } }
    return best;
  }
  const fits = (o) => { const a = setup(o); return !lay(...a, 1).tight.length || !lay(...a, PACE_MAX).tight.length; };
  function shortest(o, from = 3, to = 60) {
    let least = null;
    for (let d = to; d >= from && fits({ ...o, duration: d }); d--) least = d;
    return least;
  }
  root.YEAR_PLAN = { ORDER, TITLE, HEAD_AT, PACE_MAX, shown, plan, fits, shortest };
})(globalThis);
