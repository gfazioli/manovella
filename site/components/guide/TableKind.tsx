import classes from './guide.module.css';

/**
 * A guide table's first column is its key (a command, a file, a few words), kept on one line:
 * `scripts/engine.mjs` fails the build on a key cell over 48 characters a line. Two kinds of
 * table are not like that, and say so around the Markdown table:
 * - `<AsksTable>`: the first column is a sentence someone types, and wraps;
 * - `<PlainTable>`: no key column at all (a table of measurements).
 */
export function AsksTable({ children }: { children: React.ReactNode }) {
  return (
    <div className={classes.tableKind} data-table="asks">
      {children}
    </div>
  );
}

export function PlainTable({ children }: { children: React.ReactNode }) {
  return (
    <div className={classes.tableKind} data-table="plain">
      {children}
    </div>
  );
}
