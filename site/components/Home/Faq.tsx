import { FAQ } from './faq-items';

/** The questions, from `faq.ts`, which the page's FAQPage structured data is made from too. */
export function Faq() {
  return (
    <section id="faq" className="band" aria-labelledby="faq-h">
      <h2 id="faq-h" data-reveal="rise">
        Questions
      </h2>
      <div className="faq" data-scope="" data-stagger="">
        {FAQ.map(({ question, answer }) => (
          <details key={question} data-reveal="rise">
            <summary dangerouslySetInnerHTML={{ __html: question }} />
            <div className="a" dangerouslySetInnerHTML={{ __html: answer }} />
          </details>
        ))}
      </div>
    </section>
  );
}
