import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { bookEvent } from '../../lib/api/bookings';
import { ApiError } from '../../lib/api/errors';
import { queryKeys } from '../../lib/api/queryKeys';
import type { BookingResponse } from '../../lib/api/types';
import {
  getOrCreateAttempt,
  shouldKeepAttemptOnError,
  type IdempotencyAttempt,
} from '../../lib/idempotency';
import { validateTickets } from '../../lib/validation';

export interface UseBookingMutationOptions {
  eventId: string;
  onClampQuantity?: (available: number) => void;
}

export function useBookingMutation({ eventId, onClampQuantity }: UseBookingMutationOptions) {
  const queryClient = useQueryClient();
  const attemptRef = useRef<IdempotencyAttempt | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingResponse | null>(null);

  const mutation = useMutation({
    mutationFn: async (tickets: number) => {
      const attempt = getOrCreateAttempt(attemptRef.current, eventId, tickets);
      attemptRef.current = attempt;
      return bookEvent(eventId, tickets, attempt.key);
    },
    onSuccess: (booking) => {
      attemptRef.current = null;
      setValidationError(null);
      setConfirmedBooking(booking);
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.me });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (!shouldKeepAttemptOnError(err.status, err.code)) {
          attemptRef.current = null;
        }
        if (err.code === 'SEATS_UNAVAILABLE') {
          const available = err.details?.available;
          if (typeof available === 'number' && available >= 1) {
            onClampQuantity?.(available);
          }
          void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
        } else if (err.code === 'EVENT_ALREADY_STARTED') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
        }
      }
      // NetworkError -> shouldKeepAttemptOnError is true; keep attemptRef.current
    },
  });

  const reserve = useCallback(
    (tickets: number) => {
      if (mutation.isPending) {
        return;
      }
      const err = validateTickets(tickets);
      if (err) {
        setValidationError(err);
        return;
      }
      setValidationError(null);
      mutation.mutate(tickets);
    },
    [mutation],
  );

  const resetBookingState = useCallback(() => {
    attemptRef.current = null;
    setValidationError(null);
    setConfirmedBooking(null);
    mutation.reset();
  }, [mutation]);

  return {
    reserve,
    resetBookingState,
    isPending: mutation.isPending,
    error: mutation.error,
    validationError,
    confirmedBooking,
  };
}
