import type { MDXComponents } from 'mdx/types';
import { Callout } from '@/components/docs';
import { mdxElements } from '@/components/docs/MdxElements/MdxElements';
import { FilmLoop } from '@/components/FilmLoop/FilmLoop';
import { Lead } from '@/components/guide/Lead';
import { No, Part, Yes } from '@/components/guide/Mark';
import { Pick, Picks } from '@/components/guide/Picks';
import { Release } from '@/components/guide/Release';
import { Shot } from '@/components/guide/Shot';
import { AsksTable, CompareTable, PlainTable } from '@/components/guide/TableKind';

/**
 * Required by `@next/mdx` in the App Router: the components every MDX page renders its HTML
 * with (see `components/docs/MdxElements` for the mapping to Mantine), and the guide's own, which
 * a page uses without importing them.
 */
export function useMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...mdxElements,
    Callout,
    FilmLoop,
    Lead,
    Release,
    Shot,
    AsksTable,
    CompareTable,
    PlainTable,
    Picks,
    Pick,
    Yes,
    Part,
    No,
    ...components,
  };
}
