import type { DocsNode, DocsPage } from './types';

/**
 * Each docs page's group, as the sidebar labels it (the separator above it: Guide, Catalogue,
 * Reference), by route; a page outside the sidebar (Legal, Privacy) takes its front matter's
 * eyebrow when it has one, else none. The search groups its results by these, and a page's crumbs
 * name it.
 */
export function searchGroups(tree: DocsNode[], pages: DocsPage[]): Record<string, string> {
  const groups: Record<string, string> = {};
  let group = '';
  const walk = (nodes: DocsNode[]) => {
    for (const node of nodes) {
      if (node.kind === 'separator') {
        group = typeof node.title === 'string' ? node.title : '';
      } else if (node.kind === 'page' && group) {
        groups[node.route] = group;
      } else if (node.kind === 'folder') {
        walk(node.children);
      }
    }
  };
  walk(tree);
  for (const page of pages) {
    groups[page.route] ??= 'About';
  }
  return groups;
}
