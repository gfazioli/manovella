/** The Studio: a picture and its ten steps. */
export function Studio() {
  return (
    <section id="studio" className="band" aria-labelledby="studio-h">
      <h2 id="studio-h" data-reveal="rise">
        The Studio
      </h2>
      <p className="sub" data-reveal="rise">
        <code>/manovella:studio</code> opens a window of its own: ten steps from a recipe to a
        brief, where every choice is shown moving on the real engine, in your product's colour and
        the film's aspect, and the sound is heard. Each step is a deck of cards that says at a
        glance what is chosen in it. It ends with a <code>brief.json</code> that Claude answers with
        three storyboards.
      </p>
      <figure className="shot" data-reveal="lift">
        <a className="frame zoom" href="/img/studio.jpg">
          <img
            src="/img/studio.jpg"
            width={1600}
            height={1016}
            loading="lazy"
            alt="The Studio's motion step: the cuts as tiles, the cube chosen and turning in the viewer, an iMac on the aurora look, with motion blur on"
          />
        </a>
      </figure>
      <ol className="steps" data-scope="" data-stagger="">
        <li data-reveal="rise">
          <b>What film</b>
          <span>
            promo loop, social teaser, film in chapters, release film, README GIF, tutorial, from
            scratch
          </span>
        </li>
        <li data-reveal="rise">
          <b>Which product</b>
          <span>a repository or a URL; its accent guessed from the source</span>
        </li>
        <li data-reveal="rise">
          <b>Format</b>
          <span>
            twelve, and the device the product is shown in: a Mac window, a MacBook, an iMac, an
            iPhone, an iPad, a browser, a terminal, or the UI alone
          </span>
        </li>
        <li data-reveal="rise">
          <b>Look</b>
          <span>twenty-three, or a picture of yours</span>
        </li>
        <li data-reveal="rise">
          <b>Type</b>
          <span>fifteen sets, or any installed family</span>
        </li>
        <li data-reveal="rise">
          <b>Motion</b>
          <span>
            thirteen ways for a headline to arrive, twenty-four cuts, the pace, the shutter
          </span>
        </li>
        <li data-reveal="rise">
          <b>Music</b>
          <span>your music library, a file of yours, or a new one from Gemini</span>
        </li>
        <li data-reveal="rise">
          <b>Voice</b>
          <span>
            six presets, sixteen voices made on the Mac and heard over the music, subtitles
          </span>
        </li>
        <li data-reveal="rise">
          <b>Length and output</b>
          <span>the kind's own length or one you type; aspects, frame rate, resolution, files</span>
        </li>
        <li data-reveal="rise">
          <b>Review</b>
          <span>the brief, before the storyboards</span>
        </li>
      </ol>
    </section>
  );
}
