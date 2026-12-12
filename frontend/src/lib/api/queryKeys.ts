import type { SearchEventsParams } from './events';

export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  events: {
    all: ['events'] as const,
    list: (params: SearchEventsParams) => ['events', 'list', params] as const,
    detail: (id: string) => ['events', 'detail', id] as const,
  },
  bookings: {
    me: ['bookings', 'me'] as const,
  },
  audit: {
    all: ['audit'] as const,
    list: (params: Record<string, string | number | undefined>) => ['audit', params] as const,
  },
};
