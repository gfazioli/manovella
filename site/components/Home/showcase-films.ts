/**
 * The Showcase's films, the series "Made with Manovella.mov", in the series' order: the first is
 * on the stage when the page opens, and from two films on each gets a tab.
 *
 * To add a film: one entry in `FILMS`, and its media in `public/media/showcase/`, named by the
 * entry's `slug` (the page builds every path from it, `Showcase.tsx`):
 *
 *   <slug>-960.mp4            960 x 540   the 16:9 loop
 *   <slug>-640.mp4            640 x 360   the same, for a phone
 *   <slug>-640.jpg, <slug>-960.jpg, <slug>-1280.jpg   its poster, the film's frame 0
 *
 * and, when the entry has `vertical`, its 9:16 cut:
 *
 *   <slug>-vertical-432.mp4   432 x 768
 *   <slug>-vertical-432.jpg   its poster, the cut's frame 0
 *
 * The encodes are H.264 High, yuv420p, at the film's frame rate, without an audio track, with
 * faststart (level 3.1 for the 640, 4.0 for the other two: `Showcase.tsx` names them to the
 * browser); the posters go through ImageOptim. A YouTube id is left out until its video is
 * public: the link is then not drawn, and adding it later is one line. Only the ids: never a
 * title copied from YouTube.
 */
export interface ShowcaseFilm {
  /** Names the media files, the panel's and the tab's ids */
  slug: string;
  title: string;
  /** The look, in a few words */
  style: string;
  /** What happens in it and what it shows of the engine, one or two sentences */
  text: string;
  seconds: number;
  fps: number;
  /** The 16:9 master's size */
  wide: string;
  /** The 9:16 master's size: the film has a vertical cut, and its two media files */
  vertical?: string;
  sound: string;
  /** The lines on screen, as written in the film */
  says: string[];
  /** The poster's alt: the film's frame 0 */
  alt: string;
  /** YouTube's id of the 16:9 video */
  youtube?: string;
  /** YouTube's id of the Short, the 9:16 cut */
  short?: string;
}

/** YouTube's id of the series' playlist; empty, the section's link to it is not drawn */
export const PLAYLIST = 'PLQ-tsGVZJ2oQ';

export const FILMS: ShowcaseFilm[] = [
  {
    slug: 'checkered-ball',
    title: 'The checkered ball',
    style: 'A light set, a grid in perspective, serif headlines',
    text: 'A red-and-white checkered ball bounces over a floor of grid lines. One freeze counts the sixteen subframes behind its blur, and the film ends on the frame it began with, so it loops with no seam.',
    seconds: 7.7,
    fps: 60,
    wide: '1920 × 1080',
    vertical: '1080 × 1920',
    sound: 'Music only, no voice',
    says: ['Real motion blur.', 'Loops exact to the pixel.'],
    alt: 'The first frame of The checkered ball: the Manovella logo over manovella.mov, on a light lavender set crossed by a purple grid',
    youtube: 'CQTRx6RaMPU',
    short: 'boA_hK3wv-Y',
  },
  {
    slug: 'logo-corner',
    title: 'The logo that hits the corner',
    style: 'A dark violet set, a thin frame, a mono counter',
    text: 'The Manovella logo bounces around the frame, a counter of seconds running in the top left. Before it gets there, a dashed line marks the corner it will hit and the time, t = 6.72 s, and it lands there at that moment; the film ends on the frame it began with, so it loops with no seam.',
    seconds: 9.6,
    fps: 60,
    wide: '1920 × 1080',
    vertical: '1080 × 1920',
    sound: 'Music only, no voice',
    says: ['Every frame is a function.', 'No timeline state, no timers.'],
    alt: 'The first frame of The logo that hits the corner: the Manovella logo beside manovella.mov, on a dark violet set framed by a thin line',
    youtube: 'HEjYt3uKzGM',
    short: '77bC-iFHM9s',
  },
  {
    slug: 'muybridge-horse',
    title: "Muybridge's galloping horse",
    style: 'A near-black set, a brass disc, a grainy sepia projection',
    text: "Muybridge's photographs of 1878 turn on a brass disc and run as a projection beside it, the horse and rider at a gallop. The disc spins up until both smear with motion blur, the camera pushes into the horse and back, and the film ends on the frame it began with, so it loops with no seam.",
    seconds: 11.5,
    fps: 60,
    wide: '1920 × 1080',
    vertical: '1080 × 1920',
    sound: 'Music only, no voice',
    says: ['Real motion blur.', 'Every frame is a function.'],
    alt: "The first frame of Muybridge's galloping horse: a brass disc with the horse's frames around its rim, a sepia projection of horse and rider at a gallop, the Manovella logo and manovella.mov, on a near-black set",
    youtube: '9Chdl3K3UsE',
    short: '_a01rpZ8d5Q',
  },
  {
    slug: 'film-reel-maze',
    title: 'The reel in the maze',
    style: 'A wooden maze on green baize, a purple reel, 3D by three.js',
    text: 'A purple reel rolls through a tilting wooden maze, winding up the film laid along its path, as two cranks on the box turn on the beat and tilt the board. The last frame of film goes in seen from above, and the film ends on the frame it began with, so it loops with no seam.',
    seconds: 9.6,
    fps: 60,
    wide: '1920 × 1080',
    vertical: '1080 × 1920',
    sound: 'Music only, no voice',
    says: ['Drawn by three.js inside seek(t).', 'Real motion blur.'],
    alt: 'The first frame of The reel in the maze: the Manovella logo, a purple film camera, over the name Manovella and manovella.mov, on green baize',
    youtube: 'WIKxhS-8y4U',
    short: 'zvro4OKDn48',
  },
  {
    slug: 'year-reel-2026',
    title: 'A year on GitHub',
    style: 'A dark mesh lit in orange, glass cards, big figures',
    text: "A real GitHub year, @gfazioli's 2026 so far: the contribution calendar fills day by day, then come the year in numbers, the months, the repositories the commits went to and the highlights. Every figure comes from the JSON glancecard prints, read by the Year reel recipe, and the film ends on the frame it began with, so it loops with no seam.",
    seconds: 20,
    fps: 60,
    wide: '1920 × 1080',
    vertical: '1080 × 1920',
    sound: 'Music only, no voice',
    says: ['2026, day by day', 'Where the commits went'],
    alt: "The first frame of A year on GitHub: its closing card, 2026 in large figures under The year so far, the handle @gfazioli, 27,234 contributions in 2026 so far, and the year's calendar in orange tiles, on a dark mesh lit in orange",
    youtube: 'OfK9WnP0ado',
    short: 'B-mg8lnFIfU',
  },
];
