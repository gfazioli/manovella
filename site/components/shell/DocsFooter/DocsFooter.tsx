import { Link } from '@/components/Link/Link';
import config from '@/config';
import classes from './DocsFooter.module.css';

/**
 * Under every docs page: who publishes the site, as Italian law asks a VAT-registered owner to say
 * on every page, then the publisher's links. The year is the build's: the site is rebuilt with
 * every change.
 */
export function DocsFooter() {
  const { brand, owner, vatNumber } = config.legal;
  return (
    <footer className={classes.root}>
      <span className={classes.who}>
        © {new Date().getFullYear()} {brand} — {owner} · P.IVA {vatNumber}
      </span>
      <Link href="/docs/legal">Legal</Link>
      <Link href="/docs/privacy">Privacy</Link>
      <a href={config.links.github}>GitHub</a>
      <a href={config.links.discord} target="_blank" rel="noopener noreferrer">
        Discord
      </a>
      <a href={config.links.sponsor}>Sponsor</a>
    </footer>
  );
}
