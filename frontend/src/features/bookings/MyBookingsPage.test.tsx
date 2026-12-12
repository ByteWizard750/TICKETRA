import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api/errors';
import type { BookingResponse } from '../../lib/api/types';
import { fixtureBooking } from '../../test/fixtures';

const mockGetMyBookings = vi.fn();
const mockCancelBooking = vi.fn();

vi.mock('../../lib/api/bookings', () => ({
  bookEvent: vi.fn(),
  getMyBookings: (...args: unknown[]) => mockGetMyBookings(...args),
  cancelBooking: (...args: unknown[]) => mockCancelBooking(...args),
}));

import { MyBookingsPage } from './MyBookingsPage';

const upcomingBooking: BookingResponse = {
  ...fixtureBooking,
  id: 'bkg-1',
  eventId: 'evt-1',
  tickets: 2,
  ticketPrice: 1200,
  totalPrice: 2400,
  status: 'CONFIRMED',
  canCancel: true,
  event: {
    ...fixtureBooking.event,
    id: 'evt-1',
    name: 'Midnight Ragas',
    venue: 'Riverside Hall',
    dateTime: '2099-12-19T14:00:00.000Z',
    deletedAt: null,
  },
};

const pastBooking: BookingResponse = {
  ...fixtureBooking,
  id: 'bkg-2',
  tickets: 1,
  ticketPrice: 500,
  totalPrice: 500,
  status: 'CONFIRMED',
  canCancel: false,
  event: {
    ...fixtureBooking.event,
    id: 'evt-2',
    name: 'Morning Raga Workshop',
    venue: 'Studio 4',
    dateTime: '2020-01-01T09:00:00.000Z',
    deletedAt: null,
  },
};

const cancelledDeletedBooking: BookingResponse = {
  ...fixtureBooking,
  id: 'bkg-3',
  tickets: 4,
  ticketPrice: 800,
  totalPrice: 3200,
  status: 'CANCELLED',
  cancelledAt: '2026-12-08T10:00:00.000Z',
  canCancel: false,
  event: {
    ...fixtureBooking.event,
    id: 'evt-3',
    name: 'Harbour Jazz Trio',
    venue: 'Riverside Hall',
    dateTime: '2099-12-13T14:00:00.000Z',
    deletedAt: '2026-12-09T10:00:00.000Z',
  },
};

