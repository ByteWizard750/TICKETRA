import type {
  ApiErrorBody,
  AuthResponse,
  BookingResponse,
  DeleteEventResponse,
  EventResponse,
  Paginated,
  User,
} from '../lib/api/types';

export const fixtureUser: User = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'asha@example.com',
  name: 'Asha',
  role: 'USER',
  createdAt: '2026-12-12T07:12:00.000Z',
};

export const fixtureAdmin: User = {
  id: '00000000-0000-4000-8000-000000000002',
  email: 'admin@ticketra.local',
  name: 'Ticketra Admin',
  role: 'ADMIN',
  createdAt: '2026-12-12T07:12:00.000Z',
};

export const fixtureAuthResponse: AuthResponse = {
  accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.sig',
  user: fixtureUser,
};

export const fixtureEvent: EventResponse = {
  id: '11111111-1111-4111-8111-111111111111',
  code: 'EVT-0042',
  name: 'Midnight Ragas',
  venue: 'Riverside Hall',
  category: 'CONCERT',
  dateTime: '2026-12-19T14:00:00.000Z',
  ticketPrice: 1200,
  totalSeats: 500,
  seatsAvailable: 128,
  createdAt: '2026-12-12T07:22:00.000Z',
  updatedAt: '2026-12-12T07:22:00.000Z',
};

export const fixturePaginatedEvents: Paginated<EventResponse> = {
  items: [fixtureEvent],
  meta: {
    page: 1,
    limit: 12,
    total: 1,
    totalPages: 1,
  },
};

export const fixtureBooking: BookingResponse = {
  id: '7f3a92c1-1111-4111-8111-111111111111',
  userId: fixtureUser.id,
  eventId: fixtureEvent.id,
  tickets: 2,
  ticketPrice: 1200,
  totalPrice: 2400,
  status: 'CONFIRMED',
  bookedAt: '2026-12-12T07:27:00.000Z',
  cancelledAt: null,
  canCancel: true,
  event: {
    id: fixtureEvent.id,
    code: fixtureEvent.code,
    name: fixtureEvent.name,
    venue: fixtureEvent.venue,
    category: fixtureEvent.category,
    dateTime: fixtureEvent.dateTime,
    deletedAt: null,
  },
};

export const fixtureDeleteEventResponse: DeleteEventResponse = {
  id: fixtureEvent.id,
  deletedAt: '2026-12-12T08:00:00.000Z',
};

export const fixtureBadRequestError: ApiErrorBody = {
  statusCode: 400,
  code: 'BAD_REQUEST',
  message: ['tickets must not be less than 1'],
  timestamp: '2026-12-12T07:27:00.000Z',
  path: '/api/events/11111111-1111-4111-8111-111111111111/book',
  requestId: 'req-001',
};

export const fixtureSeatsUnavailableError: ApiErrorBody = {
  statusCode: 409,
  code: 'SEATS_UNAVAILABLE',
  message: 'Not enough seats available',
  timestamp: '2026-12-12T07:27:00.000Z',
  path: '/api/events/11111111-1111-4111-8111-111111111111/book',
  requestId: 'req-002',
  details: { available: 2 },
};
