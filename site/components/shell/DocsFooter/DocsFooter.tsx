import { Link } from '@/components/Link/Link';
import config from '@/config';
import classes from './DocsFooter.module.css';

/**
 * Who publishes the site, under every docs page, as the old guide had it. `<wbr>`: the separators
 * touch the words, and without it the line from the name to "Privacy" could not wrap and widened
 * the page on a phone. The year is the build's: the site is rebuilt with every change.
 */
export function DocsFooter() {
  const { brand, owner, vatNumber } = config.legal;
  const dot = (
    <span className={classes.dot} aria-hidden="true">
      ·
    </span>
  );

  return (
    <footer className={classes.root}>
      © {new Date().getFullYear()} {brand} — {owner.replace(' ', ' ')}
      {dot}
      <wbr />
      P.IVA&nbsp;{vatNumber}
      {dot}
      <wbr />
      <Link href="/docs/legal">Legal</Link>
      {dot}
      <wbr />
      <Link href="/docs/privacy">Privacy</Link>
      <p className={classes.made}>
        Made with ♥ by <a href={config.links.author}>{brand}</a>
      </p>
    </footer>
  );
}
