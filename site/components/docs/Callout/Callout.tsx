import { IconNote, IconTip, IconWarn } from '@/components/Icons/Icons';
import classes from './Callout.module.css';

/**
 * Nextra's types (`default`, `info`, `warning`, `error`, `important`) and GitHub's alert types
 * (`note`, `tip`, `caution`), so pages written for either keep working.
 */
export type CalloutType =
  | 'default'
  | 'info'
  | 'warning'
  | 'error'
  | 'important'
  | 'note'
  | 'tip'
  | 'caution';

export interface CalloutProps {
  type?: CalloutType;
  /** Replaces the type's icon: an emoji (`"💡"`) or any node */
  emoji?: React.ReactNode;
  /** Replaces the type's name as the title */
  title?: React.ReactNode;
  children: React.ReactNode;
}

/** Each type's colour (the bar, the icon, the title), its icon and its name */
const TYPES: Record<CalloutType, { tone: string; icon: React.ReactNode; name: string }> = {
  default: { tone: 'note', icon: <IconNote />, name: 'Note' },
  note: { tone: 'note', icon: <IconNote />, name: 'Note' },
  info: { tone: 'note', icon: <IconNote />, name: 'Note' },
  tip: { tone: 'tip', icon: <IconTip />, name: 'Tip' },
  important: { tone: 'important', icon: <IconNote />, name: 'Important' },
  warning: { tone: 'warning', icon: <IconWarn />, name: 'Warning' },
  error: { tone: 'error', icon: <IconWarn />, name: 'Error' },
  caution: { tone: 'error', icon: <IconWarn />, name: 'Caution' },
};

/** An admonition: a bar at its left, the type's icon and name in its colour, the text. */
export function Callout({ type = 'default', emoji, title, children }: CalloutProps) {
  const { tone, icon, name } = TYPES[type] ?? TYPES.default;
  return (
    <div className={classes.root} data-tone={tone} role="note">
      <span className={classes.icon}>{emoji ?? icon}</span>
      <b className={classes.title}>{title ?? name}</b>
      <div className={classes.body}>{children}</div>
    </div>
  );
}
