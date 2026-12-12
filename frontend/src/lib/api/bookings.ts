import { request } from './client';
import type { BookingResponse } from './types';

export function bookEvent(
  eventId: string,
  tickets: number,
  idempotencyKey?: string,
): Promise<BookingResponse> {
  return request<BookingResponse>(`/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
  });
}

export function getMyBookings(signal?: AbortSignal): Promise<BookingResponse[]> {
  return request<BookingResponse[]>('/bookings/me', { signal });
}

export function cancelBooking(bookingId: string): Promise<BookingResponse> {
  return request<BookingResponse>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });
}
