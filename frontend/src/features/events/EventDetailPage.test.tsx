import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api/errors';
import { fixtureEvent } from '../../test/fixtures';
import { EventDetailPage } from './EventDetailPage';

const mockGetEvent = vi.fn();
vi.mock('../../lib/api/events', () => ({
  getEvent: (...args: unknown[]) => mockGetEvent(...args),
}));

describe('EventDetailPage', () => {
  beforeEach(() => {
    mockGetEvent.mockReset();
  });

  it('renders generic error panel and recovers when Retry is clicked', async () => {
    const user = userEvent.setup();
    mockGetEvent
      .mockRejectedValueOnce(new ApiError(500, 'INTERNAL_ERROR', 'Server failure', 'req-evt-1'))
      .mockResolvedValueOnce(fixtureEvent);

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[`/events/${fixtureEvent.id}`]}>
          <Routes>
            <Route path="/events/:id" element={<EventDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { name: fixtureEvent.name })).toBeInTheDocument();
  });
});
