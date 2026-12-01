'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { CatalogueTab } from './catalogue-data';

/** A numeral that rolls up from 0 the first time the counters come on screen (600 ms) */
function useRollUp(target: number, run: boolean) {
  const [value, setValue] = useState(target);
  useEffect(() => {
    if (!run) {
      return undefined;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 600);
      setValue(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [run, target]);
  return value;
}

function Count({
  tab,
  chosen,
  roll,
  onChoose,
}: {
  tab: CatalogueTab;
  chosen: boolean;
  roll: boolean;
  onChoose: () => void;
}) {
  const value = useRollUp(tab.count, roll);
  return (
    <button
      type="button"
      className="count"
      role="tab"
      id={`count-${tab.key}`}
      aria-selected={chosen}
      aria-controls={`panel-${tab.key}`}
      tabIndex={chosen ? 0 : -1}
      onClick={onChoose}
    >
      <b>{value}</b>
      {tab.word}
    </button>
  );
}

/**
 * The counters are a tablist (arrow keys move, Enter or Space chooses); every panel is in the
 * served HTML, the hidden ones `display: none`, so their captions and alt texts stay indexable and
 * only the chosen sheet is requested. The numerals roll up once, the first time they come on
 * screen, unless motion is reduced. A click on a sheet opens it whole.
 */
export function CatalogueTabs({
  tabs,
  recipes,
}: {
  tabs: CatalogueTab[];
  recipes: { label: string; about: string }[];
}) {
  const [chosen, setChosen] = useState('looks');
  const [roll, setRoll] = useState(false);
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = row.current;
    if (
      !el ||
      !('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }
    // Only a row that starts off screen rolls: what the reader already sees never moves
    if (el.getBoundingClientRect().top < innerHeight) {
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        io.disconnect();
        setRoll(true);
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const keys = tabs.map((t) => t.key);
  const onKeyDown = (event: React.KeyboardEvent) => {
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
    setChosen(key);
    document.getElementById(`count-${key}`)?.focus();
  };

  return (
    <>
      <div
        className="counts"
        role="tablist"
        aria-label="The catalogue"
        ref={row}
        onKeyDown={onKeyDown}
        data-reveal
      >
        {tabs.map((tab) => (
          <Count
            key={tab.key}
            tab={tab}
            chosen={tab.key === chosen}
            roll={roll}
            onChoose={() => setChosen(tab.key)}
          />
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.key}
          className="panel"
          role="tabpanel"
          id={`panel-${tab.key}`}
          aria-labelledby={`count-${tab.key}`}
          hidden={tab.key !== chosen}
          data-reveal={tab.key === 'looks' ? 'lift' : undefined}
        >
          {tab.sheet ? (
            <a className="sheet zoom" href={tab.sheet.src}>
              <img
                src={tab.sheet.src}
                width={tab.sheet.width}
                height={tab.sheet.height}
                loading="lazy"
                alt={tab.sheet.alt}
              />
            </a>
          ) : (
            <ul className="recipes">
              {recipes.map((recipe) => (
                <li key={recipe.label}>
                  <b>{recipe.label}</b>
                  {recipe.about}
                </li>
              ))}
            </ul>
          )}
          <div className="panel-txt">
            <h3>
              {tab.count} {tab.word}
            </h3>
            <p>{tab.text}</p>
            {tab.tags.length > 0 && (
              <ul>
                {tab.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            )}
            <Link className="link" href={tab.link.href}>
              {tab.link.text}
            </Link>
          </div>
        </div>
      ))}
    </>
  );
}
