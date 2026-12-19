# Year reel: a GitHub year as a film

Read this when a brief says `"recipe": "year"`, or the user asks for a film of their year on GitHub
(a year in review, a wrapped): the data, the storyboard and the build. It is a Data story (§2) with
its page already written, `template/year.html`, so the storyboard is one, shown and agreed before
the build like any other; the stops of §0 and §6 hold. The sections it names (§0 to §8) are SKILL.md's.

## The data: one JSON file, read from disk

- **The file** is what `npx -y glancecard year <login> --json > year.json` prints (glancecard 1.1.0 or
  later): the model its year-in-review card draws, so the card and the film tell the same numbers.
  Give it with `-y`: without it, npx asks whether to install glancecard, into the file.
  The user runs it, with their own token in their own shell; **this skill never asks for a token,
  never calls GitHub and never runs that command for them**. The brief names the file
  (`year.source`, and `year.data`, its copy in `src/year.json`); with neither, ask for it and wait.
- **`node year.mjs year.json --out year-data.js`** (in `src/`) checks it is a year's model and
  writes `window.YEAR`, the script `year.html` loads (a page opened from disk may not fetch a JSON
  file). It prints whose year it is, through which day, and its total: say that line to the user.
  A file that is not the model exits 1 and says which fields are missing; so does one whose days
  are not every calendar day from 1 January to `through`, in order (the dates are not kept: a
  day's place is its date), or one in UTF-16 cut to an odd number of bytes. The avatar's address is
  left out: a page that loaded it would make a network call. The file is read in whichever
  encoding the shell wrote it: Windows PowerShell 5.1's `>` writes UTF-16, and that is a year too.
- **`window.YEAR`, as `year.html` reads it** (the model's own numbers, none recomputed; what the
  page can work out from these, the year's length, the weekday of 1 January, the days counted, is
  not written):

  | Field | What it is |
  | --- | --- |
  | `login`, `name` | Whose year (`name` is `null` when the profile has none). |
  | `year`, `finished`, `through` | The year, whether it is over, and the last day counted (`YYYY-MM-DD`). |
  | `counts`, `levels` | A number a day from 1 January to `through`, and GitHub's own level of each day (a string of `0` to `4`; quartiles of the busiest day when the model has no calendar). |
  | `total`, `commits`, `prs`, `issues`, `reviews` | The year's counters. |
  | `releases` | `{ count, repos }`. |
  | `stars` | Stars earned, `null` when they were not counted. |
  | `activeDays`, `longest`, `busiestDay`, `busiestMonth` | The highlights: `{ days, from, to }`, `{ day, count }`, `{ month, count }`, each `null` when the year has none. |
  | `months` | Twelve of `{ count, future }`. |
  | `repos`, `languages` | `[{ label, commits, color, language }]` by commits, and `[{ name, color, count }]`. |
- **Every number on screen is the file's own.** Nothing is recomputed, rounded up or filled in: a
  count the file does not hold (the stars, when glancecard was run without them) gives its place
  to one it does (the issues opened), and a scene with nothing to show is left out.
- **A year still running** (`finished: false`: glancecard reviews the current year from 1 December)
  is told as such: the card reads "The year so far" and the day it was counted through, the totals
  say "so far", the days to come stay outlined and the months to come dashed. Never present it as
  the whole year, and make the film again from a fresh file once the year is over.
- `template/year.json` is the kit's sample, a made-up account (Acme): for the template, the Studio
  and the tests, never in a film.

## The storyboard

Six scenes, each optional (`year.scenes` in the brief, `SETUP.scenes` in the page), always in this
order, sharing the film's length by weight. At 20 s:

| Scene | About | What happens |
| --- | --- | --- |
| the card | 1.1 s | The film opens on the closing card at rest: the loop point. |
| `calendar` | 5.3 s | The year's days fill one by one, in GitHub's own levels, while the contributions count up beside the date reached. 16:9: the strip of weeks; 1:1 and 9:16: twelve months. |
| `counters` | 3.7 s | Contributions, large; commits, pull requests, releases and stars earned count up on four tiles. |
| `months` | 3.2 s | Twelve bars grow; the busiest month is named with its count. |
| `repos` | 3.7 s | The repositories that took the most commits, each bar in its language's colour, and the languages by commits. |
| `highlights` | 3.2 s | The longest streak with its dates, the busiest day, the days with a contribution. |
| `closing` | 2.4 s | The card: the year, the login on the brand's colour, the whole calendar, the total. |

- **The loop**: the film opens on the closing card exactly as it ends on it, so `loopcheck` prints
  PSNR inf in every aspect. Without `closing` the film starts on its first scene and is not a loop
  (`PROMO_META.loop` is false): say so when the brief leaves it out of a 1:1 cut meant to loop.
- **Length**: 20 s by default, and what a film needs is **the page's own plan's to say**
  (`template/year-plan.js`: `year.html` lays the film by it, and the Studio and its brief check
  ask the same file, so on the film's own cut the three cannot disagree). Each scene's title has
  to be up, whole, for `layoutcheck`'s reading time (half a second and 0.3 s a word) between the
  cut in and the cut out. With the kit's titles and `rise`, the recipe's headline: **15 s and longer take every
  scene** (12 s is the least); **10 s takes any four**, and five when the highlights and the
  closing card are both among them; **6 s takes any two**, and three when two of them are the
  months, the highlights or the closing card.
  - The Studio says under Scenes what the ones chosen need (the shortest whole second that
    reads), holds Continue and Create brief under it, and refuses a shorter brief in words. It
    counts the scenes the film will show, so not one the year's file has nothing for, in the
    headline style chosen. By hand, ask the plan (`YEAR_PLAN.fits({ duration, scenes, style })`,
    `YEAR_PLAN.shortest(…)`) or the page: `PROMO_META.tight` names the scenes too short.
  - The scenes share the length by weight, and one whose share is short of what its title needs
    takes that from the others (at 20 s with every scene none does). Any length starts, loops and
    seeks exactly: a scene too short for its own pace plays faster, so every number still stops on
    its value before the cut, and a cut takes half of a scene it joins at most (under 0.15 s the two
    scenes just cut).
  - **Faster titles.** When the length cannot give every title its time at the style's own speed,
    the titles arrive faster, all of them alike, by as little as it takes and twice as fast at
    most (`PROMO_META.titlePace`, `type.js`'s `pace`): the same look, only quicker, and a film that
    reads at the style's own speed is not touched. The plan knows how long each style takes to
    have a title whole (`type` and `flap` write it letter by letter, `wipe` and `decode` uncover
    it), so every scene together needs 12 s in `rise`, 13 s in `wipe`, `flap`, `decode` and
    `odometer`, 14 s in `type`; at 15 s only `type` is quicker (1.3 times), at 20 s none.
  - Under that there is not enough for every title: the page keeps its weights, names the scenes
    too short in `PROMO_META.tight`, warns on the console, and `layoutcheck` fails it on reading
    time. Say so and make it longer or drop scenes, never ship it unread.
  - The page counts its titles as `COPY` has them; the Studio, before the film has words of its
    own, the kit's (one to four words). A title reworded or translated longer needs 0.3 s a word
    more: look at `PROMO_META.tight` on the built page, and run `layoutcheck` as for any film.
  - The same for a cut set by hand: the Studio and its check count the film's own 0.6 s, the page
    its `SETUP.cut`, so with none (`#cut=cut`) or one of 1 s the page calls short a few films the
    Studio took (about 70 of 21,924 tried, all of 12 s or less).
- **Three layouts, never a crop**: `#aspect=16:9`, `1:1` or `9:16` on one page. The vertical one
  keeps what it says inside what Reels and Shorts both leave clear of their own interface
  (`layoutcheck`'s bands: at rest nothing is right of x 888 or below y 1248 of 1080 × 1920); only
  the backdrop and the year's numeral, faint, fill the room under it, where the platform writes.
- **Signature move**: the calendar filling. It is GitHub's own picture of a year, which is why it
  opens the film and comes back whole on the card.

## The build

1. Copy `template/year.html`, `year-plan.js`, `film.js`, `fx.js`, `type.js` and `scripts/year.mjs` into `src/` with
   the scripts every film takes (§5, `references/files.md`), then `node year.mjs year.json`.
2. **`SETUP`, at the top of the page, from the brief**: `duration`, `scenes` (`year.scenes`),
   `short` (`resolution`), `fps`, `look`, `cut` (`motion.transition`, with its `dur`),
   `headline` (`motion.text`: any style that takes a plain line; `swap` needs words of its own).
   Then `C`, the brand's colours (§1: the accent paints the calendar, the bars and the login's
   pill; the languages keep the colours the data gives them), and `DISPLAY`, `BODY` and `FACES`
   from `type` (`references/brief.md`). `COPY` holds every word the film writes that is not the
   data's: translate or reword there, in the film's language.
3. **The cut**: `push` by default. With `fade`, `dip`, `push`, `frost`, `snap`, `tiles` or a
   shader kind the backdrop stays still behind the scenes and only the data travels; any other
   kind lays one scene over the other, so every scene then draws the backdrop itself. A plain
   `fade` between two scenes on one backdrop moves too little for `motioncheck` in 1:1 and 9:16.
4. **Stills, then the checks, per aspect** (§6): `PAGE='year.html#aspect=9:16' node render.mjs
   sheet sheet-916`, `contact.mjs`, then `layoutcheck.mjs`, `motioncheck.mjs`, `loopcheck` and
   `seekcheck` with the same page and hash. The sheet has one still the timeline does not name,
   `calendar filled`: the scene's own checkpoint falls while it is still filling.
5. **Sound** as for any film (`references/music.md`, `references/voice.md`): a track's beat
   through `beats.mjs`, a voice through a `story.json` of a sentence a scene. The page keeps its
   own clock, the scenes' weights; a voice that sets the clock is a rebuild on `FILM.narrated`.
6. Render each aspect as its own film, one at a time (§7), and deliver them together (§8):
   `PAGE='year.html#aspect=1:1' SUB=16 node render.mjs video ../<name>-square.mp4`.

## Traps

- **Large numbers go through a canvas of their own.** Chrome draws type of about 160 to 256 device
  pixels through an atlas of paths, and a few of its edge pixels then depend on what was drawn
  before: `seekcheck` measured 97 dB on the counters' number. `T()` in the page draws type of that
  size on a canvas the CPU rasterizes and lays it on the frame pixel for pixel. Keep new text on
  `T()` and `TN()`, never a bare `fillText`.
- **A long login or a seven-figure year** is set smaller to fit (`sized()`, the card's login), and a
  repository's name is cut with an ellipsis: look at the stills of the user's own data, not the sample's.
- **The look**: the data sits on plates, a scrim on a dark look and a sheet on a light one, so it
  reads on any of them; the headline and the large numbers are on the backdrop itself, in the look's
  ink. Check the looks sheet (§4) on the counters' still, where the most type is off a plate.
