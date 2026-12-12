import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api/errors';
import { isoToLocalInput, toIsoInstant } from '../../lib/format/datetime';
import { fixtureEvent } from '../../test/fixtures';

const mockGetEvent = vi.fn();
const mockCreateEvent = vi.fn();
const mockUpdateEvent = vi.fn();

vi.mock('../../lib/api/events', () => ({
  getEvent: (...args: unknown[]) => mockGetEvent(...args),
  createEvent: (...args: unknown[]) => mockCreateEvent(...args),
  updateEvent: (...args: unknown[]) => mockUpdateEvent(...args),
}));

import { EventFormPage } from './EventFormPage';

function renderForm(initialEntry: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/admin" element={<h1>Admin Events Route</h1>} />
          <Route path="/admin/events/new" element={<EventFormPage />} />
          <Route path="/admin/events/:id/edit" element={<EventFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('EventFormPage (M7.1)', () => {
  beforeEach(() => {
    mockGetEvent.mockReset();
    mockCreateEvent.mockReset();
    mockUpdateEvent.mockReset();
  });

  it('creates an event with exact DTO payload, shows uppercase code preview, and handles EVENT_CODE_EXISTS', async () => {
    const user = userEvent.setup();
    mockCreateEvent
      .mockRejectedValueOnce(new ApiError(409, 'EVENT_CODE_EXISTS', 'Code exists', 'req-code'))
      .mockResolvedValueOnce(fixtureEvent);

    renderForm('/admin/events/new');

    expect(await screen.findByRole('heading', { name: 'New event' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Event code'), 'evt-99');
    expect(screen.getByText(/EVT-99/)).toBeInTheDocument();

    await user.type(screen.getByLabelText('Event name'), 'Evening Sitar');
    await user.type(screen.getByLabelText('Venue'), 'Town Hall');
    await user.selectOptions(screen.getByLabelText('Category'), 'THEATRE');
    await user.type(screen.getByLabelText('Date & time'), '2099-12-25T19:30');
    await user.type(screen.getByLabelText('Ticket price (INR)'), '950');
    await user.type(screen.getByLabelText('Seats available'), '120');

    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByText(/Another event already uses this code/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Create event' }));

    await waitFor(() => {
      expect(mockCreateEvent).toHaveBeenLastCalledWith({
        code: 'EVT-99',
        name: 'Evening Sitar',
        venue: 'Town Hall',
        category: 'THEATRE',
        dateTime: toIsoInstant('2099-12-25T19:30'),
        ticketPrice: 950,
        seatsAvailable: 120,
      });
    });

    expect(await screen.findByRole('heading', { name: 'Admin Events Route' })).toBeInTheDocument();
  });

  it('displays BAD_REQUEST validation messages from server', async () => {
    const user = userEvent.setup();
    mockCreateEvent.mockRejectedValueOnce(
      new ApiError(400, 'BAD_REQUEST', ['dateTime must be a valid ISO string'], 'req-bad'),
    );

    renderForm('/admin/events/new');

    await user.type(screen.getByLabelText('Event code'), 'EVT-10');
    await user.type(screen.getByLabelText('Event name'), 'Test Show');
    await user.type(screen.getByLabelText('Venue'), 'Main Hall');
    await user.type(screen.getByLabelText('Date & time'), '2099-12-25T19:30');
    await user.type(screen.getByLabelText('Ticket price (INR)'), '500');
    await user.type(screen.getByLabelText('Seats available'), '50');
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByText(/dateTime must be a valid ISO string/i)).toBeInTheDocument();
  });

  it('prefills edit form, shows read-only seats, disables Save until changed, and sends only changed fields', async () => {
    const user = userEvent.setup();
    mockGetEvent.mockResolvedValueOnce(fixtureEvent);
    mockUpdateEvent.mockResolvedValueOnce({ ...fixtureEvent, name: 'Midnight Ragas II' });

    renderForm(`/admin/events/${fixtureEvent.id}/edit`);

    expect(await screen.findByRole('heading', { name: 'Edit event' })).toBeInTheDocument();
    expect(screen.getByLabelText('Event code')).toHaveValue(fixtureEvent.code);
    expect(screen.getByLabelText('Date & time')).toHaveValue(
      isoToLocalInput(fixtureEvent.dateTime),
    );
    expect(screen.getByText(/128 of 500 seats available/i)).toBeInTheDocument();
    expect(screen.queryByLabelText('Seats available')).not.toBeInTheDocument();

    const saveBtn = screen.getByRole('button', { name: 'Save changes' });
    expect(saveBtn).toBeDisabled();

    await user.clear(screen.getByLabelText('Event name'));
    await user.type(screen.getByLabelText('Event name'), 'Midnight Ragas II');
    expect(saveBtn).toBeEnabled();

    await user.click(saveBtn);

    await waitFor(() => {
      expect(mockUpdateEvent).toHaveBeenCalledWith(fixtureEvent.id, {
        name: 'Midnight Ragas II',
      });
    });

    expect(await screen.findByRole('heading', { name: 'Admin Events Route' })).toBeInTheDocument();
  });

  it('handles missing event on edit route', async () => {
    mockGetEvent.mockRejectedValueOnce(
      new ApiError(404, 'EVENT_NOT_FOUND', 'Not found', 'req-404'),
    );

    renderForm('/admin/events/missing-id/edit');
    expect(await screen.findByText(/This event is no longer listed/i)).toBeInTheDocument();
  });
});
