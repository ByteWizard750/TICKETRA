import { describe, expect, it } from 'vitest';
import { getOrCreateAttempt, shouldKeepAttemptOnError } from './idempotency';

describe('idempotency lifecycle', () => {
  it('reuses key for same (eventId, tickets) and generates new key when pair changes', () => {
    const first = getOrCreateAttempt(null, 'evt-1', 2, () => 'key-1');
    expect(first).toEqual({ eventId: 'evt-1', tickets: 2, key: 'key-1' });

    const reused = getOrCreateAttempt(first, 'evt-1', 2, () => 'key-2');
    expect(reused).toEqual({ eventId: 'evt-1', tickets: 2, key: 'key-1' });

    const changedQty = getOrCreateAttempt(first, 'evt-1', 3, () => 'key-3');
    expect(changedQty).toEqual({ eventId: 'evt-1', tickets: 3, key: 'key-3' });

    const changedEvent = getOrCreateAttempt(first, 'evt-2', 2, () => 'key-4');
    expect(changedEvent).toEqual({ eventId: 'evt-2', tickets: 2, key: 'key-4' });
  });

  it('keeps attempt only on network error, 5xx, or CONFLICT_RETRY', () => {
    expect(shouldKeepAttemptOnError(undefined)).toBe(true);
    expect(shouldKeepAttemptOnError(500, 'INTERNAL_SERVER_ERROR')).toBe(true);
    expect(shouldKeepAttemptOnError(503, 'DATABASE_UNAVAILABLE')).toBe(true);
    expect(shouldKeepAttemptOnError(409, 'CONFLICT_RETRY')).toBe(true);

    expect(shouldKeepAttemptOnError(409, 'SEATS_UNAVAILABLE')).toBe(false);
    expect(shouldKeepAttemptOnError(409, 'EVENT_ALREADY_STARTED')).toBe(false);
    expect(shouldKeepAttemptOnError(422, 'IDEMPOTENCY_KEY_REUSED')).toBe(false);
    expect(shouldKeepAttemptOnError(400, 'BAD_REQUEST')).toBe(false);
    expect(shouldKeepAttemptOnError(401, 'UNAUTHORIZED')).toBe(false);
  });
});
