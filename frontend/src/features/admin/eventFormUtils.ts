import type { CreateEventInput, UpdateEventInput } from '../../lib/api/events';
import type { EventCategory, EventResponse } from '../../lib/api/types';
import { isoToLocalInput, toIsoInstant } from '../../lib/format/datetime';
import {
  validateEventCode,
  validateEventText,
  validateSeatsCreate,
  validateTicketPrice,
} from '../../lib/validation';

export interface EventFormDraft {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

export type EventFormErrors = Partial<Record<keyof EventFormDraft, string>>;

export function draftFromEvent(event: EventResponse): EventFormDraft {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: isoToLocalInput(event.dateTime),
    ticketPrice: String(event.ticketPrice),
    seatsAvailable: String(event.seatsAvailable),
  };
}

export const EMPTY_EVENT_DRAFT: EventFormDraft = {
  code: '',
  name: '',
  venue: '',
  category: 'CONCERT',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

export function validateEventDraft(
  draft: EventFormDraft,
  mode: 'create' | 'edit',
): EventFormErrors {
  const errors: EventFormErrors = {};

  const codeErr = validateEventCode(draft.code);
  if (codeErr) errors.code = codeErr;

  const nameErr = validateEventText(draft.name, 'Event name');
  if (nameErr) errors.name = nameErr;

  const venueErr = validateEventText(draft.venue, 'Venue');
  if (venueErr) errors.venue = venueErr;

  if (!draft.dateTime.trim() || Number.isNaN(new Date(draft.dateTime).getTime())) {
    errors.dateTime = 'Enter a valid date and time.';
  }

  if (draft.ticketPrice.trim() === '') {
    errors.ticketPrice = 'Ticket price is required.';
  } else {
    const priceErr = validateTicketPrice(Number(draft.ticketPrice));
    if (priceErr) errors.ticketPrice = priceErr;
  }

  if (mode === 'create') {
    if (draft.seatsAvailable.trim() === '') {
      errors.seatsAvailable = 'Seats available is required.';
    } else {
      const seatsErr = validateSeatsCreate(Number(draft.seatsAvailable));
      if (seatsErr) errors.seatsAvailable = seatsErr;
    }
  }

  return errors;
}

export function buildCreatePayload(draft: EventFormDraft): CreateEventInput {
  return {
    code: draft.code.trim().toUpperCase(),
    name: draft.name.trim(),
    venue: draft.venue.trim(),
    category: draft.category,
    dateTime: toIsoInstant(draft.dateTime),
    ticketPrice: Number(draft.ticketPrice),
    seatsAvailable: Number(draft.seatsAvailable),
  };
}

export function buildUpdatePayload(
  draft: EventFormDraft,
  initial: EventResponse,
): UpdateEventInput {
  const diff: UpdateEventInput = {};
  const normalizedCode = draft.code.trim().toUpperCase();
  const trimmedName = draft.name.trim();
  const trimmedVenue = draft.venue.trim();

  if (normalizedCode !== initial.code) {
    diff.code = normalizedCode;
  }
  if (trimmedName !== initial.name) {
    diff.name = trimmedName;
  }
  if (trimmedVenue !== initial.venue) {
    diff.venue = trimmedVenue;
  }
  if (draft.category !== initial.category) {
    diff.category = draft.category;
  }

  if (draft.dateTime.trim() && !Number.isNaN(new Date(draft.dateTime).getTime())) {
    const nextIso = toIsoInstant(draft.dateTime);
    if (nextIso !== new Date(initial.dateTime).toISOString()) {
      diff.dateTime = nextIso;
    }
  }

  if (draft.ticketPrice.trim() !== '') {
    const nextPrice = Number(draft.ticketPrice);
    if (Number.isFinite(nextPrice) && nextPrice !== initial.ticketPrice) {
      diff.ticketPrice = nextPrice;
    }
  }

  return diff;
}
