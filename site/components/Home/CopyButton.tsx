'use client';

import { useState } from 'react';

/** Copies the hero's install commands as the page shows them, without their prompts. */
export function CopyButton() {
  const [label, setLabel] = useState('Copy');

  const copy = async () => {
    const commands = document.getElementById('install-cmd')!;
    try {
      await navigator.clipboard.writeText(commands.textContent!.replace(/^\$ /gm, ''));
      setLabel('Copied');
    } catch {
      const range = document.createRange();
      range.selectNodeContents(commands);
      const selection = getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      setLabel('Press Ctrl+C');
    }
    setTimeout(() => setLabel('Copy'), 1800);
  };

  return (
    <button
      type="button"
      className="copy"
      id="copy"
      aria-label="Copy the install commands"
      onClick={copy}
    >
      {label}
    </button>
  );
}
