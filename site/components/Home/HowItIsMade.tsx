/** How a film is made, in five steps. */
export function HowItIsMade() {
  return (
    <section id="how" className="band" aria-labelledby="how-h">
      <h2 id="how-h" data-reveal="rise">
        How a film is made
      </h2>
      <ol className="flow" data-scope="" data-stagger="">
        <li data-reveal="rise">
          <b>Ask</b>, in words or in the Studio: what film, of what, for where.
        </li>
        <li data-reveal="rise">
          <b>Three storyboards</b>, on three different formats, on the music's beat grid, written in
          numbers (frames per beat, each spring's damping, durations in seconds and frames), each
          with the film's banned list and the checks it must pass. You pick one.
        </li>
        <li data-reveal="rise">
          <b>Stills and a contact sheet</b> of the first real frames, the looks sheet if the look is
          open. Before you are asked for the go, a reviewer that did not build the film (a fresh
          subagent, a fresh session, or you) reads the sheet, the motion graph and a draft against
          the brief.
        </li>
        <li data-reveal="rise">
          <b>A draft</b> at a sixteenth of the work, then <b>the masters</b>: <code>.mp4</code>{' '}
          (H.264 or HEVC), <code>.mov</code> (ProRes 422 HQ), <code>.webm</code> or{' '}
          <code>.gif</code>, every aspect asked for, a cover per aspect, chapter marks for a long
          film. <code>CHROMA=444</code> makes the <code>.mp4</code> a 4:4:4 master, for thin
          coloured text. On the look <code>transparent</code> with <code>ALPHA=1</code>, a
          transparent film to lay over footage: <code>.mov</code> (ProRes 4444) or{' '}
          <code>.webm</code> (VP9 with alpha).
        </li>
        <li data-reveal="rise">
          <b>Delivery</b>: the finished films leave the work folder for a folder of their own, held
          to X’s upload limits first when that is where they go (<code>--for x</code>); once the
          film is out, the work folder goes to the Trash after its source is checked safe in the
          product's kit.
        </li>
      </ol>
    </section>
  );
}
