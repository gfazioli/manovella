'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader, Mark } from '@mantine/core';
import { IconSearch } from '@/components/Icons/Icons';
import { useDebouncedValue } from '@mantine/hooks';
import { Spotlight } from '@mantine/spotlight';
import { normalizeRoute } from '@/lib/docs/routes';
import { loadPagefind, resetPagefind, toRouterUrl, type PagefindResultData } from './pagefind';
import { selectFirstOnEnter } from './select-first-on-enter';
import classes from './DocsSearch.module.css';

const MAX_PAGES = 8;

/** Pagefind wraps matches in `<mark>`; render them with Mantine's `Mark`, never as raw HTML. */
function Excerpt({ html }: { html: string }) {
  const parts = html.split(/(<mark>.*?<\/mark>)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('<mark>') ? (
          <Mark key={index}>{decode(part.slice(6, -7))}</Mark>
        ) : (
          decode(part)
        )
      )}
    </>
  );
}

function decode(text: string) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; results: PagefindResultData[] }
  | { status: 'unavailable' };

/**
 * The docs search: Mantine's `Spotlight` (⌘K or `/`) over the Pagefind index.
 * Each page is a group; its matching sections are the actions, with the matched words marked.
 */
export interface DocsSearchProps {
  /** Each docs page's sidebar group, by route (`lib/docs/search-groups.ts`) */
  groups: Record<string, string>;
}

export function DocsSearch({ groups }: DocsSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [debounced] = useDebouncedValue(query.trim(), 200);
  const [state, setState] = useState<State>({ status: 'idle' });

  useEffect(() => {
    if (debounced.length < 2) {
      setState({ status: 'idle' });
      return;
    }
    let current = true;
    setState({ status: 'loading' });
    loadPagefind()
      .then(async (pagefind) => {
        const search = await pagefind.search(debounced);
        const results = await Promise.all(
          search.results.slice(0, MAX_PAGES).map((result) => result.data())
        );
        if (current) {
          setState({ status: 'done', results });
        }
      })
      .catch(() => {
        resetPagefind();
        if (current) {
          setState({ status: 'unavailable' });
        }
      });
    return () => {
      current = false;
    };
  }, [debounced]);

  // A result on the page being read is a fragment navigation, not a route push: the router's push
  // fires no `hashchange`, which is what unfolds a release or opens a tab holding the heading.
  const go = (url: string) => {
    const next = toRouterUrl(url);
    const [path, hash] = next.split('#');
    if (hash && normalizeRoute(path) === normalizeRoute(window.location.pathname)) {
      window.location.hash = hash;
    } else {
      router.push(next);
    }
  };

  // The results by the sidebar's groups (Guide, Catalogue, Reference), in the order they came
  const byGroup = new Map<string, { url: string; title: string; excerpt: string }[]>();
  if (state.status === 'done') {
    for (const page of state.results) {
      const route = normalizeRoute(toRouterUrl(page.url));
      const group = groups[route] ?? 'Docs';
      const title = page.meta.title ?? page.url;
      // The page's own heading comes back as a section too: the page's entry covers it.
      const sections = page.sub_results.filter(
        (sub) => sub.url !== page.url && sub.title !== page.meta.title
      );
      const list = byGroup.get(group) ?? [];
      list.push({ url: page.url, title, excerpt: page.excerpt });
      for (const section of sections.slice(0, 3)) {
        list.push({
          url: section.url,
          title: `${title} · ${section.title}`,
          excerpt: section.excerpt,
        });
      }
      byGroup.set(group, list);
    }
  }

  return (
    <Spotlight.Root
      query={query}
      onQueryChange={setQuery}
      shortcut={['mod + K', '/']}
      scrollable
      maxHeight="52vh"
      size={640}
      yOffset="12vh"
      overlayProps={{ backgroundOpacity: 0.72, color: '#07060F', blur: 6 }}
      classNames={{
        content: classes.content,
        search: classes.search,
        actionsList: classes.list,
        actionsGroup: classes.group,
        action: classes.action,
        empty: classes.empty,
      }}
    >
      <Spotlight.Search
        placeholder="Search the docs"
        aria-label="Search the docs"
        onKeyDown={selectFirstOnEnter}
        leftSection={
          state.status === 'loading' ? <Loader size={18} /> : <IconSearch width={18} height={18} />
        }
        rightSection={<kbd>esc</kbd>}
        rightSectionPointerEvents="none"
        rightSectionWidth={56}
      />
      <Spotlight.ActionsList>
        {state.status === 'unavailable' && (
          <Spotlight.Empty>
            The search index is built by <code>yarn build</code>: run it once, then search again.
          </Spotlight.Empty>
        )}
        {state.status === 'done' && state.results.length === 0 && (
          <Spotlight.Empty>Nothing found for “{debounced}”</Spotlight.Empty>
        )}
        {[...byGroup].map(([group, items]) => (
          <Spotlight.ActionsGroup key={group} label={group}>
            {items.map((item) => (
              <Spotlight.Action key={item.url} onClick={() => go(item.url)}>
                <b className={classes.title}>{item.title}</b>
                <small className={classes.excerpt}>
                  <Excerpt html={item.excerpt} />
                </small>
              </Spotlight.Action>
            ))}
          </Spotlight.ActionsGroup>
        ))}
      </Spotlight.ActionsList>
      <Spotlight.Footer className={classes.footer}>
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> to move
        </span>
        <span>
          <kbd>↵</kbd> to open
        </span>
        <span className={classes.by}>Search by Pagefind</span>
      </Spotlight.Footer>
    </Spotlight.Root>
  );
}
