import { render } from '@/test-utils';
import { Release, releaseId } from './Release';

describe('Release', () => {
  it('names its anchor after the version', () => {
    expect(releaseId('1.26.2')).toBe('v1-26-2');
  });

  it('folds an older release under its head, as an entry of the table of contents', () => {
    const { container } = render(
      <Release version="1.26.2" name="A rounder sample model" date="November 2026">
        <p>Notes</p>
      </Release>
    );
    const details = container.querySelector('details')!;
    expect(details).toHaveAttribute('id', 'v1-26-2');
    expect(details).toHaveAttribute('data-toc-entry');
    expect(details).toHaveAttribute('data-toc-value', '1.26.2');
    expect(details.open).toBe(false);
    expect(details.querySelector('summary')).toHaveTextContent(
      '1.26.2A rounder sample modelNovember 2026'
    );
  });

  it('shows the newest open', () => {
    const { container } = render(
      <Release version="1.27.0" name="An Italian voice" date="November 2026" latest>
        <p>Notes</p>
      </Release>
    );
    expect(container.querySelector('details')).toBeNull();
    expect(container.querySelector('section#v1-27-0')).toHaveTextContent('Notes');
  });

  it('unfolds when the address names it', () => {
    window.location.hash = '#v1-25-0';
    const { container } = render(
      <Release version="1.25.0" name="Older" date="November 2026">
        <p>Notes</p>
      </Release>
    );
    expect(container.querySelector('details')!.open).toBe(true);
    window.location.hash = '';
  });
});
