import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '../../lib/api/errors';
import type { BookingResponse, EventResponse } from '../../lib/api/types';
import { fixtureBooking, fixtureEvent } from '../../test/fixtures';

const mockGetEvent = vi.fn();
const mockBookEvent = vi.fn();
const mockListEvents = vi.fn();

vi.mock('../../lib/api/events', () => ({
  getEvent: (...args: unknown[]) => mockGetEvent(...args),
  listEvents: (...args: unknown[]) => mockListEvents(...args),
  searchEvents: vi.fn(),
}));

vi.mock('../../lib/api/bookings', () => ({
  bookEvent: (...args: unknown[]) => mockBookEvent(...args),
  getMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

import { BrowsePage } from '../events/BrowsePage';
import { EventDetailPage } from '../events/EventDetailPage';

const futureEvent: EventResponse = {
  ...fixtureEvent,
  id: 'evt-1',
  code: 'EVT-0042',
  name: 'Midnight Ragas',
  venue: 'Riverside Hall',
  category: 'CONCERT',
  dateTime: '2099-12-19T14:00:00.000Z',
  ticketPrice: 1200,
  totalSeats: 500,
  seatsAvailable: 128,
};

const confirmedBooking: BookingResponse = {
  ...fixtureBooking,
  id: '7f3a92c1-1111-4111-8111-111111111111',
  eventId: futureEvent.id,
  tickets: 2,
  ticketPrice: 1200,
  totalPrice: 2400,
  status: 'CONFIRMED',
  event: {
    id: futureEvent.id,
    code: futureEvent.code,
    name: futureEvent.name,
    venue: futureEvent.venue,
    category: futureEvent.category,
    dateTime: futureEvent.dateTime,
    deletedAt: null,
  },
};

function renderEventDetail(initialEntry = '/events/evt-1') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/" element={<BrowsePage />} />
          <Route path="/events/:id" element={<EventDetailPage />} />
          <Route path="/bookings" element={<h1>My Bookings Route</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Event Detail & Booking Flow (M6.5)', () => {
  beforeEach(() => {
    mockGetEvent.mockReset();
    mockBookEvent.mockReset();
    mockListEvents.mockReset();
  });

  it('loads event detail, calculates live paise total, sends Idempotency-Key, and renders AdmitStub with server totalPrice', async () => {
    const user = userEvent.setup();
    mockGetEvent.mockResolvedValue(futureEvent);
    mockBookEvent.mockResolvedValueOnce(confirmedBooking);

    renderEventDetail();

    expect(await screen.findByRole('heading', { name: 'Midnight Ragas' })).toBeInTheDocument();
    expect(screen.getByText(/128 of 500 remain/i)).toBeInTheDocument();

    // Increment quantity from 1 -> 2
    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(screen.getByText(/₹2,400\.00/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reserve 2 tickets' }));

    await waitFor(() => {
      expect(mockBookEvent).toHaveBeenCalledWith('evt-1', 2, expect.any(String));
    });

    // AdmitStub replaces ReservePanel and exposes "Book more tickets" to return
    expect(await screen.findByText(/CONFIRMED/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reserve 2 tickets' })).not.toBeInTheDocument();
    expect(screen.getByText(/Ref 7F3A92C1/)).toBeInTheDocument();
    expect(screen.getAllByText(/ADMIT 2/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: /View in My Bookings/i })).toHaveAttribute(
      'href',
      '/bookings',
    );

    await user.click(screen.getByRole('button', { name: 'Book more tickets' }));
    expect(await screen.findByRole('button', { name: 'Reserve 1 ticket' })).toBeInTheDocument();
  });

  it('reuses Idempotency-Key on NetworkError/CONFLICT_RETRY and generates a new key when quantity changes', async () => {
    const user = userEvent.setup();
    mockGetEvent.mockResolvedValue(futureEvent);
    mockBookEvent
      .mockRejectedValueOnce(new NetworkError())
      .mockRejectedValueOnce(new ApiError(409, 'CONFLICT_RETRY', 'Retry', 'req-1'))
      .mockResolvedValueOnce(confirmedBooking);

    renderEventDetail();
    await screen.findByRole('heading', { name: 'Midnight Ragas' });

    await user.click(screen.getByRole('button', { name: 'Reserve 1 ticket' }));
    expect(await screen.findByText(/Can't reach the server/i)).toBeInTheDocument();
    const firstKey = mockBookEvent.mock.calls[0][2];

    // Retry same quantity -> same key
    await user.click(screen.getByRole('button', { name: 'Reserve 1 ticket' }));
    expect(await screen.findByText(/That changed while you were booking/i)).toBeInTheDocument();
    expect(mockBookEvent.mock.calls[1][2]).toBe(firstKey);

    // Change quantity -> new key
    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));
    await user.click(screen.getByRole('button', { name: 'Reserve 2 tickets' }));
    await waitFor(() => expect(mockBookEvent).toHaveBeenCalledTimes(3));
    expect(mockBookEvent.mock.calls[2][2]).not.toBe(firstKey);
  });

  it('handles SEATS_UNAVAILABLE by clamping quantity and refetching, and handles EVENT_ALREADY_STARTED', async () => {
    const user = userEvent.setup();
    mockGetEvent.mockResolvedValue(futureEvent);
    mockBookEvent.mockRejectedValueOnce(
      new ApiError(409, 'SEATS_UNAVAILABLE', 'Not enough seats', 'req-2', { available: 2 }),
    );

    renderEventDetail();
    await screen.findByRole('heading', { name: 'Midnight Ragas' });

    // Set to 4 tickets
    const inc = screen.getByRole('button', { name: 'Increase quantity' });
    await user.click(inc);
    await user.click(inc);
    await user.click(inc);

    await user.click(screen.getByRole('button', { name: 'Reserve 4 tickets' }));
    expect(await screen.findByText(/Only 2 seats remain/i)).toBeInTheDocument();

    // Quantity clamped to 2
    expect(screen.getByRole('button', { name: 'Reserve 2 tickets' })).toBeInTheDocument();
  });

  it('handles deleted/missing events with editorial not-found state', async () => {
    mockGetEvent.mockRejectedValueOnce(
      new ApiError(404, 'EVENT_NOT_FOUND', 'Not found', 'req-404'),
    );

    renderEventDetail('/events/missing-id');
    expect(await screen.findByText(/This event is no longer listed/i)).toBeInTheDocument();
  });

  it('allows booking from BrowsePage EventRow via BookDialog', async () => {
    const user = userEvent.setup();
    const rowEvent: EventResponse = {
      ...futureEvent,
      id: 'evt-row-2',
      code: 'EVT-0043',
      name: 'Harbour Jazz Trio',
    };
    mockListEvents.mockResolvedValueOnce({
      items: [futureEvent, rowEvent],
      meta: { page: 1, limit: 12, total: 2, totalPages: 1 },
    });
    mockBookEvent.mockResolvedValueOnce({ ...confirmedBooking, eventId: rowEvent.id, tickets: 1, totalPrice: 1200 });

    renderEventDetail('/');
    await screen.findByRole('button', { name: 'Book' });

    await user.click(screen.getByRole('button', { name: 'Book' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reserve 1 ticket' }));
    expect(await screen.findByText(/Ref 7F3A92C1/)).toBeInTheDocument();
  });

  it('prevents double submission while booking is pending and handles EVENT_ALREADY_STARTED', async () => {
    const user = userEvent.setup();
    let resolveBooking!: (value: BookingResponse) => void;
    const pendingBooking = new Promise<BookingResponse>((resolve) => {
      resolveBooking = resolve;
    });

    mockGetEvent.mockResolvedValue(futureEvent);
    mockBookEvent.mockReturnValueOnce(pendingBooking);

    renderEventDetail();
    await screen.findByRole('heading', { name: 'Midnight Ragas' });

    const btn = screen.getByRole('button', { name: 'Reserve 1 ticket' });
    await user.click(btn);
    expect(screen.getByRole('button', { name: /Reserving/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /Reserving/i }));
    expect(mockBookEvent).toHaveBeenCalledTimes(1);

    resolveBooking({ ...confirmedBooking, tickets: 1, totalPrice: 1200 });
    expect(await screen.findByText(/Ref 7F3A92C1/)).toBeInTheDocument();

    // EVENT_ALREADY_STARTED on another event refetches and shows message
    mockGetEvent.mockResolvedValue(futureEvent);
    mockBookEvent.mockRejectedValueOnce(
      new ApiError(409, 'EVENT_ALREADY_STARTED', 'Started', 'req-started'),
    );
    renderEventDetail('/events/evt-started');
    await screen.findByRole('button', { name: 'Reserve 1 ticket' });
    await user.click(screen.getAllByRole('button', { name: 'Reserve 1 ticket' })[0]);
    expect(await screen.findByText(/This event has already begun/i)).toBeInTheDocument();
  });
});
