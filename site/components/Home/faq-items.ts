/**
 * The home's questions, written once: the FAQ section shows them, and the page's FAQPage
 * structured data is made from them at build time (`faqJsonLd`). An answer is HTML, the site's
 * own; a link in it is a plain one, to a docs address with its trailing slash.
 */
export interface FaqItem {
  question: string;
  /** HTML */
  answer: string;
}

export const FAQ: FaqItem[] = [
  {
    question: 'Is Manovella free?',
    answer:
      '<p>Yes. Manovella is free and MIT-licensed. If it saves you time, you can <a href="#sponsor">sponsor its development</a> or buy me a coffee.</p>',
  },
  {
    question: 'Is it an AI video generator?',
    answer:
      '<p>No. Your coding agent writes the film as code: one HTML canvas whose every frame is a pure function of time, <code>seek(t)</code>. Headless Chrome captures it frame by frame, sixteen subframes each, and ffmpeg blends and encodes them. No generative video model draws a frame.</p>',
  },
  {
    question: 'How is it different from other HTML-to-video tools?',
    answer:
      '<p>It is narrower on purpose. Many are general: any kind of video, a timeline editor, rendering in the cloud. Manovella makes films of your product, the same way every time: a pure function of time drawn on a canvas, motion blur on every frame, loops exact to the pixel, your UI rebuilt as vector, its sound heard before it is chosen, and every frame rendered on your own machine.</p>',
  },
  {
    question: 'Does it record my screen?',
    answer:
      "<p>No. Your product's UI is rebuilt as vector from its source: windows, menus, a cursor and real shortcuts, sharp at any resolution, never a screen recording.</p>",
  },
  {
    question: 'Can it show a physical product in 3D?',
    answer:
      '<p>Yes, since 1.26. The product&rsquo;s own model is drawn by three.js inside <code>seek(t)</code>, so it takes the engine&rsquo;s motion blur, looks and cuts; Blender, run headless, makes a model ready for the page and renders the hero shots three.js does not draw, such as glass or bounced light. It is for hardware, packaging or a hero object, never in place of the real UI, which is still rebuilt as vector. <a href="/docs/3d/">How 3D works</a>.</p>',
  },
  {
    question: 'What do I need to run it?',
    answer:
      "<p>macOS on Apple Silicon, Linux or Windows; Claude Code, Codex, Copilot CLI, Antigravity CLI or Gemini CLI; Node, ffmpeg and Google Chrome; and, optionally on a Mac, the Xcode Command Line Tools for the Studio's own window and the chip's thermometer. Voices are optional: Python 3.13 on a Mac (3.12 elsewhere) and a one-time setup, or a macOS voice. Blender (4.2 LTS or later) only to prepare a 3D model or render a hero shot.</p>",
  },
  {
    question: 'Does it run on Linux or Windows?',
    answer:
      '<p>Yes, since 1.22. The engine, the Studio and the renders run on Linux (Windows through WSL2 too) and on Windows, and CI runs them on both. macOS on Apple Silicon is still its home: the Studio\'s own window, the macOS voices and SF Pro are the Mac\'s, and the voice models run on MLX there and, all but Qwen3 (the Italian voice, Apple Silicon only), on PyTorch elsewhere, best on an NVIDIA GPU. <a href="/docs/#other-systems">What changes</a>.</p>',
  },
  {
    question: 'Does it work with Codex, Copilot CLI, Antigravity CLI or Gemini CLI?',
    answer:
      '<p>Yes. Codex CLI and GitHub Copilot CLI install the plugin from the same marketplace (since 1.22), Antigravity CLI installs this repository as a plugin (since 1.30), and Gemini CLI, which Google now serves only to a paid API key or a Code Assist licence, installs it as an extension. The engine is Node, Chrome and ffmpeg and the instructions are Agent Skills, so how good a film is follows the agent\'s model. <a href="/docs/#agents">How to install each</a>.</p>',
  },
  {
    question: 'Which files do I get?',
    answer:
      '<p><code>.mp4</code> (H.264 or HEVC), <code>.mov</code> (ProRes 422 HQ), <code>.webm</code> or <code>.gif</code>, in every aspect you ask for, with a cover per aspect and chapter marks for a long film. A transparent film (the look <code>transparent</code>, rendered with <code>ALPHA=1</code>) comes as <code>.mov</code> (ProRes 4444) or <code>.webm</code> (VP9 with alpha). <code>CHROMA=444</code> makes the <code>.mp4</code> a 4:4:4 master, and <code>deliver.mjs --for x</code> holds a file to X&rsquo;s upload limits, repairing frame rate and loudness on the delivered copy.</p>',
  },
  {
    question: 'Will a render overheat my Mac?',
    answer:
      '<p>A render is minutes of work, so the chip sets its pace: it starts on a third of the cores, adds workers while the chip stays cool, sheds them as it nears 80&nbsp;&deg;C, and a governor holds them all at 80&nbsp;&deg;C (without the Xcode Command Line Tools, it goes by how hot macOS says the Mac is).</p>',
  },
  {
    question: 'Can I use my own music and voice?',
    answer:
      '<p>Yes. Point Manovella at a music library, a folder of audio files, and the Studio lists its tracks: their beat is measured and the cuts land on it. A voice-over comes from a local voice model or a macOS voice, with subtitles. On request, sound effects are made in code from the film&rsquo;s own clicks and cuts, and each word of the voice-over is timed, so an action lands on the word that names it.</p>',
  },
  {
    question: 'Will it render something I did not ask for?',
    answer:
      '<p>No. A film is made when it is asked for, after you have seen the storyboards and the stills.</p>',
  },
  {
    question: 'Where do the finished films go?',
    answer:
      "<p>Where the project's own instructions keep finished media, else <code>&lt;name&gt;/</code> in the work folder, <code>~/Downloads</code> unless the Studio&rsquo;s Settings say otherwise. If you turn on <i>Deliver finished films into it too</i> in the Settings&rsquo; music library, they go to <code>&lt;library&gt;/&lt;Brand&gt;/video/&lt;name&gt;/</code> instead.</p>",
  },
];

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  deg: '°',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
  mdash: '—',
  ndash: '–',
  hellip: '…',
};

/** The text of an HTML fragment, as a search engine reads it: tags out, entities decoded. */
export function plainText(html: string): string {
  // again until nothing changes: one pass can join two halves of a tag into a new one
  let text = html;
  for (let before = ''; before !== text;) {
    before = text;
    text = text.replace(/<[^>]+>/g, '');
  }
  return text
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (match, entity: string) =>
      entity[0] === '#'
        ? String.fromCodePoint(
            entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : +entity.slice(1)
          )
        : (ENTITIES[entity] ?? match)
    )
    .replace(/\s+/g, ' ')
    .trim();
}

/** The home's FAQPage structured data, from the same questions. */
export function faqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map(({ question, answer }) => ({
      '@type': 'Question',
      name: plainText(question),
      acceptedAnswer: { '@type': 'Answer', text: plainText(answer) },
    })),
  };
}
