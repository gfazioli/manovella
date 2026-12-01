'use client';

import { CopyButton } from '@mantine/core';
import { IconCheck, IconCopy, IconFile, IconTerm } from '@/components/Icons/Icons';
import classes from './CodeBlock.module.css';

export interface CodeBlockClientProps {
  code: string;
  /** Inner HTML of `<code>`, highlighted at build time; `null` renders the code as plain text */
  html: string | null;
  language?: string;
  fileName?: string;
}

const SHELLS = new Set(['sh', 'bash', 'shell', 'zsh', 'shellscript']);

/**
 * A code block: a head with the fence's title, "Terminal" for a shell or its language, and the
 * copy button; the code under it, highlighted at build time. Code is left out of the search index.
 */
export function CodeBlockClient({ code, html, language, fileName }: CodeBlockClientProps) {
  const shell = language !== undefined && SHELLS.has(language);
  const label = fileName ?? (shell ? 'Terminal' : (language ?? 'Code'));
  return (
    <div className={classes.root} data-pagefind-ignore>
      <div className={classes.head}>
        {shell && !fileName ? <IconTerm /> : <IconFile />}
        <span>{label}</span>
        <CopyButton value={code} timeout={1600}>
          {({ copied, copy }) => (
            <button
              type="button"
              className={classes.copy}
              onClick={copy}
              data-done={copied || undefined}
              aria-label={copied ? 'Copied' : 'Copy the code'}
            >
              {copied ? <IconCheck /> : <IconCopy />}
            </button>
          )}
        </CopyButton>
      </div>
      <pre className={classes.pre}>
        {html === null ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: html }} />}
      </pre>
    </div>
  );
}
