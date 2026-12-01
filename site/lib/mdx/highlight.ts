import { transformerMetaHighlight } from '@shikijs/transformers';
import {
  bundledLanguages,
  createHighlighter,
  type BundledLanguage,
  type Highlighter,
  type ThemeRegistrationRaw,
} from 'shiki';

/**
 * Build-time syntax highlighting with Shiki, for the docs' code blocks.
 *
 * Every docs page is prerendered, so this runs once per code block during `next build` and the
 * browser downloads no highlighter at all. (Next.js keeps `shiki` out of the server bundle by
 * default and loads it with Node, so its WASM engine works as is.) Each token carries its colour
 * inline, from the one theme below.
 */

/**
 * The site is dark only: one theme, Manovella's, `manovella-night`. Keywords and commands lilac,
 * functions, flags and properties blue, strings green, numbers, constants and environment
 * variables amber, punctuation muted, comments a quiet italic.
 */
const MANOVELLA_NIGHT: ThemeRegistrationRaw = {
  name: 'manovella-night',
  type: 'dark',
  colors: { 'editor.foreground': '#F3F0F5', 'editor.background': '#0C0A1C' },
  settings: [
    { settings: { foreground: '#F3F0F5', background: '#0C0A1C' } },
    {
      scope: ['comment', 'punctuation.definition.comment'],
      settings: { foreground: '#8E82A8', fontStyle: 'italic' },
    },
    {
      scope: [
        'keyword',
        'storage',
        'storage.type',
        'entity.name.command',
        'support.function.builtin',
        'entity.name.tag',
      ],
      settings: { foreground: '#C9A6FF' },
    },
    {
      scope: [
        'entity.name.function',
        'support.function',
        'meta.function-call',
        'constant.other.option',
        'variable.other.property',
        'support.variable.property',
        'support.type.property-name',
        'meta.object-literal.key',
        'entity.other.attribute-name',
      ],
      settings: { foreground: '#9CC2FF' },
    },
    { scope: ['string', 'punctuation.definition.string'], settings: { foreground: '#8EE6C4' } },
    {
      scope: [
        'constant.numeric',
        'constant.language',
        'constant.character',
        'variable.other.assignment',
        'variable.other.normal',
        'variable.other.constant',
        'support.constant',
      ],
      settings: { foreground: '#FFC069' },
    },
    {
      scope: ['punctuation', 'keyword.operator', 'meta.brace'],
      settings: { foreground: '#B5A9C8' },
    },
  ],
};

const ALIASES: Record<string, BundledLanguage> = {
  js: 'javascript',
  ts: 'typescript',
  sh: 'shellscript',
  shell: 'shellscript',
  bash: 'shellscript',
  zsh: 'shellscript',
  md: 'markdown',
  yml: 'yaml',
};

let highlighter: Promise<Highlighter> | undefined;

function getHighlighter() {
  highlighter ??= createHighlighter({ themes: [MANOVELLA_NIGHT], langs: [] });
  return highlighter;
}

/**
 * Shiki's special `ansi` language colours a terminal's escape sequences (a command's own output,
 * a log): it is not in `bundledLanguages`, and without it the block shows the raw `ESC[38;5;76m`
 * characters, which Nextra's code blocks coloured.
 */
const ANSI = 'ansi';

function resolveLanguage(language: string | undefined): BundledLanguage | typeof ANSI | undefined {
  if (!language) {
    return undefined;
  }
  const name = language.toLowerCase();
  if (name === ANSI) {
    return ANSI;
  }
  if (name in ALIASES) {
    return ALIASES[name];
  }
  return name in bundledLanguages ? (name as BundledLanguage) : undefined;
}

/** The code as `CodeHighlight` shows it: no leading blank lines, no trailing whitespace. */
export function normalizeCode(code: string): string {
  return code.replace(/^\s*\n/, '').trimEnd();
}

/**
 * The inner HTML of the `<code>` element for this code, or `null` for a language Shiki does not
 * know (the block then renders as plain text). `meta` is the fence meta: `{4}` or `{2,5-7}`
 * highlights those lines.
 */
export async function highlightCode(
  code: string,
  language: string | undefined,
  meta?: string
): Promise<string | null> {
  const lang = resolveLanguage(language);
  if (!lang) {
    return null;
  }

  const shiki = await getHighlighter();
  if (lang !== ANSI && !shiki.getLoadedLanguages().includes(lang)) {
    await shiki.loadLanguage(lang);
  }

  const html = shiki.codeToHtml(code, {
    lang,
    theme: 'manovella-night',
    meta: { __raw: meta },
    transformers: [transformerMetaHighlight()],
  });

  // Keep what is inside <code>…</code>: CodeHighlight renders its own <pre> and <code>.
  const inner = html.match(/<code[^>]*>([\s\S]*)<\/code>/);
  return inner ? inner[1] : null;
}
