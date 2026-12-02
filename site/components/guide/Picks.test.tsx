import { render } from '@/test-utils';
import { Pick, Picks } from './Picks';

describe('Picks', () => {
  it('lists a card a tool, Manovella’s marked, a name a heading outside the contents', () => {
    const { container } = render(
      <Picks>
        <Pick name="Manovella" own want="A film of your product" />
        <Pick name="Other" want="Any video" leads="a timeline" />
      </Picks>
    );
    const [own, other] = container.querySelectorAll('li');
    expect(own).toHaveAttribute('data-own');
    expect(other).not.toHaveAttribute('data-own');
    expect(own.querySelector('h3')).not.toHaveAttribute('id');
    expect(own).toHaveTextContent('You want: A film of your product');
    expect(own).not.toHaveTextContent('Leads in');
    expect(other).toHaveTextContent('Leads in a timeline');
  });
});
