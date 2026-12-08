import { Catalogue } from './Catalogue';
import { ClosingCall } from './ClosingCall';
import { Faq } from './Faq';
import { faqJsonLd } from './faq-items';
import { Features } from './Features';
import { Hero } from './Hero';
import { HomeEffects } from './HomeEffects';
import { HowItIsMade } from './HowItIsMade';
import { Install } from './Install';
import { LaunchFilm } from './LaunchFilm';
import { Showcase } from './Showcase';
import { Studio } from './Studio';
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
 * The home page, section by section, each a component of its own (the live player and the FAQ's
 * data apart), drawn by home.css under `.home`. No `<main>` of its own: the frame's
 * `AppShell.Main` is every page's, and its footer (`HomeFooter`) follows.
 */
export function HomePage() {
  return (
    <div className="home">
      <JsonLd data={SOFTWARE} />
      <JsonLd data={faqJsonLd()} />
      <Hero />
      <LaunchFilm />
      <Showcase />
      <Features />
      <Studio />
      <Catalogue />
      <HowItIsMade />
      <Install />
      <Faq />
      <ClosingCall />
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
