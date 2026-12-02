import classes from './guide.module.css';

/** A comparison's verdicts, each with its colour and the word a screen reader says. */
const MARKS = {
  yes: ['✓', 'Yes'],
  part: ['◐', 'Partly'],
  no: ['—', 'No'],
} as const;

function Mark({ kind }: { kind: keyof typeof MARKS }) {
  const [glyph, label] = MARKS[kind];
  return (
    <span className={classes.mark} data-mark={kind} role="img" aria-label={label}>
      {glyph}
    </span>
  );
}

export const Yes = () => <Mark kind="yes" />;
export const Part = () => <Mark kind="part" />;
export const No = () => <Mark kind="no" />;
