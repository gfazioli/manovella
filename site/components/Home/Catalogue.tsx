import { catalogue } from './catalogue-data';
import { CatalogueTabs } from './CatalogueTabs';
import { Chapter } from './Chapter';

/**
 * The catalogue: eight numbers that are tabs, one sheet at a time beside its caption. The numbers
 * and names are the engine's (`catalogue-data.ts`, from `studio/schema.json` at build time).
 */
export function Catalogue() {
  const { tabs, recipes } = catalogue();
  return (
    <section className="sec wrap" id="catalogue" aria-labelledby="cat-h">
      <Chapter n="04">The catalogue</Chapter>
      <h2 className="t" id="cat-h" data-reveal>
        The catalogue
      </h2>
      <p className="sub" data-reveal>
        Every look, format, cut, type set, headline style and device, drawn by the engine itself.
        Open one to see it whole.
      </p>
      <CatalogueTabs tabs={tabs} recipes={recipes} />
    </section>
  );
}