function renderMyBookings() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/bookings']}>
        <Routes>
          <Route path="/bookings" element={<MyBookingsPage />} />
          <Route path="/events/:id" element={<h1>Event Detail Route</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('MyBookingsPage & Cancellation (M6.6)', () => {
  beforeEach(() => {
    mockGetMyBookings.mockReset();
    mockCancelBooking.mockReset();
  });

  it('renders raw array bookings in returned order, shows Priced at time of booking, and filters across tabs', async () => {
    const user = userEvent.setup();
    mockGetMyBookings.mockResolvedValueOnce([
      upcomingBooking,
      pastBooking,
      cancelledDeletedBooking,
    ]);

    renderMyBookings();

    expect(await screen.findByRole('heading', { name: 'My Bookings' })).toBeInTheDocument();
    expect(await screen.findByText('Midnight Ragas')).toBeInTheDocument();
    expect(screen.getByText('Morning Raga Workshop')).toBeInTheDocument();
    expect(screen.getByText('Harbour Jazz Trio')).toBeInTheDocument();

    // Priced at time of booking & cancellation explanations
    expect(screen.getAllByText(/Priced at time of booking/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Event has started')).toBeInTheDocument();
    expect(screen.getAllByText(/Cancelled on 8 Dec/i).length).toBeGreaterThanOrEqual(1);

    // Deleted event is not linked to /events/:id
    expect(screen.getByRole('link', { name: 'Midnight Ragas' })).toHaveAttribute(
      'href',
      '/events/evt-1',
    );
    expect(screen.queryByRole('link', { name: 'Harbour Jazz Trio' })).not.toBeInTheDocument();

    // Only upcomingBooking (canCancel === true) has Cancel booking button
    expect(screen.getAllByRole('button', { name: 'Cancel booking' })).toHaveLength(1);

    // Tab filtering: Upcoming
    await user.click(screen.getByRole('tab', { name: /Upcoming/i }));
    expect(screen.getByText('Midnight Ragas')).toBeInTheDocument();
    expect(screen.queryByText('Morning Raga Workshop')).not.toBeInTheDocument();
    expect(screen.queryByText('Harbour Jazz Trio')).not.toBeInTheDocument();

    // Past
    await user.click(screen.getByRole('tab', { name: /Past/i }));
    expect(screen.getByText('Morning Raga Workshop')).toBeInTheDocument();
    expect(screen.queryByText('Midnight Ragas')).not.toBeInTheDocument();

    // Cancelled
    await user.click(screen.getByRole('tab', { name: /Cancelled/i }));
    expect(screen.getByText('Harbour Jazz Trio')).toBeInTheDocument();
    expect(screen.queryByText('Midnight Ragas')).not.toBeInTheDocument();
  });

  it('opens CancelDialog, cancels booking, and refreshes bookings', async () => {
    const user = userEvent.setup();
    const cancelledCopy: BookingResponse = {
      ...upcomingBooking,
      status: 'CANCELLED',
      cancelledAt: '2026-12-12T15:00:00.000Z',
      canCancel: false,
    };

    mockGetMyBookings
      .mockResolvedValueOnce([upcomingBooking])
      .mockResolvedValueOnce([cancelledCopy]);
    mockCancelBooking.mockResolvedValueOnce(cancelledCopy);

    renderMyBookings();

    await screen.findByText('Midnight Ragas');
    await user.click(screen.getByRole('button', { name: 'Cancel booking' }));

    expect(
      await screen.findByText(/Cancel 2 tickets for Midnight Ragas\?/i),
    ).toBeInTheDocument();

    const confirmButtons = screen.getAllByRole('button', { name: 'Cancel booking' });
    await user.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => expect(mockCancelBooking).toHaveBeenCalledWith('bkg-1'));
    expect(await screen.findByText('CANCELLED')).toBeInTheDocument();
  });

  it('handles BOOKING_ALREADY_CANCELLED and EVENT_ALREADY_STARTED in CancelDialog', async () => {
    const user = userEvent.setup();
    mockGetMyBookings.mockResolvedValue([upcomingBooking]);
    mockCancelBooking
      .mockRejectedValueOnce(
        new ApiError(409, 'BOOKING_ALREADY_CANCELLED', 'Already cancelled', 'req-c1'),
      )
      .mockRejectedValueOnce(
        new ApiError(409, 'EVENT_ALREADY_STARTED', 'Already started', 'req-c2'),
      );

    renderMyBookings();

    await screen.findByText('Midnight Ragas');
    await user.click(screen.getByRole('button', { name: 'Cancel booking' }));
    const confirmButtons1 = screen.getAllByRole('button', { name: 'Cancel booking' });
    await user.click(confirmButtons1[confirmButtons1.length - 1]);

    expect(
      await screen.findByText(/This booking was already cancelled/i),
    ).toBeInTheDocument();

    // Keep booking closes dialog, retry triggers EVENT_ALREADY_STARTED
    await user.click(screen.getByRole('button', { name: 'Keep booking' }));
    await user.click(screen.getByRole('button', { name: 'Cancel booking' }));
    const confirmButtons2 = screen.getAllByRole('button', { name: 'Cancel booking' });
    await user.click(confirmButtons2[confirmButtons2.length - 1]);

    expect(await screen.findByText(/This event has already begun/i)).toBeInTheDocument();
  });

  it('renders empty state and error state with Retry', async () => {
    const user = userEvent.setup();
    mockGetMyBookings
      .mockRejectedValueOnce(new ApiError(500, 'INTERNAL_ERROR', 'Boom', 'req-500'))
      .mockResolvedValueOnce([]);

    renderMyBookings();

    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText(/You haven't booked any tickets yet/i)).toBeInTheDocument();
  });

  it('preserves exact server order and renders per-tab empty state', async () => {
    const user = userEvent.setup();
    const first: BookingResponse = {
      ...upcomingBooking,
      id: 'bkg-first',
      event: { ...upcomingBooking.event, name: 'First Returned Event' },
    };
    const second: BookingResponse = {
      ...upcomingBooking,
      id: 'bkg-second',
      event: { ...upcomingBooking.event, name: 'Second Returned Event' },
    };
    mockGetMyBookings.mockResolvedValueOnce([second, first]);

    renderMyBookings();
    await screen.findByText('Second Returned Event');

    const headings = screen
      .getAllByRole('link')
      .map((el) => el.textContent?.trim());
    expect(headings).toEqual(['Second Returned Event', 'First Returned Event']);

    await user.click(screen.getByRole('tab', { name: /Past/i }));
    expect(screen.getByText('No past bookings.')).toBeInTheDocument();
  });
});
