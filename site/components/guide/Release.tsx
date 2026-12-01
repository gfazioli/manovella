import { ReleaseOpener } from './ReleaseOpener';
import classes from './guide.module.css';

export interface ReleaseProps {
  version: string;
  name: string;
  date: string;
  /** The newest release: shown open, not folded */
  latest?: boolean;
  /** Its notes, in Markdown */
  children: React.ReactNode;
}

/** `1.26.2` -> `v1-26-2`: the release's anchor, and its entry in the table of contents. */
export const releaseId = (version: string) => `v${version.replace(/\./g, '-')}`;

/**
 * One release of the hand-written release notes: the newest open, every other one folded under
 * its version, name and date. Each is an entry of the table of contents (`data-toc-entry`), and a
 * link to its anchor unfolds it (`ReleaseOpener`).
 */
export function Release({ version, name, date, latest, children }: ReleaseProps) {
  const id = releaseId(version);
  const head = (
    <span className={classes.relHead}>
      <span className={classes.relVer}>{version}</span>
      <span className={classes.relName}>{name}</span>
      <span className={classes.relDate}>{date}</span>
    </span>
  );
  const toc = { id, 'data-toc-entry': '', 'data-toc-depth': 2, 'data-toc-value': version };

  if (latest) {
    return (
      <section {...toc} className={classes.rel} data-latest>
        {head}
        <div className={classes.relBody}>{children}</div>
      </section>
    );
  }
  return (
    <details {...toc} className={classes.rel}>
      <summary>{head}</summary>
      <div className={classes.relBody}>{children}</div>
      <ReleaseOpener id={id} />
    </details>
  );
}
