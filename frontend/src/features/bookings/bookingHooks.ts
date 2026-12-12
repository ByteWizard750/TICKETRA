import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelBooking, getMyBookings } from '../../lib/api/bookings';
import { ApiError } from '../../lib/api/errors';
import { queryKeys } from '../../lib/api/queryKeys';

export function useMyBookings() {
  return useQuery({
    queryKey: queryKeys.bookings.me,
    queryFn: ({ signal }) => getMyBookings(signal),
  });
}

export function useCancelBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.me });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
    },
    onError: (err) => {
      if (
        err instanceof ApiError &&
        (err.code === 'BOOKING_ALREADY_CANCELLED' ||
          err.code === 'EVENT_ALREADY_STARTED')
      ) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.me });
        void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      }
    },
  });
}
