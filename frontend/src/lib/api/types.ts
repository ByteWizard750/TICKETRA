export type Role = 'USER' | 'ADMIN';

export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE' | 'OTHER';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface EventResponse {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  totalSeats: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}

export interface BookingEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  deletedAt: string | null;
}

export interface BookingResponse {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  event: BookingEvent;
}

export interface DeleteEventResponse {
  id: string;
  deletedAt: string;
}

export type AuditAction =
  | 'EVENT_CREATED'
  | 'EVENT_UPDATED'
  | 'EVENT_SEATS_ADDED'
  | 'EVENT_DELETED'
  | 'BOOKING_CREATED'
  | 'BOOKING_CANCELLED';

export interface AuditLogResponse {
  id: string;
  actorId: string | null;
  actorRole: Role | null;
  action: AuditAction | string;
  entityType: string;
  entityId: string;
  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface QueryAuditLogsParams {
  entityType?: string;
  entityId?: string;
  actorId?: string;
  action?: string;
  page?: number;
  limit?: number;
}

export interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string | string[];
  timestamp: string;
  path: string;
  requestId: string;
  details?: { available?: number };
}
