import Link from 'next/link';

/** The home's bar: its brand arrives once the hero's logo has gone under it (HomeEffects). */
export function HomeNav() {
  return (
    <nav className="nav" aria-label="Primary">
      <div className="nav-in">
        <a className="nav-brand" href="#top">
          <img src="/logo-mark.svg" alt="" width={28} height={28} />
          <span>Manovella</span>
        </a>
        <div className="nav-links">
          <a className="wide" href="#apart">
            Features
          </a>
          <a className="wide" href="#studio">
            Studio
          </a>
          <Link href="/docs">Docs</Link>
          <a className="wide" href="#faq">
            FAQ
          </a>
          <a
            className="nav-ic nav-gh"
            href="https://github.com/gfazioli/manovella"
            aria-label="Manovella on GitHub"
          >
            <svg aria-hidden="true">
              <use href="#i-github" />
            </svg>
            <span className="stars" data-stars="" hidden></span>
          </a>
          <a
            className="nav-ic wide"
            href="https://discord.gg/rdWu5yFCR6"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Join us on Discord"
          >
            <svg aria-hidden="true">
              <use href="#i-discord" />
            </svg>
          </a>
          <a
            className="nav-ic coffee wide"
            href="https://donate.stripe.com/fZu4gy4Tn3b1dgudGx0co00"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Buy me a coffee"
          >
            <svg aria-hidden="true">
              <use href="#i-coffee" />
            </svg>
          </a>
          <a className="cta" href="#sponsor">
            <span className="heart" aria-hidden="true">
              ♥
            </span>{' '}
            <span className="cta-word">Sponsor</span>
          </a>
        </div>
      </div>
    </nav>
  );
}
