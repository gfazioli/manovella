'use client';

import { CopyButton } from '@mantine/core';
import { IconCheck, IconCopy } from '@/components/Icons/Icons';

export interface InstallLineProps {
  /** The commands, one a line, shown after a `$ ` that is not copied */
  lines: string[];
  label?: string;
}

/**
 * The install block: the commands, each after a `$ ` the copy leaves out, and a copy button that
 * shows a check for 1.6 s; a screen reader hears "Copied".
 */
export function InstallLine({ lines, label = 'Install commands' }: InstallLineProps) {
  return (
    <div className="term" role="group" aria-label={label}>
      <pre>
        <code>
          {lines.map((line, index) => (
            <span key={line}>
              <span className="p">$ </span>
              {line}
              {index < lines.length - 1 && '\n'}
            </span>
          ))}
        </code>
      </pre>
      <CopyButton value={lines.join('\n')} timeout={1600}>
        {({ copied, copy }) => (
          <>
            <button
              type="button"
              className="copy"
              onClick={copy}
              data-done={copied || undefined}
              aria-label={`Copy the ${label.toLowerCase()}`}
            >
              {copied ? <IconCheck /> : <IconCopy />}
            </button>
            <span className="sr" aria-live="polite">
              {copied ? 'Copied' : ''}
            </span>
          </>
        )}
      </CopyButton>
    </div>
  );
}
