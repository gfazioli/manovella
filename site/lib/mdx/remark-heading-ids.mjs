import GithubSlugger from 'github-slugger';

/**
 * Gives every heading its `id` from the text as written, before `remark-smartypants` turns `--`
 * into an em dash and straight quotes into curly ones. `rehype-slug` (which runs after, on the
 * smartened text) leaves an element that already has an id alone, so a heading such as
 * `## ASSEMBLY.H -- Main Include File` keeps the anchor `assemblyh----main-include-file` that
 * deep links already use, while its visible text still gets the typographic dash.
 *
 * Same slugger and the same document order as `rehype-slug`, so repeated headings get the same
 * `-1`, `-2` suffixes. It runs per page.
 *
 * A heading may name its own id, `## What it is \{#what\}` (the braces escaped: unescaped, MDX
 * reads them as an expression): the suffix is taken off the text and becomes the id. Manovella's
 * guide keeps every anchor its hand-written pages had, which links from outside the site use.
 * Two headings with one id fail the build.
 */
const EXPLICIT_ID = /\s*\{#([\w-]+)\}\s*$/;

function explicitId(node) {
  const last = node.children?.[node.children.length - 1];
  const match = last?.type === 'text' ? EXPLICIT_ID.exec(last.value) : null;
  if (!match) {
    return undefined;
  }
  last.value = last.value.slice(0, match.index);
  return match[1];
}

function textOf(node) {
  if (typeof node.value === 'string' && node.type !== 'html') {
    return node.value;
  }
  return Array.isArray(node.children) ? node.children.map(textOf).join('') : '';
}

export default function remarkHeadingIds() {
  return (tree) => {
    const slugger = new GithubSlugger();
    const seen = new Set();
    const walk = (node) => {
      if (node.type === 'heading') {
        const id = explicitId(node) ?? slugger.slug(textOf(node));
        if (seen.has(id)) {
          throw new Error(`two headings with the id "${id}"`);
        }
        seen.add(id);
        node.data = {
          ...node.data,
          hProperties: { ...node.data?.hProperties, id },
        };
        return;
      }
      if (Array.isArray(node.children)) {
        node.children.forEach(walk);
      }
    };
    walk(tree);
  };
}
