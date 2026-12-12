import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api/errors';
import { fixtureEvent } from '../../test/fixtures';

const mockListEvents = vi.fn();
const mockAddSeats = vi.fn();

vi.mock('../../lib/api/events', () => ({
  listEvents: (...args: unknown[]) => mockListEvents(...args),
  searchEvents: vi.fn(),
  addSeats: (...args: unknown[]) => mockAddSeats(...args),
}));

import { AdminEventsPage } from './AdminEventsPage';

function renderAdminEvents() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/admin']}>
        <AdminEventsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AddSeatsDialog (M7.2)', () => {
  beforeEach(() => {
    mockListEvents.mockReset();
    mockAddSeats.mockReset();
  });

  it('validates 1..1,000,000 integers, previews new capacity, calls addSeats, and updates event row', async () => {
    const user = userEvent.setup();
    const updatedEvent = {
      ...fixtureEvent,
      totalSeats: 550,
      seatsAvailable: 178,
    };

    mockListEvents
      .mockResolvedValueOnce({
        items: [fixtureEvent],
        meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        items: [updatedEvent],
        meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
      });
    mockAddSeats.mockResolvedValueOnce(updatedEvent);

    renderAdminEvents();
    await screen.findAllByText('128 / 500');

    await user.click(screen.getAllByRole('button', { name: 'Add Seats' })[0]);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();

    // Invalid input (0) blocked client-side
    const input = screen.getByLabelText('Seats to add');
    await user.clear(input);
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: 'Confirm add seats' }));
    expect(await screen.findByText(/whole number from 1 to 1,000,000/i)).toBeInTheDocument();
    expect(mockAddSeats).not.toHaveBeenCalled();

    // Valid input (50) previews 178 available / 550 total
    await user.clear(input);
    await user.type(input, '50');
    expect(screen.getByText(/178 \/ 550/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Confirm add seats' }));

    await waitFor(() => {
      expect(mockAddSeats).toHaveBeenCalledWith(fixtureEvent.id, 50);
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect((await screen.findAllByText('178 / 550')).length).toBeGreaterThanOrEqual(1);
  });

  it('handles BAD_REQUEST and EVENT_NOT_FOUND errors inside AddSeatsDialog', async () => {
    const user = userEvent.setup();
    mockListEvents.mockResolvedValueOnce({
      items: [fixtureEvent],
      meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
    });
    mockAddSeats
      .mockRejectedValueOnce(new ApiError(400, 'BAD_REQUEST', ['seats must be positive'], 'req-1'))
      .mockRejectedValueOnce(new ApiError(404, 'EVENT_NOT_FOUND', 'Not found', 'req-2'));

    renderAdminEvents();
    await screen.findAllByText('128 / 500');

    await user.click(screen.getAllByRole('button', { name: 'Add Seats' })[0]);
    await user.type(screen.getByLabelText('Seats to add'), '10');
    await user.click(screen.getByRole('button', { name: 'Confirm add seats' }));

    expect(await screen.findByText(/seats must be positive/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Confirm add seats' }));
    expect(await screen.findByText(/This event is no longer listed/i)).toBeInTheDocument();
  });
});
