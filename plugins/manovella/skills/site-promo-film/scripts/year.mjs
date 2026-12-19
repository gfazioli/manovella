// A GitHub year for the Year reel: from glancecard's JSON to the data year.html draws.
//
//   node year.mjs <year.json> [--out year-data.js]
//
// <year.json> is the JSON glancecard prints for a year; references/year.md has where it comes from
// and the contract of what this writes: `window.YEAR = {…};` (default: year-data.js, in the folder it
// is run from), the script year.html loads. A file that is not a year's model, or an --out that
// cannot be written, exits 1 saying what is missing; a wrong command line, 2.
//
// It exports yearData(model) → that object (throws, saying what is missing, on anything else), and readYear(file)
// → the same from a file, in whichever encoding the shell wrote it (yearOf(bytes): from the bytes already read).
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HOW = 'make it with `npx -y glancecard year <login> --json > year.json` (glancecard 1.1.0 or later)';
const count = (v) => Number.isInteger(v) && v >= 0;
const colour = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : /^#[0-9a-f]{3}$/i.test(c || '') ? '#' + [...c.slice(1)].map((x) => x + x).join('') : '#6e7681');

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
  // one calendar day after the other, within the year: the dates are not kept, a day's place in the list is its date,
  // so a day missing, twice or out of order would put every count after it on the wrong day
  const dayAt = (i) => new Date(Date.UTC(m.year, 0, 1 + i)).toISOString().slice(0, 10);
  const off = m.days.findIndex((d, i) => d.day !== dayAt(i));
  if (off >= 0) throw new Error(`the days are not one calendar day after the other: ${m.days[off].day} follows ${m.days[off - 1].day}, where ${dayAt(off)} belongs: ${HOW}`);
  if (!m.days[m.days.length - 1].day.startsWith(`${m.year}-`)) throw new Error(`the days run past ${m.year}, to ${m.days[m.days.length - 1].day}: ${HOW}`);
  if (m.days[m.days.length - 1].day !== m.through) throw new Error(`the days end on ${m.days[m.days.length - 1].day}, not on ${m.through} (through): ${HOW}`);
  // GitHub's own level of each day, when the model carries its calendar (weeks); else quartiles of the busiest day
  const level = new Map();
  for (const w of Array.isArray(m.weeks) ? m.weeks : []) for (const d of w?.contributionDays || []) if (d?.contributionLevel in LEVELS) level.set(d.date, LEVELS[d.contributionLevel]);
  const most = Math.max(1, ...m.days.map((d) => d.count));
  const levels = m.days.map((d) => level.get(d.day) ?? (d.count ? Math.min(4, Math.ceil((d.count / most) * 4)) : 0)).join('');
  const span = (x) => (x && count(x.days) && x.days > 0 && DAY.test(x.from || '') && DAY.test(x.to || '') ? { days: x.days, from: x.from, to: x.to } : null);
  return {
    login: m.user.login, name: typeof m.user.name === 'string' && m.user.name.trim() ? m.user.name.trim() : null,
    year: m.year, finished: m.finished, through: m.through,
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

/** A JSON file's text, whichever shell wrote it: Windows PowerShell 5.1's `>` writes UTF-16 with a byte order mark
 *  (PowerShell 7 and every other shell UTF-8), and an editor may leave UTF-8's mark. UTF-16 without a mark is told by
 *  the zero beside its first character. UTF-16 is two bytes a unit: a file of an odd number of them was cut short,
 *  and is refused rather than read without its last byte. */
export function textOf(bytes) {
  if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) return bytes.toString('utf8', 3);
  const two = bytes.length >= 2, mark = two && ((bytes[0] === 0xFF && bytes[1] === 0xFE) || (bytes[0] === 0xFE && bytes[1] === 0xFF));
  const le = two && (mark ? bytes[0] === 0xFF : bytes[0] && !bytes[1]), be = two && (mark ? bytes[0] === 0xFE : !bytes[0] && bytes[1]);
  if (!le && !be) return bytes.toString('utf8');
  if (bytes.length % 2) throw new Error(`UTF-16 of an odd number of bytes (${bytes.length}): the file was cut short or damaged. Write it again`);
  const units = bytes.subarray(mark ? 2 : 0);
  return le ? units.toString('utf16le') : Buffer.from(units).swap16().toString('utf16le');
}
/** A year's data from its JSON file, or from that file's bytes (throws a SyntaxError for a file that is not JSON, and
 *  yearData's own). A file that holds npx's install question, which `>` catches without -y, is named as such. */
export function yearOf(bytes) {
  const text = textOf(bytes);
  if (/^\s*Need to install the following packages:/.test(text)) throw new Error(`npx's install question, not a year: with \`>\`, npx asks it in the file; ${HOW}`);
  return yearData(JSON.parse(text));
}
export const readYear = (file) => yearOf(readFileSync(file));

/** The line a run prints: whose year, how far it goes, its total. */
export const summary = (d) => `@${d.login}, ${d.year}${d.finished ? '' : ` so far (through ${d.through})`}: ${d.total} contributions over ${d.counts.length} days, ${d.repos.length} repositories, ${d.languages.length} languages`;

if (process.argv[1] && import.meta.url.endsWith('/' + basename(process.argv[1]))) {
  const args = process.argv.slice(2), at = args.indexOf('--out');
  const out = at >= 0 ? args.splice(at, 2)[1] : 'year-data.js';
  if (args.length !== 1 || !out || args[0].startsWith('--')) { console.error('usage: node year.mjs <year.json> [--out year-data.js]'); process.exit(2); }
  let data;
  try { data = readYear(resolve(args[0])); } catch (e) {
    console.error(`error: ${args[0]}: ${e instanceof SyntaxError ? `not JSON (${e.message}): ${HOW}` : e.message}`); process.exit(1);
  }
  try { writeFileSync(resolve(out), `window.YEAR = ${JSON.stringify(data)};\n`); } catch (e) { console.error(`error: ${e.message}`); process.exit(1); }
  console.log(`${summary(data)} → ${out}`);
}
