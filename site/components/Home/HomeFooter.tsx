import Link from 'next/link';
import {
  IconBluesky,
  IconCoffee,
  IconDiscord,
  IconFacebook,
  IconGithub,
  IconLinkedin,
  IconThreads,
  IconX,
} from '@/components/Icons/Icons';
import config from '@/config';
import './footer.css';

/** The sponsor wall: a new sponsor goes here */
const SPONSORS = ['kastov', 'guimazza', 'stid'];

const SHARE_TEXT = encodeURIComponent('Manovella - Product films, written as code');
const SHARE_URL = encodeURIComponent('https://manovella.mov/');

const SHARES = [
  {
    name: 'X',
    href: `https://twitter.com/intent/tweet?text=${SHARE_TEXT}&url=${SHARE_URL}`,
    icon: <IconX />,
  },
  {
    name: 'LinkedIn',
    href: `https://www.linkedin.com/sharing/share-offsite/?url=${SHARE_URL}`,
    icon: <IconLinkedin />,
  },
  {
    name: 'Facebook',
    href: `https://www.facebook.com/sharer/sharer.php?u=${SHARE_URL}`,
    icon: <IconFacebook />,
  },
  {
    name: 'Bluesky',
    href: `https://bsky.app/intent/compose?text=${SHARE_TEXT}%20${SHARE_URL}`,
    icon: <IconBluesky />,
  },
  {
    name: 'Threads',
    href: `https://www.threads.net/intent/post?text=${SHARE_TEXT}%20${SHARE_URL}`,
    icon: <IconThreads />,
  },
];

const blank = { target: '_blank', rel: 'noopener noreferrer' } as const;

/**
 * The site footer, under the home and the 404 page: the publisher's columns, the sponsor card
 * (`#sponsor`), sharing, the two legal lines, the wordmark.
 */
export function HomeFooter() {
  const { brand, owner, vatNumber } = config.legal;
  return (
    <div className="home">
      <footer className="foot">
        <div className="wrap foot-in">
          <div className="foot-cols">
            <div className="foot-brand">
              <Link className="foot-logo" href="/">
                <img src="/logo-mark.svg" alt="" width={40} height={40} loading="lazy" />
                Manovella
              </Link>
              <p>
                Product films, written as code. Built by{' '}
                <a className="link" href={config.links.author}>
                  Undolog
                </a>
                : follow me on X, join the Discord, or sponsor the work.
              </p>
              <div className="socials">
                <a href="https://github.com/gfazioli" aria-label="Giovambattista Fazioli on GitHub">
                  <IconGithub />
                </a>
                <a
                  href="https://twitter.com/gfazioli"
                  {...blank}
                  aria-label="Giovambattista Fazioli on X"
                >
                  <IconX />
                </a>
                <a href={config.links.discord} {...blank} aria-label="Join us on Discord">
                  <IconDiscord />
                </a>
                <a
                  href="https://it.linkedin.com/in/giovambattistafazioli"
                  {...blank}
                  aria-label="Giovambattista Fazioli on LinkedIn"
                >
                  <IconLinkedin />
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
                  <Link href="/#install">Install</Link>
                </li>
                <li>
                  <Link href="/#faq">Questions</Link>
                </li>
                <li>
                  <Link href="/#sponsor">Sponsor</Link>
                </li>
              </ul>
            </nav>
            <nav className="foot-col" aria-label="Resources">
              <h2>Resources</h2>
              <ul>
                <li>
                  <a href={config.links.github}>Repository</a>
                </li>
                <li>
                  <a href={`${config.links.github}/issues`}>Issues</a>
                </li>
                <li>
                  <a href={`${config.links.github}/blob/main/LICENSE`}>License</a>
                </li>
                <li>
                  <a href={config.links.discord} {...blank}>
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
                  <a href={config.links.author}>All projects</a>
                </li>
              </ul>
            </nav>
          </div>

          <div className="support" id="sponsor" data-reveal="lift">
            <div>
              <h2>
                <span className="heart" aria-hidden="true">
                  ❤
                </span>{' '}
                Support Manovella
              </h2>
              <p>
                If my open-source work saves you or your team time, consider sponsoring its
                development. Sponsors get their name or logo featured here and across all my
                projects’ documentation sites.
              </p>
            </div>
            <div>
              <div className="wall">
                {SPONSORS.map((login) => (
                  <a key={login} className="sp" href={`https://github.com/${login}`} {...blank}>
                    <i>
                      <img
                        src={`https://github.com/${login}.png?size=112`}
                        alt={login}
                        width={56}
                        height={56}
                        loading="lazy"
                      />
                    </i>
                    {login}
                  </a>
                ))}
                <a className="sp slot" href={config.links.sponsor} {...blank}>
                  <i aria-hidden="true">+</i>
                  Your logo here
                </a>
              </div>
              <div className="sp-actions">
                <a className="sp-btn" href={config.links.sponsor} {...blank}>
                  <span aria-hidden="true">❤</span> Become a sponsor
                </a>
                <a className="sp-btn coffee" href={config.links.coffee} {...blank}>
                  <IconCoffee /> Buy me a coffee
                </a>
              </div>
            </div>
          </div>

          <div className="share-row">
            <span>Share Manovella</span>
            {SHARES.map((share) => (
              <a
                key={share.name}
                href={share.href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={`Share Manovella on ${share.name}`}
              >
                {share.icon}
              </a>
            ))}
          </div>

          <div className="legal">
            Made with <span className="heart">♥</span> by{' '}
            <a href={config.links.author} {...blank}>
              {brand}
            </a>
            <span className="dot" aria-hidden="true">
              ·
            </span>
            MIT-licensed
            <span className="dot" aria-hidden="true">
              ·
            </span>
            Hosted on Vercel
            <br />© {new Date().getFullYear()} {brand} — {owner.replace(' ', ' ')}
            <span className="dot" aria-hidden="true">
              ·
            </span>
            <wbr />
            P.IVA&nbsp;{vatNumber}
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
    </div>
  );
}
