# Architecture — TICKETRA (*The Illustrated Programme*)

TICKETRA is structured as a **Modular Monolith** with a NestJS 11 backend (`backend/`) and a feature-based React 19 SPA (`frontend/`) backed by PostgreSQL 16 via Prisma 7 (`@prisma/adapter-pg`).

---

## 1. High-Level System Topology

```mermaid
flowchart LR
  User["User / Admin Browser"] -->|"HTTP / SPA (Vite / React 19)"| Router["React Router 7 + TanStack Query 5"]
  Router -->|"/api/* (Bearer JWT + Idempotency-Key)"| Nest["NestJS 11 API (/api)"]
  Nest --> Guards["JwtAuthGuard + RolesGuard + ValidationPipe"]
  Guards --> AuthMod["AuthModule"]
  Guards --> EventsMod["EventsModule"]
  Guards --> BookingsMod["BookingsModule"]
  Guards --> AuditMod["AuditModule"]
  Guards --> HealthMod["HealthModule"]
  AuthMod & EventsMod & BookingsMod & AuditMod & HealthMod --> Prisma["PrismaService (@prisma/adapter-pg)"]
  Prisma --> PG[("PostgreSQL 16")]
```

---

## 2. Backend Modular Monolith (`backend/src/`)

| Module / Layer | Responsibility |
| --- | --- |
| `app.setup.ts` | Global `/api` prefix, `helmet()`, CORS (`CORS_ORIGIN`), global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), `GlobalExceptionFilter`, `LoggingInterceptor`, Swagger (`/api/docs`). |
| `config/env.validation.ts` | Startup schema validation for `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`. |
| `common/` | `RequestIdMiddleware` (`X-Request-Id`), `ClockService` (injectable time source for deterministic testing), `@Public()` / `@Roles()` / `@CurrentUser()` decorators, `GlobalExceptionFilter`, `LoggingInterceptor`. |
| `auth/` | Registration, login, `bcryptjs` password hashing, JWT issuance/verification, `GET /api/auth/me`, `JwtAuthGuard` (global), `RolesGuard` (`USER`, `ADMIN`). |
| `events/` | Admin CRUD (`POST`, `PUT`, `DELETE`, `POST /:id/add-seats`), authenticated listing/search/detail (`GET /events`, `GET /events/search`, `GET /events/:id`), soft delete (`deletedAt`), active-booking deletion guard (`EVENT_HAS_ACTIVE_BOOKINGS`). |
| `bookings/` | Transactional ticket reservation (`POST /events/:id/book`), user ledger (`GET /bookings/me`), atomic cancellation (`POST /bookings/:id/cancel`), historical price snapshots, `Idempotency-Key` handling (`bookings_user_idem_uq`). |
| `audit/` | Reusable `AuditService` writing immutable `AuditLog` entries inside the same database transaction as business mutations (enforced append-only in PostgreSQL by the `audit_logs_append_only` trigger); `ADMIN`-only query endpoint (`GET /audit-logs`). |
| `health/` | Public `GET /api/health` endpoint verifying application and database readiness. |

---

## 3. Critical Domain Flows

### Concurrency-Safe Booking & Idempotency (`BookingsService`)

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant B as BookingsController
  participant S as BookingsService
  participant DB as PostgreSQL 16

  C->>B: POST /api/events/:id/book { tickets } + Idempotency-Key
  B->>S: bookTickets(userId, eventId, tickets, idempotencyKey)
  S->>S: Validate key format [A-Za-z0-9_-]{8,128} & SHA-256 fingerprint
  S->>DB: Lookup (userId, idempotencyKey)
  alt Existing idempotency record found
    S-->>C: Compare fingerprint -> 201 replay (Idempotency-Replayed: true) OR 422 IDEMPOTENCY_KEY_REUSED
  else New key
    S->>DB: BEGIN TRANSACTION
    S->>DB: Atomic UPDATE events SET seats_available = seats_available - tickets WHERE id = :id AND deleted_at IS NULL AND date_time > now AND seats_available >= tickets
    alt 0 rows updated
      S->>DB: ROLLBACK -> 404 EVENT_NOT_FOUND / 409 EVENT_ALREADY_STARTED / 409 SEATS_UNAVAILABLE
    else Seats decremented
      S->>DB: INSERT INTO bookings (snapshot ticketPrice, totalPrice, idempotencyKey, requestFingerprint)
      S->>DB: INSERT INTO audit_logs (BOOKING_CREATED)
      S->>DB: COMMIT
      S-->>C: 201 BookingResponse
    end
  end
```

### Deadlock-Freedom Invariant

`BookingsService` enforces a strict lock acquisition order across PostgreSQL transactions:
1. **Booking** always locks/updates the `events` row first (via atomic conditional `UPDATE`), then inserts into `bookings`.
2. **Cancellation** acquires the `bookings` row lock first (`status = 'CONFIRMED'`), then updates `events.seats_available`.
3. No path locks an `events` row while waiting on an existing `bookings` row, preventing lock-order cycles.

### Atomic Cancellation & Price Snapshots

- Every booking persists `ticketPrice` (unit price at booking time) and `totalPrice` (`ticketPrice * tickets`) so historical receipts remain accurate even if an `ADMIN` updates `events.ticket_price` later.
- Cancellation is owner-only (`booking.userId === userId`), permitted only before `event.dateTime`, and guards against double-cancellation (`BOOKING_ALREADY_CANCELLED`) inside the transaction before restoring `seats_available` and writing a `BOOKING_CANCELLED` audit record.

---

## 4. Frontend Architecture (`frontend/src/`)

- **Routing & Guards (`src/app/router.tsx`)**:
  - Public: `/login`, `/register`
  - Protected (`RequireAuth`): `/` (`BrowsePage`), `/events/:id` (`EventDetailPage`), `/bookings` (`MyBookingsPage`)
  - Admin (`RequireAdmin` + `AdminLayout`): `/admin` (`AdminEventsPage`), `/admin/events/new`, `/admin/events/:id/edit` (`EventFormPage`), `/admin/audit` (`AuditPage`)
- **State & API Layer (`src/lib/api/`)**:
  - Typed `fetch` client (`client.ts`) attaching `Authorization: Bearer <token>` from `tokenStore.ts` (`localStorage` JWT only — user role is always hydrated from `GET /api/auth/me`).
  - TanStack Query 5 query keys (`queryKeys.ts`) with targeted cache invalidation after bookings, cancellations, and admin mutations.
  - Client-side `Idempotency-Key` lifecycle (`src/lib/idempotency.ts` + `useBookingMutation.ts`) that reuses the key across network/5xx/`CONFLICT_RETRY` retries and resets on success, non-retryable 4xx, or event/quantity changes.
- **Editorial Design System (*The Illustrated Programme*)**:
  - **Palette:** Paper `#F2EBDD`, Paper Deep `#E8DFCB`, Ink `#16130F`, Ink Soft `#4A433A`, Muted `#6B6256`, Vermilion `#C8321A`, Vermilion Deep `#B02A14`, Ochre `#E0A526`, Forest `#1F4D3A`, Danger `#9B1C1C`.
  - **Typography:** Self-hosted `@fontsource-variable/fraunces`, `@fontsource-variable/instrument-sans`, and `@fontsource/dm-mono`.
  - **Visual Components:** Architectural box-office engraving & mobile crest (`AuthSpecimen`), category-specific SVG playbill plates (`CategoryPlate` with deterministic `plateParams(code)`), 10/20-tick `CapacityTicks`, and perforated physical admission stubs (`AdmitStub`).
