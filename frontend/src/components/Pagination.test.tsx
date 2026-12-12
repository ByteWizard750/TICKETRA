import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './Pagination';

describe('Pagination (P0-2, P0-3)', () => {
  it('hides Previous and Next when there is only one page', () => {
    render(
      <Pagination page={1} totalPages={1} total={8} onPageChange={vi.fn()} />,
    );

    expect(screen.getByText(/Page 1 of 1 · 8 events/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Previous/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Next/i })).not.toBeInTheDocument();
  });

  it('uses aria-disabled with ink-soft on paper at boundaries when multiple pages exist', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination
        page={1}
        totalPages={3}
        total={26}
        itemLabel={['entry', 'entries']}
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByText(/Page 1 of 3 · 26 entries/i)).toBeInTheDocument();
    const prev = screen.getByRole('button', { name: /Previous/i });
    const next = screen.getByRole('button', { name: /Next/i });

    expect(prev).toHaveAttribute('aria-disabled', 'true');
    expect(next).toHaveAttribute('aria-disabled', 'false');

    await user.click(prev);
    expect(onPageChange).not.toHaveBeenCalled();

    await user.click(next);
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
