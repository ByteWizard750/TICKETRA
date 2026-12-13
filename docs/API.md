# API Reference — TICKETRA

Base URL: `http://localhost:3000/api`  
Interactive Swagger/OpenAPI docs: `http://localhost:3000/api/docs`

All endpoints except `GET /api/health`, `POST /api/auth/register`, and `POST /api/auth/login` require `Authorization: Bearer <jwt>`.

---

## 1. Endpoints Summary

### Health
| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service & database health check. |

### Authentication (`/api/auth`)
| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account (`email`, `password`, `name`). Returns `{ accessToken, user }`. |
| `POST` | `/api/auth/login` | Public | Authenticate with `email` and `password`. Returns `{ accessToken, user }`. |
| `GET` | `/api/auth/me` | Authenticated | Return the currently authenticated user profile and server-verified `role`. |

### Events (`/api/events`)
| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Authenticated | Paginated upcoming non-deleted events ordered by `dateTime ASC` (`page`, `limit`). |
| `GET` | `/api/events/search` | Authenticated | Filtered & paginated upcoming events (`name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`, `page`, `limit`). |
| `GET` | `/api/events/:id` | Authenticated | Single event details by UUID. |
| `POST` | `/api/events` | `ADMIN` | Create event (`code`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`, `seatsAvailable`). |
| `PUT` | `/api/events/:id` | `ADMIN` | Update event metadata (`code`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`). |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Atomically add seats (`{ seats }`) to both `totalSeats` and `seatsAvailable`. |
| `DELETE` | `/api/events/:id` | `ADMIN` | Soft-delete event (`deletedAt`); rejected with `409 EVENT_HAS_ACTIVE_BOOKINGS` if confirmed bookings exist. |

### Bookings
| Method | Path | Access | Headers | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | Authenticated | `Idempotency-Key` (optional, 8–128 chars `[A-Za-z0-9_-]`) | Atomically book `{ tickets }` seats. Replayed idempotent responses include `Idempotency-Replayed: true`. |
| `GET` | `/api/bookings/me` | Authenticated | — | Raw array of the caller's bookings with event summary, price snapshot, and `canCancel` flag. |
| `POST` | `/api/bookings/:id/cancel` | Authenticated (Owner) | — | Atomically cancel a confirmed booking before event start and restore seats. |

### Audit Logs (`ADMIN` Only)
| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/audit-logs` | `ADMIN` | Paginated audit trail (`action`, `entityType`, `entityId`, `actorId`, `page`, `limit`). |

Tracked audit actions: `EVENT_CREATED`, `EVENT_UPDATED`, `EVENT_SEATS_ADDED`, `EVENT_DELETED`, `BOOKING_CREATED`, `BOOKING_CANCELLED`.

---

## 2. Global Error Envelope

All errors are formatted by `GlobalExceptionFilter`:

```json
{
  "statusCode": 409,
  "code": "SEATS_UNAVAILABLE",
  "message": "Not enough seats available",
  "timestamp": "2026-12-13T05:30:00.000Z",
  "path": "/api/events/...",
  "requestId": "4f29f667-ccd9-4ca1-b9cd-35450d3621cb"
}
```

### Key Domain Error Codes
- Auth: `EMAIL_ALREADY_EXISTS` (`409`), `INVALID_CREDENTIALS` (`401`), `UNAUTHORIZED` (`401`), `FORBIDDEN` (`403`)
- Events: `EVENT_NOT_FOUND` (`404`), `EVENT_CODE_EXISTS` (`409`), `EVENT_HAS_ACTIVE_BOOKINGS` (`409`)
- Bookings & Idempotency: `SEATS_UNAVAILABLE` (`409`), `EVENT_ALREADY_STARTED` (`400`), `BOOKING_NOT_FOUND` (`404`), `BOOKING_ALREADY_CANCELLED` (`409`), `INVALID_IDEMPOTENCY_KEY` (`400`), `IDEMPOTENCY_KEY_CONFLICT` (`422`), `CONFLICT_RETRY` (`409`)
