import Link from 'next/link';

/** The home's footer: the publisher's links, the sponsor wall, sharing, the legal line. */
export function HomeFooter() {
  return (
    <footer className="foot">
      <div className="foot-in">
        <div className="foot-cols">
          <div className="foot-brand">
            <a className="foot-logo" href="#top">
              <img src="/logo-mark.svg" alt="" width={40} height={40} loading="lazy" />
              <b>Manovella</b>
            </a>
            <p>
              Product films, written as code. Built by{' '}
              <a href="https://gfazioli.github.io/">Undolog</a>: follow me on X, join the Discord,
              or sponsor the work.
            </p>
            <div className="socials">
              <a href="https://github.com/gfazioli" aria-label="Giovambattista Fazioli on GitHub">
                <svg aria-hidden="true">
                  <use href="#i-github" />
                </svg>
              </a>
              <a
                href="https://twitter.com/gfazioli"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Giovambattista Fazioli on X"
              >
                <svg aria-hidden="true">
                  <use href="#i-x" />
                </svg>
              </a>
              <a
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
                href="https://it.linkedin.com/in/giovambattistafazioli"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Giovambattista Fazioli on LinkedIn"
              >
                <svg aria-hidden="true">
                  <use href="#i-linkedin" />
                </svg>
              </a>
            </div>
          </div>
          <nav className="foot-col" aria-label="Manovella">
            <h2>Manovella</h2>
            <ul>
              <li>
                <Link href="/docs">Docs</Link>
              </li>
              <li>
                <Link href="/docs/releases">Release notes</Link>
              </li>
              <li>
                <a href="#install">Install</a>
              </li>
              <li>
                <a href="#faq">Questions</a>
              </li>
              <li>
                <a href="#sponsor">Sponsor</a>
              </li>
            </ul>
          </nav>
          <nav className="foot-col" aria-label="Resources">
            <h2>Resources</h2>
            <ul>
              <li>
                <a href="https://github.com/gfazioli/manovella">Repository</a>
              </li>
              <li>
                <a href="https://github.com/gfazioli/manovella/issues">Issues</a>
              </li>
              <li>
                <a href="https://github.com/gfazioli/manovella/blob/main/LICENSE">License</a>
              </li>
              <li>
                <a href="https://discord.gg/rdWu5yFCR6" target="_blank" rel="noopener noreferrer">
                  Discord
                </a>
              </li>
              <li>
                <a href="https://undolog.com">Undolog blog</a>
              </li>
            </ul>
          </nav>
          <nav className="foot-col" aria-label="More from Undolog">
            <h2>More from Undolog</h2>
            <ul>
              <li>
                <a href="https://findergit.app">FinderGit</a>
              </li>
              <li>
                <a href="https://netfox.app">Netfox</a>
              </li>
              <li>
                <a href="https://lancetta.app">Lancetta</a>
              </li>
              <li>
                <a href="https://gfazioli.github.io/octoscope/">octoscope</a>
              </li>
              <li>
                <a href="https://gfazioli.github.io/glancecard/">Glancecard</a>
              </li>
              <li>
                <a href="https://gfazioli.github.io/">All projects</a>
              </li>
            </ul>
          </nav>
        </div>

        <div id="sponsor" className="support-card" data-reveal="lift">
          <div className="support-copy">
            <h2 className="support-title">
              <span className="heart" aria-hidden="true">
                ❤
              </span>{' '}
              Support Manovella
            </h2>
            <p>
              If my open-source work saves you or your team time, consider sponsoring its
              development. Sponsors get their name or logo featured here and across all my projects’
              documentation sites.
            </p>
          </div>
          <div className="support-actions">
            <div className="sponsor-wall">
              <a
                className="sponsor-item"
                href="https://github.com/kastov"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  className="sponsor-avatar"
                  src="https://github.com/kastov.png?size=112"
                  alt="kastov"
                  loading="lazy"
                  width={72}
                  height={72}
                />
                <span className="sponsor-name">kastov</span>
              </a>
              <a
                className="sponsor-item"
                href="https://github.com/guimazza"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  className="sponsor-avatar"
                  src="https://github.com/guimazza.png?size=112"
                  alt="guimazza"
                  loading="lazy"
                  width={72}
                  height={72}
                />
                <span className="sponsor-name">guimazza</span>
              </a>
              <a
                className="sponsor-item sponsor-slot"
                href="https://github.com/sponsors/gfazioli"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="sponsor-avatar" aria-hidden="true">
                  +
                </span>
                <span className="sponsor-name">Your logo here</span>
              </a>
            </div>
            <div className="sponsor-actions">
              <a
                href="https://github.com/sponsors/gfazioli"
                className="sponsor-btn"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span aria-hidden="true">❤</span> Become a sponsor
              </a>
              <a
                href="https://donate.stripe.com/fZu4gy4Tn3b1dgudGx0co00"
                className="sponsor-btn coffee-btn"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg aria-hidden="true">
                  <use href="#i-coffee" />
                </svg>{' '}
                Buy me a coffee
              </a>
            </div>
          </div>
        </div>

        <div className="share-row">
          <span className="share-label">Share Manovella</span>
          <a
            href="https://twitter.com/intent/tweet?text=Manovella%20-%20Product%20films%2C%20written%20as%20code&url=https%3A%2F%2Fmanovella.mov%2F"
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Share Manovella on X"
          >
            <svg aria-hidden="true">
              <use href="#i-x" />
            </svg>
          </a>
          <a
            href="https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fmanovella.mov%2F"
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Share Manovella on LinkedIn"
          >
            <svg aria-hidden="true">
              <use href="#i-linkedin" />
            </svg>
          </a>
          <a
            href="https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fmanovella.mov%2F"
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Share Manovella on Facebook"
          >
            <svg aria-hidden="true">
              <use href="#i-facebook" />
            </svg>
          </a>
          <a
            href="https://bsky.app/intent/compose?text=Manovella%20-%20Product%20films%2C%20written%20as%20code%20https%3A%2F%2Fmanovella.mov%2F"
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Share Manovella on Bluesky"
          >
            <svg aria-hidden="true">
              <use href="#i-bluesky" />
            </svg>
          </a>
          <a
            href="https://www.threads.net/intent/post?text=Manovella%20-%20Product%20films%2C%20written%20as%20code%20https%3A%2F%2Fmanovella.mov%2F"
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Share Manovella on Threads"
          >
            <svg aria-hidden="true">
              <use href="#i-threads" />
            </svg>
          </a>
        </div>

        <div className="foot-attribution">
          Made with <span className="heart">♥</span> by
          <a href="https://gfazioli.github.io/" target="_blank" rel="noopener noreferrer">
            Undolog
          </a>
          <span className="dot" aria-hidden="true">
            ·
          </span>{' '}
          MIT-licensed{' '}
          <span className="dot" aria-hidden="true">
            ·
          </span>{' '}
          Hosted on Vercel
        </div>
        <div className="foot-legal">
          © {new Date().getFullYear()} Undolog — Giovambattista&nbsp;Fazioli
          <span className="dot" aria-hidden="true">
            ·
          </span>
          <wbr />
          P.IVA&nbsp;12343751009
          <span className="dot" aria-hidden="true">
            ·
          </span>
          <wbr />
          <Link href="/docs/legal">Legal</Link>
          <span className="dot" aria-hidden="true">
            ·
          </span>
          <wbr />
          <Link href="/docs/privacy">Privacy</Link>
        </div>
        <div className="wordmark" aria-hidden="true">
          manovella<span>.</span>
        </div>
      </div>
    </footer>
  );
}
