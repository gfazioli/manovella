import classes from './guide.module.css';

/** The paragraph under a page's title, larger and quieter than the text. */
export function Lead({ children }: { children: React.ReactNode }) {
  return <p className={classes.lead}>{children}</p>;
}
