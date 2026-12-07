import Link from 'next/link';
import { IconArrow, IconBook } from '@/components/Icons/Icons';
import { VERSION } from '@/config';
import { CLAUDE_INSTALL } from './install-commands';
import { InstallLine } from './InstallLine';
import { LivePlayer } from './LivePlayer';
import { StarButton } from './StarButton';

/**
 * The hero: the version's pill, the claim (the page's h1, its LCP candidate: no entrance, nothing in
 * its row moves), the lede, the install commands and two buttons; then the engine, live, as the
 * hero's picture, and the agents it runs in.
 */
export function Hero() {
  return (
    <div className="hero">
      <div className="hero-light" aria-hidden="true" />
      <div className="wrap hero-top">
        <div className="hero-l">
          {VERSION && (
            <Link className="pill" href="/docs/releases">
              <b>v{VERSION}</b> See what’s new <IconArrow />
            </Link>
          )}
          <h1>
            Product films,
            <br />
            <span className="hl">written as code</span>
          </h1>
        </div>
        <div className="hero-r">
          <p className="lede">
            A plugin for <b>Claude Code</b>, <b>Codex</b>, <b>Copilot CLI</b> and{' '}
            <b>Antigravity CLI</b> that makes promo, launch, release and tutorial films of your
            product, on your own machine.
          </p>
          <InstallLine lines={CLAUDE_INSTALL} />
          <div className="hero-actions">
            <Link className="btn btn-fill" href="/docs">
              <IconBook />
              Read the docs
            </Link>
            <StarButton />
          </div>
        </div>
      </div>
      <LivePlayer />
    </div>
  );
}
