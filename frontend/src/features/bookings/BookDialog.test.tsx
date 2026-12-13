import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api/errors';
import { fixtureEvent } from '../../test/fixtures';
import { BookDialog } from './BookDialog';

const mockBookEvent = vi.fn();
vi.mock('../../lib/api/bookings', () => ({
  bookEvent: (...args: unknown[]) => mockBookEvent(...args),
}));

function renderDialog(open = true, onClose = vi.fn(), event = { ...fixtureEvent, seatsAvailable: 5 }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return {
    onClose,
    ...render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <BookDialog event={event} open={open} onClose={onClose} />
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  };
}

describe('BookDialog', () => {
  beforeEach(() => {
    mockBookEvent.mockReset();
  });

  it('closes and resets quantity and error state when Cancel is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    mockBookEvent.mockRejectedValueOnce(
      new ApiError(500, 'INTERNAL_ERROR', 'Temporary error', 'req-1'),
    );

    const { rerender } = renderDialog(true, onClose);
    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(screen.getByRole('spinbutton', { name: 'Tickets' })).toHaveValue(2);

    await user.click(screen.getByRole('button', { name: 'Reserve 2 tickets' }));
    expect(await screen.findByText(/Something went wrong/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();

    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <BookDialog event={{ ...fixtureEvent, seatsAvailable: 5 }} open={true} onClose={onClose} />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByRole('spinbutton', { name: 'Tickets' })).toHaveValue(1);
    expect(screen.queryByText(/Something went wrong/i)).not.toBeInTheDocument();
  });

  it('handles SEATS_UNAVAILABLE and EVENT_ALREADY_STARTED errors gracefully', async () => {
    const user = userEvent.setup();
    mockBookEvent
      .mockRejectedValueOnce(new ApiError(409, 'SEATS_UNAVAILABLE', 'Only 1 seat left', 'req-2'))
      .mockRejectedValueOnce(new ApiError(400, 'EVENT_ALREADY_STARTED', 'Started', 'req-3'));

    renderDialog(true, vi.fn(), { ...fixtureEvent, seatsAvailable: 5 });

    await user.click(screen.getByRole('button', { name: 'Reserve 1 ticket' }));
    await waitFor(() => {
      expect(screen.getByText(/Not enough seats remain for this selection/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Reserve 1 ticket' }));
    await waitFor(() => {
      expect(screen.getByText(/This event has already begun/i)).toBeInTheDocument();
    });
  });
});
