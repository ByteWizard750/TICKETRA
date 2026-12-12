import { describe, expect, it } from 'vitest';
import type { BookingResponse, EventResponse } from './api/types';
import {
  bookingRef,
  bookingTab,
  cancelReason,
  eventStatus,
  hasStarted,
  isBookDisabled,
  leadEvent,
} from './derive';

const now = new Date('2026-12-12T12:00:00.000Z');

function makeEvent(overrides: Partial<EventResponse> = {}): EventResponse {
  return {
    id: 'evt-1',
    code: 'EVT-001',
    name: 'Midnight Ragas',
    venue: 'Riverside Hall',
    category: 'CONCERT',
    dateTime: '2026-12-19T14:00:00.000Z',
    ticketPrice: 1200,
    totalSeats: 100,
    seatsAvailable: 50,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeBooking(overrides: Partial<BookingResponse> = {}): BookingResponse {
  return {
    id: '7f3a92c1-0000-0000-0000-000000000001',
    userId: 'u1',
    eventId: 'evt-1',
    tickets: 2,
    ticketPrice: 1200,
    totalPrice: 2400,
    status: 'CONFIRMED',
    bookedAt: '2026-12-10T10:00:00.000Z',
    cancelledAt: null,
    canCancel: true,
    event: {
      id: 'evt-1',
      code: 'EVT-001',
      name: 'Midnight Ragas',
      venue: 'Riverside Hall',
      category: 'CONCERT',
      dateTime: '2026-12-19T14:00:00.000Z',
      deletedAt: null,
    },
    ...overrides,
  };
}

describe('derive helpers', () => {
  it('derives eventStatus with exact priority and 10% FEW LEFT boundary', () => {
    expect(hasStarted(makeEvent({ dateTime: '2026-12-12T12:00:00.000Z' }), now)).toBe(true);
    expect(
      eventStatus(makeEvent({ dateTime: '2026-12-12T11:00:00.000Z', seatsAvailable: 0 }), now),
    ).toBe('STARTED');
    expect(eventStatus(makeEvent({ seatsAvailable: 0, totalSeats: 100 }), now)).toBe('SOLD OUT');
    expect(eventStatus(makeEvent({ seatsAvailable: 10, totalSeats: 100 }), now)).toBe('FEW LEFT');
    expect(eventStatus(makeEvent({ seatsAvailable: 11, totalSeats: 100 }), now)).toBe('ON SALE');
    expect(eventStatus(makeEvent({ seatsAvailable: 0, totalSeats: 0 }), now)).toBe('SOLD OUT');
    expect(isBookDisabled(makeEvent({ seatsAvailable: 0 }), now)).toBe(true);
    expect(isBookDisabled(makeEvent({ seatsAvailable: 5 }), now)).toBe(false);
  });

  it('selects leadEvent as first upcoming non-sold-out event', () => {
    const soldOut = makeEvent({ id: '1', seatsAvailable: 0 });
    const started = makeEvent({ id: '2', dateTime: '2026-12-10T00:00:00.000Z' });
    const available = makeEvent({ id: '3', seatsAvailable: 12 });

    expect(leadEvent([soldOut, started, available], now)?.id).toBe('3');
    expect(leadEvent([soldOut, started], now)).toBeNull();
  });

  it('derives bookingTab, cancelReason, and bookingRef', () => {
    const upcoming = makeBooking();
    const past = makeBooking({
      canCancel: false,
      event: { ...makeBooking().event, dateTime: '2026-12-10T00:00:00.000Z' },
    });
    const cancelled = makeBooking({
      status: 'CANCELLED',
      cancelledAt: '2026-12-11T09:00:00.000Z',
      canCancel: false,
    });

    expect(bookingTab(upcoming, now)).toBe('upcoming');
    expect(bookingTab(past, now)).toBe('past');
    expect(bookingTab(cancelled, now)).toBe('cancelled');

    expect(cancelReason(upcoming)).toBeNull();
    expect(cancelReason(past)).toBe('Event has started');
    expect(cancelReason(cancelled)).toMatch(/^Cancelled on /);
    expect(bookingRef(upcoming.id)).toBe('7F3A92C1');
  });
});
