import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api/errors';
import { fixtureDeleteEventResponse, fixtureEvent } from '../../test/fixtures';

const mockListEvents = vi.fn();
const mockDeleteEvent = vi.fn();

vi.mock('../../lib/api/events', () => ({
  listEvents: (...args: unknown[]) => mockListEvents(...args),
  searchEvents: vi.fn(),
  addSeats: vi.fn(),
  deleteEvent: (...args: unknown[]) => mockDeleteEvent(...args),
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

describe('DeleteDialog (M7.3)', () => {
  beforeEach(() => {
    mockListEvents.mockReset();
    mockDeleteEvent.mockReset();
  });

  it('requires deliberate confirmation, calls DELETE, and refreshes the event list', async () => {
    const user = userEvent.setup();
    mockListEvents
      .mockResolvedValueOnce({
        items: [fixtureEvent],
        meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        items: [],
        meta: { page: 1, limit: 12, total: 0, totalPages: 1 },
      });
    mockDeleteEvent.mockResolvedValueOnce(fixtureDeleteEventResponse);

    renderAdminEvents();
    await screen.findAllByText('Midnight Ragas');

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Delete Midnight Ragas\?/i)).toBeInTheDocument();
    expect(mockDeleteEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Delete event' }));

    await waitFor(() => {
      expect(mockDeleteEvent).toHaveBeenCalledWith(fixtureEvent.id);
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText(/No upcoming events are listed/i)).toBeInTheDocument();
  });

  it('handles EVENT_HAS_ACTIVE_BOOKINGS without inventing a count and keeps dialog usable', async () => {
    const user = userEvent.setup();
    mockListEvents.mockResolvedValue({
      items: [fixtureEvent],
      meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
    });
    mockDeleteEvent
      .mockRejectedValueOnce(
        new ApiError(
          409,
          'EVENT_HAS_ACTIVE_BOOKINGS',
          'Cannot delete an upcoming event that has confirmed bookings',
          'req-del-1',
        ),
      )
      .mockRejectedValueOnce(new ApiError(404, 'EVENT_NOT_FOUND', 'Not found', 'req-del-2'));

    renderAdminEvents();
    await screen.findAllByText('Midnight Ragas');

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    await user.click(screen.getByRole('button', { name: 'Delete event' }));

    expect(
      await screen.findByText(
        /This event has confirmed bookings and hasn't started, so it can't be deleted yet\./i,
      ),
    ).toBeInTheDocument();
    // Dialog remains open and usable
    expect(screen.getByRole('button', { name: 'Keep event' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Delete event' }));
    expect(await screen.findByText(/This event is no longer listed/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Keep event' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
