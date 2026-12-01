import { isValidElement } from 'react';
import { copyableCode } from '@/lib/docs/copyable-code';
import { highlightCode, normalizeCode } from '@/lib/mdx/highlight';
import { IconFile, IconTerm } from '@/components/Icons/Icons';
import { CopyCode } from './CopyCode';
import classes from './CodeBlock.module.css';

const SHELLS = new Set(['sh', 'bash', 'shell', 'zsh', 'shellscript']);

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
 * The `pre` of an MDX code block: highlighted here, on the server at build time.
 */
export async function CodeBlock({ children, ...props }: PreProps) {
  const language = props['data-language'];
  const meta = props['data-meta'];
  const code = normalizeCode(codeText(children));
  const html = await highlightCode(code, language, meta);
  const { fileName } = parseMeta(meta);
  const shell = language !== undefined && SHELLS.has(language);
  const label = fileName ?? (shell ? 'Terminal' : (language ?? 'Code'));

  // Its head (the fence's title, "Terminal" for a shell, or its language) and the code, served as
  // HTML; only the copy button runs in the browser. Code stays out of the search index.
  return (
    <div className={classes.root} data-pagefind-ignore>
      <div className={classes.head}>
        {shell && !fileName ? <IconTerm /> : <IconFile />}
        <span>{label}</span>
        <CopyCode code={copyableCode(code, language)} />
      </div>
      <pre className={classes.pre}>
        {html === null ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: html }} />}
      </pre>
    </div>
  );
}
