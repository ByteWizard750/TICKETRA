import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api/errors';
import type { EventResponse, Paginated } from '../../lib/api/types';
import { endOfLocalDayIso, startOfLocalDayIso } from '../../lib/format/datetime';
import { fixtureEvent } from '../../test/fixtures';

const mockListEvents = vi.fn();
const mockSearchEvents = vi.fn();

vi.mock('../../lib/api/events', () => ({
  listEvents: (...args: unknown[]) => mockListEvents(...args),
  searchEvents: (...args: unknown[]) => mockSearchEvents(...args),
}));

import { BrowsePage } from './BrowsePage';

const futureSaleEvent: EventResponse = {
  ...fixtureEvent,
  id: 'evt-1',
  code: 'EVT-0042',
  name: 'Midnight Ragas',
  venue: 'Riverside Hall',
  category: 'CONCERT',
  dateTime: '2099-12-19T14:00:00.000Z',
  ticketPrice: 1200,
  totalSeats: 500,
  seatsAvailable: 40,
};

const futureSoldOutEvent: EventResponse = {
  ...fixtureEvent,
  id: 'evt-2',
  code: 'EVT-0043',
  name: 'City Derby',
  venue: 'North Stadium',
  category: 'SPORTS',
  dateTime: '2099-12-19T10:30:00.000Z',
  ticketPrice: 450,
  totalSeats: 200,
  seatsAvailable: 0,
};

const pastStartedEvent: EventResponse = {
  ...fixtureEvent,
  id: 'evt-3',
  code: 'EVT-0001',
  name: 'Morning Raga Workshop',
  venue: 'Studio 4',
  category: 'OTHER',
  dateTime: '2020-01-01T09:00:00.000Z',
  ticketPrice: 500,
  totalSeats: 100,
  seatsAvailable: 50,
};

const multiPageResponse: Paginated<EventResponse> = {
  items: [futureSoldOutEvent, futureSaleEvent],
  meta: {
    page: 1,
    limit: 12,
    total: 26,
    totalPages: 3,
  },
};

function renderBrowse(initialEntry = '/') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/" element={<BrowsePage />} />
          <Route path="/events/:id" element={<h1>Event Detail Route</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('BrowsePage & Event Discovery (M6.4)', () => {
  beforeEach(() => {
    mockListEvents.mockReset();
    mockSearchEvents.mockReset();
  });

  it('uses GET /events without filters, renders LeadStory, date-grouped EventIndex, Book buttons, and pagination', async () => {
    mockListEvents.mockResolvedValueOnce(multiPageResponse);

    renderBrowse('/');

    // Loading skeleton appears initially
    expect(screen.getByLabelText(/loading programme/i)).toBeInTheDocument();

    expect(await screen.findByText('City Derby')).toBeInTheDocument();
    expect(mockListEvents).toHaveBeenCalledWith({ page: 1, limit: 12 }, expect.anything());
    expect(mockSearchEvents).not.toHaveBeenCalled();

    // LeadStory selects first bookable upcoming event (Midnight Ragas)
    expect(screen.getAllByText('Midnight Ragas').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('FEW LEFT').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('SOLD OUT')).toBeInTheDocument();

    // Every event row has a Book button; sold-out is disabled, on-sale is enabled
    const bookButtons = screen.getAllByRole('button', { name: 'Book' });
    expect(bookButtons).toHaveLength(2);
    expect(bookButtons[0]).toBeDisabled();
    expect(bookButtons[1]).toBeEnabled();

    // Pagination & total display
    expect(screen.getByText(/Page 1 of 3/i)).toBeInTheDocument();
    expect(screen.getAllByText(/26 events/i).length).toBeGreaterThanOrEqual(1);
  });

  it('uses GET /events/search with active filters, converts local dates to ISO instants, and omits blanks', async () => {
    const user = userEvent.setup();
    mockListEvents.mockResolvedValueOnce(multiPageResponse);
    mockSearchEvents.mockResolvedValue({
      items: [futureSaleEvent],
      meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
    });

    renderBrowse('/?page=2');

    await screen.findByText('City Derby');
    mockSearchEvents.mockClear();

    await user.click(screen.getByRole('button', { name: 'Concert' }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        { category: 'CONCERT', page: 1, limit: 12 },
        expect.anything(),
      );
    });

    // Apply name + date range
    await user.type(screen.getByLabelText('Event name'), 'Ragas');
    await user.type(screen.getByLabelText('From'), '2099-12-18');
    await user.type(screen.getByLabelText('To'), '2099-12-20');
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenLastCalledWith(
        {
          name: 'Ragas',
          category: 'CONCERT',
          dateFrom: startOfLocalDayIso('2099-12-18'),
          dateTo: endOfLocalDayIso('2099-12-20'),
          page: 1,
          limit: 12,
        },
        expect.anything(),
      );
    });
  });

  it('blocks invalid price and date ranges without calling searchEvents', async () => {
    const user = userEvent.setup();
    mockListEvents.mockResolvedValueOnce(multiPageResponse);

    renderBrowse('/');
    await screen.findByText('City Derby');

    await user.type(screen.getByLabelText('Min price'), '2000');
    await user.type(screen.getByLabelText('Max price'), '500');
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));

    expect(await screen.findByText(/Minimum price cannot exceed maximum price/i)).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Min price'));
    await user.clear(screen.getByLabelText('Max price'));
    await user.type(screen.getByLabelText('From'), '2099-12-25');
    await user.type(screen.getByLabelText('To'), '2099-12-20');
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));

    expect(await screen.findByText(/Start date cannot be after end date/i)).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it('disables Book button for started events, renders empty state with Clear, and handles API errors with Retry', async () => {
    const user = userEvent.setup();
    mockListEvents.mockResolvedValueOnce({
      items: [pastStartedEvent],
      meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
    });

    renderBrowse('/');
    await screen.findByText('Morning Raga Workshop');
    expect(screen.getByText('STARTED')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled();

    // Empty filtered state
    mockSearchEvents.mockResolvedValueOnce({
      items: [],
      meta: { page: 1, limit: 12, total: 0, totalPages: 1 },
    });
    mockListEvents.mockRejectedValueOnce(new ApiError(500, 'INTERNAL_ERROR', 'Server error', 'req-99'));

    renderBrowse('/?name=Nonexistent');
    expect(await screen.findByText(/No events match these filters/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('preserves existing results while paginating and navigates to event detail on Book', async () => {
    const user = userEvent.setup();
    let resolvePage2!: (value: Paginated<EventResponse>) => void;
    const page2Promise = new Promise<Paginated<EventResponse>>((resolve) => {
      resolvePage2 = resolve;
    });

    mockListEvents.mockResolvedValueOnce(multiPageResponse).mockReturnValueOnce(page2Promise);

    renderBrowse('/');
    await screen.findByText('City Derby');

    await user.click(screen.getByRole('button', { name: /Next/i }));

    // Existing results stay visible while page 2 is in flight
    expect(screen.getByText('City Derby')).toBeInTheDocument();
    expect(mockListEvents).toHaveBeenLastCalledWith({ page: 2, limit: 12 }, expect.anything());

    resolvePage2({
      items: [futureSaleEvent],
      meta: { page: 2, limit: 12, total: 26, totalPages: 3 },
    });

    expect(await screen.findByText(/Page 2 of 3/i)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Midnight Ragas' }));
    expect(await screen.findByRole('heading', { name: 'Event Detail Route' })).toBeInTheDocument();
  });
});
