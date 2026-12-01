import { isValidElement } from 'react';
import { copyableCode } from '@/lib/docs/copyable-code';
import { highlightCode, normalizeCode } from '@/lib/mdx/highlight';
import { CodeBlockClient } from './CodeBlockClient';

type PreProps = React.ComponentPropsWithoutRef<'pre'> & {
  'data-meta'?: string;
  'data-language'?: string;
};

function codeText(children: React.ReactNode): string {
  if (isValidElement<{ children?: React.ReactNode }>(children)) {
    const inner = children.props.children;
    return typeof inner === 'string' ? inner : Array.isArray(inner) ? inner.join('') : '';
  }
  return typeof children === 'string' ? children : '';
}

/**
 * Reads the fence meta Nextra understands: `filename="…"` (or `title="…"`) for the block's head.
 * `copy` needs nothing: every block has a copy button. `{4}` is handled by the highlighter.
 */
function parseMeta(meta: string | undefined) {
  return { fileName: meta?.match(/(?:filename|title)="([^"]*)"/)?.[1] };
}

/**
 * The `pre` of an MDX code block: highlighted here, on the server at build time, and drawn by
 * `CodeBlockClient`.
 */
export async function CodeBlock({ children, ...props }: PreProps) {
  const language = props['data-language'];
  const meta = props['data-meta'];
  const code = normalizeCode(codeText(children));
  const html = await highlightCode(code, language, meta);
  const { fileName } = parseMeta(meta);

  return (
    <CodeBlockClient
      code={copyableCode(code, language)}
      html={html}
      language={language}
      fileName={fileName}
    />
  );
}
