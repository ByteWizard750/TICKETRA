import { ApiError, NetworkError } from './api/errors';

export interface ErrorCopyResult {
  heading: string;
  message: string | string[];
  requestId?: string | null;
}

export function errorCopy(error: unknown): ErrorCopyResult {
  if (error instanceof NetworkError) {
    return {
      heading: "That didn't work",
      message: "Can't reach the server. Check your connection and try again.",
    };
  }

  if (error instanceof ApiError) {
    const requestId = error.requestId;

    switch (error.code) {
      case 'BAD_REQUEST':
        return {
          heading: 'Please correct',
          message: error.apiMessage,
          requestId,
        };
      case 'INVALID_CREDENTIALS':
        return {
          heading: "That didn't work",
          message: "That email and password don't match.",
          requestId,
        };
      case 'UNAUTHORIZED':
      case 'INVALID_TOKEN':
        return {
          heading: 'Session ended',
          message: 'Please sign in again to continue.',
          requestId,
        };
      case 'FORBIDDEN':
      case 'NOT_BOOKING_OWNER':
        return {
          heading: "That didn't work",
          message: "You don't have access to that.",
          requestId,
        };
      case 'NOT_FOUND':
      case 'EVENT_NOT_FOUND':
      case 'BOOKING_NOT_FOUND':
        return {
          heading: 'Not found',
          message: 'This event is no longer listed.',
          requestId,
        };
      case 'EMAIL_ALREADY_EXISTS':
        return {
          heading: 'Please correct',
          message: 'That email is already registered.',
          requestId,
        };
      case 'EVENT_CODE_EXISTS':
        return {
          heading: 'Please correct',
          message: 'Another event already uses this code.',
          requestId,
        };
      case 'SEATS_UNAVAILABLE': {
        const available = error.details?.available;
        return {
          heading: "That didn't work",
          message:
            available !== undefined
              ? `Only ${available} seats remain. We've adjusted your selection.`
              : 'Not enough seats remain for this selection.',
          requestId,
        };
      }
      case 'EVENT_ALREADY_STARTED':
        return {
          heading: "That didn't work",
          message: 'This event has already begun.',
          requestId,
        };
      case 'BOOKING_ALREADY_CANCELLED':
        return {
          heading: "That didn't work",
          message: 'This booking was already cancelled.',
          requestId,
        };
      case 'EVENT_HAS_ACTIVE_BOOKINGS':
        return {
          heading: "That didn't work",
          message: "This event has confirmed bookings and hasn't started, so it can't be deleted yet.",
          requestId,
        };
      case 'CONFLICT_RETRY':
        return {
          heading: "That didn't work",
          message: 'That changed while you were booking. Please try again.',
          requestId,
        };
      case 'IDEMPOTENCY_KEY_REUSED':
      case 'INVALID_IDEMPOTENCY_KEY':
        return {
          heading: "That didn't work",
          message: 'Something went wrong. Please try again.',
          requestId,
        };
      case 'EMPTY_UPDATE':
      case 'INVALID_PRICE_RANGE':
      case 'INVALID_DATE_RANGE':
        return {
          heading: 'Please correct',
          message: error.apiMessage,
          requestId,
        };
      default:
        return {
          heading: "That didn't work",
          message: 'Something went wrong.',
          requestId,
        };
    }
  }

  return {
    heading: "That didn't work",
    message: 'Something went wrong.',
  };
}
