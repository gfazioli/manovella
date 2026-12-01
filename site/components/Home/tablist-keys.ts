/**
 * A tablist's keyboard, as the WAI pattern has it: the arrows move to the next or previous tab
 * (round the ends), Home and End to the first and last; the tab reached is chosen and focused.
 */
export function tablistKeys(
  keys: string[],
  chosen: string,
  choose: (key: string) => void,
  idOf: (key: string) => string
) {
  return (event: React.KeyboardEvent) => {
    const i = keys.indexOf(chosen);
    const to = (
      { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: keys.length - 1 } as Record<
        string,
        number
      >
    )[event.key];
    if (to === undefined) {
      return;
    }
    event.preventDefault();
    const key = keys[(to + keys.length) % keys.length];
    choose(key);
    document.getElementById(idOf(key))?.focus();
  };
}
