'use client';

import { useState } from 'react';
import { Chapter } from './Chapter';

/** The Studio's pictures: the three steps that have one switch the shot */
const SHOTS = [
  {
    key: 'motion',
    src: '/img/studio.jpg',
    alt: 'The Studio’s motion step: the cuts as tiles, the cube chosen and turning in the viewer, an iMac on the aurora look, with motion blur on',
  },
  {
    key: 'format',
    src: '/shots/device.jpg',
    alt: 'The Studio’s format step: the devices as cards, the iMac chosen',
  },
  {
    key: 'voice',
    src: '/shots/voice.jpg',
    alt: 'The Studio’s voice step: the six presets as cards with Promo chosen',
  },
];

const STEPS: { name: string; text: string; shot?: string }[] = [
  {
    name: 'What film',
    text: 'promo loop, social teaser, film in chapters, release film, README GIF, tutorial, from scratch',
  },
  { name: 'Which product', text: 'a repository or a URL; its accent guessed from the source' },
  { name: 'Format', text: 'twelve, and the device the product is shown in', shot: 'format' },
  { name: 'Look', text: 'twenty-three, or a picture of yours' },
  { name: 'Type', text: 'fifteen sets, or any installed family' },
  {
    name: 'Motion',
    text: 'thirteen ways for a headline to arrive, twenty-four cuts, the pace, the shutter',
    shot: 'motion',
  },
  { name: 'Music', text: 'your music library, a file of yours, or a new one from Gemini' },
  {
    name: 'Voice',
    text: 'six presets, sixteen voices made on the Mac and heard over the music, subtitles',
    shot: 'voice',
  },
  {
    name: 'Length and output',
    text: "the kind's own length or one you type; aspects, frame rate, resolution, files",
  },
  { name: 'Review', text: 'the brief, before the storyboards' },
];

/**
 * The Studio: the screenshot, then the ten steps. The three steps with a picture are buttons that
 * switch it (the two not shown load on first use); a click on the picture opens it full size.
 */
export function Studio() {
  const [shot, setShot] = useState('motion');
  const [seen, setSeen] = useState(() => new Set(['motion']));
  const choose = (key: string) => {
    setShot(key);
    setSeen((before) => new Set(before).add(key));
  };
  const current = SHOTS.find((s) => s.key === shot)!;

  return (
    <section className="sec wrap" id="studio" aria-labelledby="studio-h">
      <Chapter n="04">The Studio</Chapter>
      <h2 className="t" id="studio-h" data-reveal>
        The Studio
      </h2>
      <p className="sub" data-reveal>
        <code>/manovella:studio</code> opens a window of its own: ten steps from a recipe to a
        brief, where every choice is shown moving on the real engine, in your product's colour and
        the film's aspect, and the sound is heard. Each step is a deck of cards that says at a
        glance what is chosen in it. It ends with a <code>brief.json</code> that Claude answers with
        three storyboards.
      </p>
      <figure className="studio-shot" data-reveal="lift">
        <a className="zoom" href={current.src} aria-label={`Open full size: ${current.alt}`}>
          {SHOTS.map((s) => (
            <img
              key={s.key}
              className={s.key === shot ? 'on' : undefined}
              src={seen.has(s.key) ? s.src : undefined}
              width={1600}
              height={1016}
              loading="lazy"
              alt={s.key === shot ? s.alt : ''}
            />
          ))}
        </a>
      </figure>
      <ol className="steps" data-scope data-stagger>
        {STEPS.map((step) => (
          <li
            key={step.name}
            data-reveal
            data-shot={step.shot}
            data-on={(step.shot && step.shot === shot) || undefined}
          >
            <b>{step.name}</b>
            {step.text}
            {step.shot && (
              <button
                type="button"
                aria-label={`Show the ${step.name} step`}
                aria-pressed={step.shot === shot}
                onClick={() => choose(step.shot!)}
              />
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
