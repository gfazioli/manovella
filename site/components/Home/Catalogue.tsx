import catalogue from './catalogue.json';

/**
 * The catalogue: every look, format, cut, type set, headline style and device, drawn by the
 * engine. The counts are `catalogue.json`'s, and `scripts/engine.mjs` fails the build when they
 * disagree with the engine's `studio/schema.json`.
 */
export function Catalogue() {
  return (
    <section id="catalogue" className="band" aria-labelledby="cat-h">
      <h2 id="cat-h" data-reveal="rise">
        The catalogue
      </h2>
      <p className="sub" data-reveal="rise">
        Every look, format, cut, type set, headline style and device, drawn by the engine itself.
        Open one to see it whole.
      </p>
      <div className="grid" data-scope="" data-stagger="">
        {catalogue.map((item) => (
          <figure key={item.what} data-reveal="morph">
            <a className="frame zoom" href={item.img}>
              <img
                src={item.img}
                width={item.width}
                height={item.height}
                loading="lazy"
                alt={item.alt}
              />
            </a>
            <figcaption>
              <b>
                {item.count} {item.what}
              </b>{' '}
              {item.text}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
