import { Catalogue } from './Catalogue';
import { Faq } from './Faq';
import { faqJsonLd } from './faq-items';
import { Features } from './Features';
import { Hero } from './Hero';
import { HomeEffects } from './HomeEffects';
import { HomeFooter } from './HomeFooter';
import { HomeNav } from './HomeNav';
import { HowItIsMade } from './HowItIsMade';
import { Install } from './Install';
import { LaunchFilm } from './LaunchFilm';
import { LivePlayer } from './LivePlayer';
import { Studio } from './Studio';
import { Symbols } from './Symbols';
import './home.css';

const SOFTWARE = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Manovella',
  description:
    'A plugin for Claude Code and other coding agents that makes promo, launch, release and tutorial films of your product as code.',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'macOS, Linux, Windows',
  url: 'https://manovella.mov/',
  image: 'https://manovella.mov/og.png',
  license: 'https://opensource.org/licenses/MIT',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  author: { '@type': 'Person', name: 'Giovambattista Fazioli', url: 'https://gfazioli.github.io/' },
  sameAs: ['https://github.com/gfazioli/manovella'],
};

/** Structured data, `<` escaped so no text in it can close the script */
function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

/**
 * The home page, section by section: each a component of its own, the live player and the FAQ's
 * data apart, so its look can change without touching what it does. Its own page: the bar, the
 * sections, the footer, all under `.home` (home.css).
 */
export function HomePage() {
  return (
    <div className="home">
      <JsonLd data={SOFTWARE} />
      <JsonLd data={faqJsonLd()} />
      <Symbols />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <HomeNav />
      <main id="main">
        <Hero />
        <LaunchFilm />
        <LivePlayer />
        <Features />
        <Studio />
        <Catalogue />
        <HowItIsMade />
        <Install />
        <Faq />
      </main>
      <HomeFooter />
      <dialog className="zoom-dlg" id="zoom" aria-label="Picture, full size">
        <form method="dialog">
          <button className="zoom-close" aria-label="Close">
            ×
          </button>
        </form>
        <img alt="" />
      </dialog>
      <HomeEffects />
    </div>
  );
}
