import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthSpecimen } from './AuthSpecimen';

describe('AuthSpecimen', () => {
  it('renders both the mobile architectural crest and desktop proscenium engraving cleanly', () => {
    const { container } = render(<AuthSpecimen />);
    const aside = container.querySelector('aside');

    expect(aside).toHaveAttribute('aria-hidden', 'true');
    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(2);
    expect(container.querySelector('#crest-hatch')).toBeInTheDocument();
    expect(container.querySelector('#eng-hatch')).toBeInTheDocument();
    expect(container.textContent).toContain('Reserve seats. Cancel any time before the event starts.');
  });
});
