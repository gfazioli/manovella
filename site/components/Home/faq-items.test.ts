import { FAQ, faqJsonLd, plainText } from './faq-items';

describe('the home FAQ', () => {
  it('reads an answer as a search engine does: tags out, entities decoded, spaces collapsed', () => {
    expect(plainText('<p>It&rsquo;s <code>seek(t)</code>,\n  80&nbsp;&deg;C &amp; up</p>')).toBe(
      'It’s seek(t), 80 °C & up'
    );
  });

  it('makes one FAQPage question of each question the section shows', () => {
    const data = faqJsonLd();
    expect(data['@type']).toBe('FAQPage');
    expect(data.mainEntity).toHaveLength(FAQ.length);
    expect(data.mainEntity[0]).toEqual({
      '@type': 'Question',
      name: 'Is Manovella free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: expect.stringMatching(/^Yes\. Manovella is free/),
      },
    });
  });

  it('links docs pages by their address with the trailing slash the export serves', () => {
    const links = FAQ.flatMap(({ answer }) =>
      [...answer.matchAll(/href="(\/docs[^"]*)"/g)].map((m) => m[1])
    );
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toMatch(/^\/docs\/([\w-]+\/)?(#[\w-]+)?$/);
    }
  });
});
