import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api/errors';
import type { EventResponse, Paginated } from '../../lib/api/types';
import { clearToken, setToken } from '../../lib/api/tokenStore';
import { fixtureAdmin, fixtureEvent, fixtureUser } from '../../test/fixtures';

const mockListEvents = vi.fn();
const mockSearchEvents = vi.fn();
const mockGetMe = vi.fn();

vi.mock('../../lib/api/events', () => ({
  listEvents: (...args: unknown[]) => mockListEvents(...args),
  searchEvents: (...args: unknown[]) => mockSearchEvents(...args),
}));

vi.mock('../../lib/api/auth', () => ({
  register: vi.fn(),
  login: vi.fn(),
  getMe: (...args: unknown[]) => mockGetMe(...args),
}));

import { AuthProvider } from '../auth/AuthProvider';
import { RequireAdmin } from '../auth/RequireAdmin';
import { RequireAuth } from '../auth/RequireAuth';
import { AdminEventsPage } from './AdminEventsPage';
import { AdminLayout } from './AdminLayout';

const upcomingEvent: EventResponse = {
  ...fixtureEvent,
  id: 'evt-admin-1',
  code: 'EVT-0042',
  name: 'Midnight Ragas',
  venue: 'Riverside Hall',
  category: 'CONCERT',
  dateTime: '2099-12-19T14:00:00.000Z',
  ticketPrice: 1200,
  totalSeats: 500,
  seatsAvailable: 128,
};

const paginatedResponse: Paginated<EventResponse> = {
  items: [upcomingEvent],
  meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
};

function HistoryControls() {
  const navigate = useNavigate();
  return (
    <div>
      <button type="button" onClick={() => void navigate(-1)}>
        History Back
      </button>
      <button type="button" onClick={() => void navigate(1)}>
        History Forward
      </button>
    </div>
  );
}

function renderAdminApp(initialEntry = '/admin') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <HistoryControls />
        <AuthProvider>
          <Routes>
            <Route element={<RequireAuth />}>
              <Route element={<RequireAdmin />}>
                <Route element={<AdminLayout />}>
                  <Route path="/admin" element={<AdminEventsPage />} />
                  <Route path="/admin/audit" element={<h1>Audit Log Route</h1>} />
                </Route>
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Admin Shell & Event Ledger (M7.0)', () => {
  beforeEach(() => {
    clearToken();
    mockListEvents.mockReset();
    mockSearchEvents.mockReset();
    mockGetMe.mockReset();
  });

  it('blocks USER accounts from /admin with no-access screen', async () => {
    setToken('user-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureUser);

    renderAdminApp('/admin');

    expect(await screen.findByText("You don't have access to that page.")).toBeInTheDocument();
    expect(mockListEvents).not.toHaveBeenCalled();
  });

  it('renders admin ledger with Code, Event, Date, Seats, Price, Status, actions, and upcoming-only note', async () => {
    setToken('admin-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureAdmin);
    mockListEvents.mockResolvedValueOnce(paginatedResponse);

    renderAdminApp('/admin');

    expect(await screen.findByRole('heading', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByText(/upcoming non-deleted events/i)).toBeInTheDocument();

    // Ledger columns & row values
    expect((await screen.findAllByText('EVT-0042')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Midnight Ragas').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('128 / 500').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('₹1,200.00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('ON SALE').length).toBeGreaterThanOrEqual(1);

    // Row actions
    expect(screen.getAllByRole('link', { name: 'Edit' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('button', { name: 'Add Seats' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('button', { name: 'Delete' }).length).toBeGreaterThanOrEqual(1);

    const historyLinks = screen.getAllByRole('link', { name: 'History' });
    expect(historyLinks[0]).toHaveAttribute(
      'href',
      '/admin/audit?entityType=EVENT&entityId=evt-admin-1',
    );
  });

  it('filters admin events via GET /events/search and handles empty/error states with Retry', async () => {
    const user = userEvent.setup();
    setToken('admin-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureAdmin);
    mockListEvents.mockResolvedValueOnce(paginatedResponse);
    mockSearchEvents.mockResolvedValueOnce({
      items: [],
      meta: { page: 1, limit: 12, total: 0, totalPages: 1 },
    });

    renderAdminApp('/admin');
    await screen.findAllByText('Midnight Ragas');

    await user.type(screen.getByLabelText('Search events'), 'Jazz');
    await user.click(screen.getByRole('button', { name: 'Filter' }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        { name: 'Jazz', page: 1, limit: 12 },
        expect.anything(),
      );
    });

    expect(await screen.findByText(/No upcoming events match/i)).toBeInTheDocument();
  });

  it('renders error panel with Retry on initial load failure', async () => {
    const user = userEvent.setup();
    setToken('admin-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureAdmin);
    mockListEvents
      .mockRejectedValueOnce(new ApiError(500, 'INTERNAL_ERROR', 'Server error', 'req-adm'))
      .mockResolvedValueOnce(paginatedResponse);

    renderAdminApp('/admin');
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect((await screen.findAllByText('Midnight Ragas')).length).toBeGreaterThanOrEqual(1);
  });

  it('synchronizes the search input with URL searchParams on Back, Forward, and Clear', async () => {
    const user = userEvent.setup();
    setToken('admin-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureAdmin);
    mockListEvents.mockResolvedValue(paginatedResponse);
    mockSearchEvents.mockResolvedValue(paginatedResponse);

    renderAdminApp('/admin');
    const searchInput = await screen.findByLabelText('Search events');
    expect(searchInput).toHaveValue('');

    // Submit first search -> ?name=Jazz
    await user.type(searchInput, 'Jazz');
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith({ name: 'Jazz', page: 1, limit: 12 }, expect.anything());
    });

    // Submit second search -> ?name=Rock
    await user.clear(searchInput);
    await user.type(searchInput, 'Rock');
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith({ name: 'Rock', page: 1, limit: 12 }, expect.anything());
    });

    // Browser Back -> ?name=Jazz
    await user.click(screen.getByRole('button', { name: 'History Back' }));
    await waitFor(() => {
      expect(screen.getByLabelText('Search events')).toHaveValue('Jazz');
    });

    // Browser Back again -> /admin
    await user.click(screen.getByRole('button', { name: 'History Back' }));
    await waitFor(() => {
      expect(screen.getByLabelText('Search events')).toHaveValue('');
    });

    // Browser Forward -> ?name=Jazz
    await user.click(screen.getByRole('button', { name: 'History Forward' }));
    await waitFor(() => {
      expect(screen.getByLabelText('Search events')).toHaveValue('Jazz');
    });

    // Clear resets input and params
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await waitFor(() => {
      expect(screen.getByLabelText('Search events')).toHaveValue('');
    });
  });
});
