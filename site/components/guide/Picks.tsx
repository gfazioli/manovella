import classes from './guide.module.css';

/**
 * Which to pick on a comparison page: a card a tool, its name beside what you want when it is the
 * pick, and where it leads. `<Picks>` takes only `<Pick>` children; `own` marks Manovella's, tinted
 * as its column in a `<CompareTable>`.
 */
export function Picks({ children }: { children: React.ReactNode }) {
  return (
    <div className={classes.picks}>
      <div className={classes.picksHead} aria-hidden="true">
        <span>Pick</span>
        <span>You want</span>
      </div>
      <ul className={classes.pickList} role="list">
        {children}
      </ul>
    </div>
  );
}

interface PickProps {
  /** The tool, in its own spelling */
  name: string;
  /** What you want when it is the pick: a phrase, no full stop */
  want: string;
  /** Where it leads, read after "Leads in": a phrase, no full stop */
  leads?: string;
  /** Manovella's own entry */
  own?: boolean;
}

export function Pick({ name, want, leads, own }: PickProps) {
  return (
    <li className={classes.pick} data-own={own || undefined}>
      {/* no id: a heading to navigate by, not an entry of the contents */}
      <h3 className={classes.pickName}>{name}</h3>
      <div>
        <p className={classes.pickWant}>
          <span className={classes.pickHidden}>You want: </span>
          {want}
        </p>
        {leads && (
          <p className={classes.pickLeads}>
            <span className={classes.pickLabel}>Leads in</span> {leads}
          </p>
        )}
      </div>
    </li>
  );
}
