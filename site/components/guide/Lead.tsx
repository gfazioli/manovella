import { MobileToc } from './MobileToc';
import classes from './guide.module.css';

/** The paragraph under a page's title, then, on a narrow screen, the page's headings folded. */
export function Lead({ children }: { children: React.ReactNode }) {
  return (
    <>
      <p className={classes.lead}>{children}</p>
      <MobileToc />
    </>
  );
}
