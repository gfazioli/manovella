import config from '@/config';
import { Chapter } from './Chapter';
import { FAQ } from './faq-items';

/**
 * The questions: the title on the left, sticky; the thirteen as native `<details>` between
 * hairlines, the first open. Native, so every answer is in the served HTML with no script; the
 * page's FAQPage structured data is made from the same `faq-items.ts`.
 */
export function Faq() {
  return (
    <section className="sec wrap" id="faq" aria-labelledby="faq-h">
      <Chapter n="07">Questions</Chapter>
      <div className="qa">
        <div className="qa-l" data-reveal>
          <h2 className="t" id="faq-h">
            Questions
          </h2>
          <p className="sub">
            Not here? Ask on{' '}
            <a
              className="link"
              href={config.links.discord}
              target="_blank"
              rel="noopener noreferrer"
            >
              Discord
            </a>{' '}
            or open an{' '}
            <a className="link" href={`${config.links.github}/issues`}>
              issue
            </a>
            .
          </p>
        </div>
        <div className="faq" data-reveal>
          {FAQ.map(({ question, answer }, index) => (
            <details key={question} open={index === 0}>
              <summary dangerouslySetInnerHTML={{ __html: question }} />
              <div
                className="a"
                dangerouslySetInnerHTML={{
                  __html: answer.replace(/<a href=/g, '<a class="link" href='),
                }}
              />
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
