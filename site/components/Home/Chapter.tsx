/** A section's chapter mark on the page's timeline: its number and name over a ruler, a playhead. */
export function Chapter({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <div className="mark" aria-hidden="true">
      <i>{n}</i> {children}
    </div>
  );
}
