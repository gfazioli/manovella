// A GitHub year for the Year reel: from glancecard's JSON to the data year.html draws.
//
//   node year.mjs <year.json> [--out year-data.js]
//
// <year.json> is what `npx glancecard year <login> --json > year.json` prints (glancecard 1.1.0 or
// later): the model its year-in-review card draws, so the card and the film tell the same numbers.
// This script reads that one file from disk and nothing else: no token, no network call, and the
// avatar's address in it is left out of what the page gets (a page that loaded it would make one).
// It writes `window.YEAR = {…};` (default: year-data.js beside the page, in the folder it is run
// from), which year.html loads as a script, since a page opened from disk may not fetch a JSON
// file. Without --out's file being writable, or with a file that is not a year's model, it says
// what is missing and exits 1; 2 for a wrong command line.
//
// The data, as year.html reads it (every number is the model's own, none is recomputed here but the
// ranks' order and the calendar's packing):
//   login, name            whose year
//   year, finished         the year, and whether it is over; `through` (YYYY-MM-DD) is the last day
//                          counted and `elapsed` how many days that is: a year still running stops there
//   counts, levels         a number a day from 1 January to `through`; GitHub's own level of each, 0-4
//   start                  the weekday of 1 January (0 Sunday), yearDays 365 or 366
//   total, commits, prs, issues, reviews, releases { count, repos }, stars (null when not counted)
//   activeDays, longest { days, from, to } | null, busiestDay { day, count } | null,
//   busiestMonth { month, count } | null
//   months                 [{ count, future }] × 12
//   repos                  [{ label, commits, color, language }], by commits; languages [{ name, color, count }]
//
// It exports yearData(model) → that object (throws, saying what is missing, on anything else).
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HOW = 'make it with `npx glancecard year <login> --json > year.json` (glancecard 1.1.0 or later)';
const count = (v) => Number.isInteger(v) && v >= 0;
const colour = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : /^#[0-9a-f]{3}$/i.test(c || '') ? '#' + [...c.slice(1)].map((x) => x + x).join('') : '#6e7681');
const weekdayOf = (day) => new Date(`${day}T00:00:00Z`).getUTCDay();

export function yearData(m) {
  const miss = [];
  const need = (ok, what) => { if (!ok) miss.push(what); return ok; };
  if (!m || typeof m !== 'object' || Array.isArray(m)) throw new Error(`not a year's model: ${HOW}`);
  need(typeof m.user?.login === 'string' && m.user.login, 'user.login');
  need(Number.isInteger(m.year) && m.year > 2000, 'year');
  need(typeof m.finished === 'boolean', 'finished');
  need(DAY.test(m.through || ''), 'through');
  need(Array.isArray(m.days) && m.days.length > 0 && m.days.every((d) => DAY.test(d?.day || '') && count(d.count)), 'days: [{ day, count }]');
  for (const k of ['total', 'commits', 'prs', 'issues', 'reviews', 'activeDays']) need(count(m[k]), k);
  need(Array.isArray(m.months) && m.months.length === 12 && m.months.every((x) => count(x?.count)), 'months: twelve of { count, future }');
  need(count(m.releases?.count), 'releases.count');
  need(Array.isArray(m.topRepos) && m.topRepos.every((r) => typeof (r?.label ?? r?.name) === 'string' && count(r.commits)), 'topRepos: [{ label, commits }]');
  need(Array.isArray(m.languages) && m.languages.every((l) => typeof l?.name === 'string' && count(l.count)), 'languages: [{ name, count }]');
  if (miss.length) throw new Error(`not a year's model (${miss.join('; ')}): ${HOW}`);

  const first = `${m.year}-01-01`;
  if (m.days[0].day !== first) throw new Error(`the days start on ${m.days[0].day}, not on ${first}: ${HOW}`);
  if (m.days[m.days.length - 1].day !== m.through) throw new Error(`the days end on ${m.days[m.days.length - 1].day}, not on ${m.through} (through): ${HOW}`);
  // GitHub's own level of each day, when the model carries its calendar (weeks); else quartiles of the busiest day
  const level = new Map();
  for (const w of Array.isArray(m.weeks) ? m.weeks : []) for (const d of w?.contributionDays || []) if (d?.contributionLevel in LEVELS) level.set(d.date, LEVELS[d.contributionLevel]);
  const most = Math.max(1, ...m.days.map((d) => d.count));
  const levels = m.days.map((d) => level.get(d.day) ?? (d.count ? Math.min(4, Math.ceil((d.count / most) * 4)) : 0)).join('');
  const span = (x) => (x && count(x.days) && x.days > 0 && DAY.test(x.from || '') && DAY.test(x.to || '') ? { days: x.days, from: x.from, to: x.to } : null);
  const leap = (m.year % 4 === 0 && m.year % 100 !== 0) || m.year % 400 === 0;
  return {
    login: m.user.login, name: typeof m.user.name === 'string' && m.user.name.trim() ? m.user.name.trim() : null,
    year: m.year, finished: m.finished, through: m.through, elapsed: m.days.length,
    start: weekdayOf(first), yearDays: leap ? 366 : 365,
    counts: m.days.map((d) => d.count), levels,
    total: m.total, commits: m.commits, prs: m.prs, issues: m.issues, reviews: m.reviews,
    releases: { count: m.releases.count, repos: count(m.releases.repos) ? m.releases.repos : 0 },
    stars: count(m.stars) ? m.stars : null,
    activeDays: m.activeDays,
    longest: span(m.longest),
    busiestDay: m.busiestDay && DAY.test(m.busiestDay.day || '') && count(m.busiestDay.count) ? { day: m.busiestDay.day, count: m.busiestDay.count } : null,
    busiestMonth: m.busiestMonth && Number.isInteger(m.busiestMonth.month) && count(m.busiestMonth.count) ? { month: m.busiestMonth.month, count: m.busiestMonth.count } : null,
    months: m.months.map((x) => ({ count: x.count, future: !!x.future })),
    repos: m.topRepos.map((r) => ({ label: r.label ?? r.name, commits: r.commits, color: colour(r.color ?? r.primaryLanguage?.color), language: r.primaryLanguage?.name || null })),
    languages: m.languages.map((l) => ({ name: l.name, color: colour(l.color), count: l.count })),
  };
}

/** The line a run prints: whose year, how far it goes, its total. */
export const summary = (d) => `@${d.login}, ${d.year}${d.finished ? '' : ` so far (through ${d.through})`}: ${d.total} contributions over ${d.elapsed} days, ${d.repos.length} repositories, ${d.languages.length} languages`;

if (process.argv[1] && import.meta.url.endsWith('/' + basename(process.argv[1]))) {
  const args = process.argv.slice(2), at = args.indexOf('--out');
  const out = at >= 0 ? args.splice(at, 2)[1] : 'year-data.js';
  if (args.length !== 1 || !out || args[0].startsWith('--')) { console.error('usage: node year.mjs <year.json> [--out year-data.js]'); process.exit(2); }
  let data;
  try { data = yearData(JSON.parse(readFileSync(resolve(args[0]), 'utf8'))); } catch (e) {
    console.error(`error: ${args[0]}: ${e instanceof SyntaxError ? `not JSON (${e.message}): ${HOW}` : e.message}`); process.exit(1);
  }
  try { writeFileSync(resolve(out), `window.YEAR = ${JSON.stringify(data)};\n`); } catch (e) { console.error(`error: ${e.message}`); process.exit(1); }
  console.log(`${summary(data)} → ${out}`);
}
