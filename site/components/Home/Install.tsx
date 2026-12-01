'use client';

import Link from 'next/link';
import { useState } from 'react';
import { IconTerm } from '@/components/Icons/Icons';
import { Chapter } from './Chapter';
import { CLAUDE_INSTALL } from './install-commands';
import { InstallLine } from './InstallLine';

/** A tab per agent; all four are in the served HTML, the others hidden */
const AGENTS = [
  { key: 'claude', name: 'Claude Code', lines: CLAUDE_INSTALL },
  {
    key: 'codex',
    name: 'Codex CLI',
    lines: [
      'codex plugin marketplace add gfazioli/manovella',
      'codex plugin add manovella@manovella',
    ],
  },
  {
    key: 'copilot',
    name: 'Copilot CLI',
    lines: [
      'copilot plugin marketplace add gfazioli/manovella',
      'copilot plugin install manovella@manovella',
    ],
  },
  {
    key: 'gemini',
    name: 'Gemini CLI',
    lines: ['gemini extensions install https://github.com/gfazioli/manovella'],
  },
];

/** Install and requirements: the commands by agent, then what to ask, then what it needs. */
export function Install() {
  const [agent, setAgent] = useState('claude');
  const keys = AGENTS.map((a) => a.key);
  const onKeyDown = (event: React.KeyboardEvent) => {
    const i = keys.indexOf(agent);
    const to = (
      { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: keys.length - 1 } as Record<
        string,
        number
      >
    )[event.key];
    if (to === undefined) {
      return;
    }
    event.preventDefault();
    const key = keys[(to + keys.length) % keys.length];
    setAgent(key);
    document.getElementById(`agent-${key}`)?.focus();
  };

  return (
    <section className="sec wrap" id="install" aria-labelledby="install-h">
      <Chapter n="06">Install</Chapter>
      <h2 className="t" id="install-h" data-reveal>
        Install and requirements
      </h2>
      <div className="inst">
        <div data-reveal>
          <div className="seg" role="tablist" aria-label="Coding agent" onKeyDown={onKeyDown}>
            {AGENTS.map((a) => (
              <button
                key={a.key}
                type="button"
                role="tab"
                id={`agent-${a.key}`}
                aria-selected={a.key === agent}
                aria-controls={`install-${a.key}`}
                tabIndex={a.key === agent ? 0 : -1}
                onClick={() => setAgent(a.key)}
              >
                {a.name}
              </button>
            ))}
          </div>
          {AGENTS.map((a) => (
            <div
              key={a.key}
              id={`install-${a.key}`}
              role="tabpanel"
              aria-labelledby={`agent-${a.key}`}
              hidden={a.key !== agent}
            >
              <InstallLine lines={a.lines} label={`${a.name} install commands`} />
            </div>
          ))}
          <p className="agents-more">
            <Link className="link" href="/docs#agents">
              What each agent needs →
            </Link>
          </p>
          <details className="more">
            <summary>Keeping it up to date</summary>
            <p>
              To update by hand: <code>claude plugin marketplace update manovella</code>, then{' '}
              <code>claude plugin update manovella@manovella</code>. Or declare it in{' '}
              <code>~/.claude/settings.json</code> (merged into what is there) and Claude Code keeps
              the plugin current:{' '}
              <code>
                {
                  '{ "extraKnownMarketplaces": { "manovella": { "source": { "source": "github", "repo": "gfazioli/manovella" }, "autoUpdate": true } } }'
                }
              </code>
              .
            </p>
          </details>
        </div>
        <div className="ask" data-reveal>
          <span className="ask-l">
            <IconTerm />
            Then ask
          </span>
          <p className="ask-q">“a 15 s promo loop of acme.app, 16:9 and 9:16, with our music”</p>
          <p className="ask-s">
            or open <code>/manovella:studio</code>. The{' '}
            <Link className="link" href="/docs">
              docs
            </Link>{' '}
            take it from there.
          </p>
        </div>
      </div>
      <h3 className="req-h" data-reveal>
        Requirements
      </h3>
      <ul className="req" data-scope data-stagger>
        <li className="need" data-reveal>
          <span className="k need">required</span>
          <b>macOS on Apple Silicon</b>, or{' '}
          <Link className="link" href="/docs#other-systems">
            Linux and Windows
          </Link>
          , with Claude Code, Codex, Copilot CLI or Gemini CLI.
        </li>
        <li className="need" data-reveal>
          <span className="k need">required</span>
          <b>Node</b> (tested with 24.3), <b>ffmpeg</b> (tested with 9.0.2) and <b>Google Chrome</b>
          , which the renderer drives through <code>playwright-core</code> installed in each film's
          work folder: nothing else is downloaded. With Homebrew:{' '}
          <code>brew install node ffmpeg</code>.
        </li>
        <li data-reveal>
          <span className="k">optional</span>
          <b>Xcode Command Line Tools</b> (<code>swiftc</code>): for the Studio's own window and the
          chip's thermometer. Without them the Studio opens in a Chrome app window, and renders are
          held on macOS's thermal state.
        </li>
        <li data-reveal>
          <span className="k">optional</span>
          <b>Blender</b> (4.2 LTS or later): only to make a 3D model ready for a film or to render a
          hero shot. A model that is already a GLB without Draco or meshopt compression needs none:
          three.js is in the kit. A compressed one, or any other format, goes through Blender.
        </li>
        <li data-reveal>
          <span className="k">optional</span>
          <b>Voices</b>: Python 3.13 on a Mac (3.12 elsewhere) and a one-time voice setup. Without
          them a film speaks with a macOS voice, or not at all.
        </li>
      </ul>
    </section>
  );
}
