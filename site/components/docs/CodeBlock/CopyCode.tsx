'use client';

import { CopyButton } from '@mantine/core';
import { IconCheck, IconCopy } from '@/components/Icons/Icons';
import classes from './CodeBlock.module.css';

/** A code block's copy button: a check for 1.6 s once the code is on the clipboard. */
export function CopyCode({ code }: { code: string }) {
  return (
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
  );
}
