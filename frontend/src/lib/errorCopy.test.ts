import { describe, expect, it } from 'vitest';
import { ApiError, NetworkError } from './api/errors';
import { errorCopy } from './errorCopy';

describe('errorCopy', () => {
  it('maps every verified backend error code and NetworkError to clear editorial copy', () => {
    const codes = [
      'BAD_REQUEST',
      'INVALID_CREDENTIALS',
      'UNAUTHORIZED',
      'INVALID_TOKEN',
      'FORBIDDEN',
      'NOT_BOOKING_OWNER',
      'NOT_FOUND',
      'EVENT_NOT_FOUND',
      'BOOKING_NOT_FOUND',
      'EMAIL_ALREADY_EXISTS',
      'EVENT_CODE_EXISTS',
      'SEATS_UNAVAILABLE',
      'EVENT_ALREADY_STARTED',
      'BOOKING_ALREADY_CANCELLED',
      'EVENT_HAS_ACTIVE_BOOKINGS',
      'CONFLICT_RETRY',
      'IDEMPOTENCY_KEY_REUSED',
      'INVALID_IDEMPOTENCY_KEY',
      'EMPTY_UPDATE',
      'INVALID_PRICE_RANGE',
      'INVALID_DATE_RANGE',
    ];

    for (const code of codes) {
      const err = new ApiError(400, code, ['Sample message'], 'req-123', { available: 3 });
      const copy = errorCopy(err);
      expect(copy.heading.length).toBeGreaterThan(0);
      expect(copy.requestId).toBe('req-123');
    }

    const seatsCopy = errorCopy(
      new ApiError(409, 'SEATS_UNAVAILABLE', 'Not enough seats', 'req-9', { available: 4 }),
    );
    expect(seatsCopy.message).toContain('4');

    const netCopy = errorCopy(new NetworkError());
    expect(netCopy.message).toContain("Can't reach the server");

    const unknownCopy = errorCopy(new ApiError(500, 'INTERNAL_SERVER_ERROR', 'Boom', 'req-500'));
    expect(unknownCopy.message).toBe('Something went wrong.');
    expect(unknownCopy.requestId).toBe('req-500');
  });
});
