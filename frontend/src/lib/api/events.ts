import { request } from './client';
import type {
  DeleteEventResponse,
  EventCategory,
  EventResponse,
  Paginated,
} from './types';

export interface ListEventsParams {
  page?: number;
  limit?: number;
}

export interface SearchEventsParams {
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<Omit<CreateEventInput, 'seatsAvailable'>>;

export function listEvents(
  params: ListEventsParams = {},
  signal?: AbortSignal,
): Promise<Paginated<EventResponse>> {
  return request<Paginated<EventResponse>>('/events', {
    query: {
      page: params.page,
      limit: params.limit,
    },
    signal,
  });
}

export function searchEvents(
  params: SearchEventsParams,
  signal?: AbortSignal,
): Promise<Paginated<EventResponse>> {
  return request<Paginated<EventResponse>>('/events/search', {
    query: {
      name: params.name,
      venue: params.venue,
      category: params.category,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      page: params.page,
      limit: params.limit,
    },
    signal,
  });
}

export function getEvent(id: string, signal?: AbortSignal): Promise<EventResponse> {
  return request<EventResponse>(`/events/${id}`, { signal });
}

export function createEvent(input: CreateEventInput): Promise<EventResponse> {
  return request<EventResponse>('/events', {
    method: 'POST',
    body: input,
  });
}

export function updateEvent(id: string, input: UpdateEventInput): Promise<EventResponse> {
  return request<EventResponse>(`/events/${id}`, {
    method: 'PUT',
    body: input,
  });
}

export function addSeats(id: string, seats: number): Promise<EventResponse> {
  return request<EventResponse>(`/events/${id}/add-seats`, {
    method: 'POST',
    body: { seats },
  });
}

export function deleteEvent(id: string): Promise<DeleteEventResponse> {
  return request<DeleteEventResponse>(`/events/${id}`, {
    method: 'DELETE',
  });
}
