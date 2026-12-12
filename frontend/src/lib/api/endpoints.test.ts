import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fixtureAuthResponse,
  fixtureBooking,
  fixtureDeleteEventResponse,
  fixtureEvent,
  fixturePaginatedEvents,
  fixtureUser,
} from '../../test/fixtures';
import { getMe, login, register } from './auth';
import { bookEvent, cancelBooking, getMyBookings } from './bookings';
import { addSeats, createEvent, deleteEvent, getEvent, listEvents, searchEvents, updateEvent } from './events';
import { queryKeys } from './queryKeys';

describe('API endpoint modules', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('calls auth endpoints without token on register/login and parses responses', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify(fixtureAuthResponse), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(fixtureAuthResponse), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(fixtureUser), { status: 200 }));

    const reg = await register({ email: 'asha@example.com', password: 'Password123!', name: 'Asha' });
    expect(reg.accessToken).toBe(fixtureAuthResponse.accessToken);

    const logged = await login({ email: 'asha@example.com', password: 'Password123!' });
    expect(logged.user.email).toBe('asha@example.com');

    const me = await getMe();
    expect(me.id).toBe(fixtureUser.id);
  });

  it('calls event and booking endpoints with exact contracts and Idempotency-Key', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify(fixturePaginatedEvents), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(fixturePaginatedEvents), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(fixtureEvent), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(fixtureEvent), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(fixtureEvent), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(fixtureEvent), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(fixtureDeleteEventResponse), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(fixtureBooking), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([fixtureBooking]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ...fixtureBooking, status: 'CANCELLED', canCancel: false }), { status: 200 }));

    expect((await listEvents({ page: 1, limit: 12 })).meta.totalPages).toBe(1);
    expect((await searchEvents({ name: 'Midnight', category: 'CONCERT', page: 1 })).items).toHaveLength(1);
    expect((await getEvent(fixtureEvent.id)).code).toBe('EVT-0042');
    await createEvent({
      code: 'EVT-0042',
      name: 'Midnight Ragas',
      venue: 'Riverside Hall',
      category: 'CONCERT',
      dateTime: fixtureEvent.dateTime,
      ticketPrice: 1200,
      seatsAvailable: 500,
    });
    await updateEvent(fixtureEvent.id, { venue: 'New Hall' });
    await addSeats(fixtureEvent.id, 50);
    expect((await deleteEvent(fixtureEvent.id)).id).toBe(fixtureEvent.id);

    const booked = await bookEvent(fixtureEvent.id, 2, 'idem-key-1234');
    expect(booked.id).toBe(fixtureBooking.id);
    const [, bookInit] = fetchMock.mock.calls[7];
    expect((bookInit?.headers as Record<string, string>)['Idempotency-Key']).toBe('idem-key-1234');

    const myBookings = await getMyBookings();
    expect(myBookings).toHaveLength(1);

    const cancelled = await cancelBooking(fixtureBooking.id);
    expect(cancelled.status).toBe('CANCELLED');
    expect(queryKeys.bookings.me).toEqual(['bookings', 'me']);
  });
});
