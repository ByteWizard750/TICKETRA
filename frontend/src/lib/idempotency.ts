export interface IdempotencyAttempt {
  eventId: string;
  tickets: number;
  key: string;
}

export function getOrCreateAttempt(
  current: IdempotencyAttempt | null,
  eventId: string,
  tickets: number,
  generateKey: () => string = () => crypto.randomUUID(),
): IdempotencyAttempt {
  if (current && current.eventId === eventId && current.tickets === tickets) {
    return current;
  }
  return {
    eventId,
    tickets,
    key: generateKey(),
  };
}

export function shouldKeepAttemptOnError(status?: number, code?: string): boolean {
  if (status === undefined) {
    return true;
  }
  if (status >= 500) {
    return true;
  }
  return code === 'CONFLICT_RETRY';
}
