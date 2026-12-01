import Link from 'next/link';
import { IconBook, IconDiscord } from '@/components/Icons/Icons';
import config from '@/config';
import { CLAUDE_INSTALL } from './install-commands';
import { InstallLine } from './InstallLine';

/** The closing call: the app icon, a line, the install commands, the docs and the Discord. */
export function ClosingCall() {
  return (
    <div className="wrap">
      <section className="cta" data-reveal="lift" aria-labelledby="cta-h">
        <img
          src="/logo-256.png"
          srcSet="/logo-256.png 1x, /logo-512.png 2x"
          width={112}
          height={112}
          loading="lazy"
          alt="Manovella: a 1920s movie camera with two film reels and a violet hand crank"
        />
        <h2 id="cta-h">Your product, on stage.</h2>
        <p>Free and MIT-licensed. Two lines to install, then ask for a film.</p>
        <InstallLine lines={CLAUDE_INSTALL} />
        <div className="hero-actions">
          <Link className="btn btn-fill" href="/docs">
            <IconBook />
            Read the docs
          </Link>
          <a
            className="btn btn-ghost"
            href={config.links.discord}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconDiscord />
            Join the Discord
          </a>
        </div>
      </section>
    </div>
  );
}
