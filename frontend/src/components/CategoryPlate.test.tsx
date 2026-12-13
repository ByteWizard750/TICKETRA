import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { EventCategory } from '../lib/api/types';
import { CategoryPlate } from './CategoryPlate';

const CATEGORIES: EventCategory[] = ['CONCERT', 'THEATRE', 'CONFERENCE', 'SPORTS', 'OTHER'];

describe('CategoryPlate', () => {
  it.each(CATEGORIES)('renders distinct editorial playbill artwork for %s', (category) => {
    const { container } = render(
      <CategoryPlate
        code={`PRG-${category}-01`}
        category={category}
        seatsAvailable={40}
        totalSeats={100}
        dateTime="2027-02-19T14:00:00.000Z"
      />,
    );

    expect(container.textContent).toContain(`PRG-${category}-01`);
    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(container.textContent).toContain('19');
    expect(container.textContent).toContain('FEB');
  });

  it('renders compact thumbnail mode without full header text', () => {
    const { container } = render(
      <CategoryPlate
        code="PRG-COMP-01"
        category="CONCERT"
        seatsAvailable={10}
        totalSeats={50}
        compact
      />,
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass('aspect-[16/10]', 'w-full');
    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(container.textContent).not.toContain('CONCERT PLAYBILL');
  });

  it('produces deterministic artwork for the same event code across renders', () => {
    const first = render(
      <CategoryPlate code="PRG-RAGA-01" category="CONCERT" seatsAvailable={10} totalSeats={100} />,
    );
    const second = render(
      <CategoryPlate code="PRG-RAGA-01" category="CONCERT" seatsAvailable={10} totalSeats={100} />,
    );

    expect(first.container.innerHTML).toBe(second.container.innerHTML);
  });
});
