import type { BookingResponse, EventResponse } from './api/types';
import { formatShortDate } from './format/datetime';

export type DerivedEventStatus = 'ON SALE' | 'FEW LEFT' | 'SOLD OUT' | 'STARTED';
export type BookingTab = 'upcoming' | 'past' | 'cancelled';

export function hasStarted(event: Pick<EventResponse, 'dateTime'>, now: Date): boolean {
  return new Date(event.dateTime) <= now;
}

export function eventStatus(
  event: Pick<EventResponse, 'dateTime' | 'seatsAvailable' | 'totalSeats'>,
  now: Date,
): DerivedEventStatus {
  if (hasStarted(event, now)) {
    return 'STARTED';
  }
  if (event.seatsAvailable === 0) {
    return 'SOLD OUT';
  }
  if (event.totalSeats > 0 && event.seatsAvailable / event.totalSeats <= 0.1) {
    return 'FEW LEFT';
  }
  return 'ON SALE';
}

export function isBookDisabled(
  event: Pick<EventResponse, 'dateTime' | 'seatsAvailable' | 'totalSeats'>,
  now: Date,
): boolean {
  const status = eventStatus(event, now);
  return status === 'SOLD OUT' || status === 'STARTED';
}

export function leadEvent(items: EventResponse[], now: Date): EventResponse | null {
  return items.find((item) => item.seatsAvailable > 0 && !hasStarted(item, now)) ?? null;
}

export function bookingTab(
  booking: Pick<BookingResponse, 'status' | 'event'>,
  now: Date,
): BookingTab {
  if (booking.status === 'CANCELLED') {
    return 'cancelled';
  }
  if (new Date(booking.event.dateTime) > now) {
    return 'upcoming';
  }
  return 'past';
}

export function cancelReason(
  booking: Pick<BookingResponse, 'status' | 'cancelledAt' | 'canCancel'>,
): string | null {
  if (booking.status === 'CANCELLED') {
    return booking.cancelledAt
      ? `Cancelled on ${formatShortDate(booking.cancelledAt)}`
      : 'Cancelled';
  }
  if (!booking.canCancel) {
    return 'Event has started';
  }
  return null;
}

export function bookingRef(id: string): string {
  return id.slice(0, 8).toUpperCase();
}
