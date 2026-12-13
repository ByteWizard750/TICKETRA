# Database Schema & Data Integrity — TICKETRA

TICKETRA uses **PostgreSQL 16** managed with **Prisma 7** (`@prisma/adapter-pg` driver adapter, schema in `backend/prisma/schema.prisma`, migrations in `backend/prisma/migrations/`).

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
  USERS ||--o{ BOOKINGS : places
  EVENTS ||--o{ BOOKINGS : receives
  USERS ||--o{ AUDIT_LOGS : triggers

  USERS {
    uuid id PK
    string email UK "users_email_uq"
    string password_hash
    string name
    role role "USER | ADMIN (default USER)"
    timestamptz created_at
    timestamptz updated_at
  }

  EVENTS {
    uuid id PK
    string code UK "events_code_uq"
    string name
    string venue
    event_category category "CONCERT | CONFERENCE | SPORTS | THEATRE | OTHER"
    timestamptz date_time
    decimal ticket_price "Decimal(10,2)"
    int total_seats
    int seats_available
    timestamptz deleted_at "nullable soft delete"
    timestamptz created_at
    timestamptz updated_at
  }

  BOOKINGS {
    uuid id PK
    uuid user_id FK "onDelete: Restrict"
    uuid event_id FK "onDelete: Restrict"
    int tickets
    decimal ticket_price "Decimal(10,2) snapshot"
    decimal total_price "Decimal(10,2) snapshot"
    booking_status status "CONFIRMED | CANCELLED"
    timestamptz booked_at
    timestamptz cancelled_at "nullable"
    string idempotency_key "nullable"
    char64 request_fingerprint "nullable SHA-256"
  }

  AUDIT_LOGS {
    uuid id PK
    uuid actor_id FK "nullable, onDelete: Restrict"
    role actor_role "nullable"
    string action
    string entity_type
    uuid entity_id
    json before_state "nullable"
    json after_state "nullable"
    json metadata "nullable"
    timestamptz created_at
  }
```

---

## 2. Constraints & Indexes

| Table | Constraint / Index | Purpose |
| --- | --- | --- |
| `users` | `users_email_uq` (`UNIQUE(email)`) | Prevents duplicate email registration (`409 EMAIL_ALREADY_EXISTS`). |
| `events` | `events_code_uq` (`UNIQUE(code)`) | Enforces globally unique event codes (`409 EVENT_CODE_EXISTS`). |
| `events` | `@@index([dateTime])`, `@@index([deletedAt])`, `@@index([category])` | Accelerates upcoming-event sorting (`date_time ASC`), soft-delete filtering, and category queries. |
| `bookings` | `bookings_user_idem_uq` (`UNIQUE(user_id, idempotency_key)`) | Guarantees per-user idempotent booking persistence at the database level. |
| `bookings` | `@@index([userId, bookedAt])`, `@@index([eventId, status])` | Speeds up `GET /api/bookings/me` and active-booking checks before event deletion. |
| `bookings` | `onDelete: Restrict` on `userId` and `eventId` | Preserves financial/booking history; events use `deleted_at` soft delete instead of hard deletion. |
| `audit_logs` | `@@index([entityType, entityId, createdAt])`, `@@index([actorId, createdAt])` | Supports fast audit trail filtering in `GET /api/audit-logs`. |

### PostgreSQL `CHECK` Constraints & Immutability Triggers

Enforced directly in PostgreSQL via Prisma SQL migrations (`backend/prisma/migrations/`):

| Table | Constraint / Trigger | Definition |
| --- | --- | --- |
| `users` | `users_email_norm_chk` | `email = lower(btrim(email)) AND char_length(email) BETWEEN 3 AND 254` |
| `events` | `events_code_norm_chk` | `code = upper(btrim(code)) AND char_length(code) BETWEEN 1 AND 32` |
| `events` | `events_text_chk` | `char_length(btrim(name)) > 0 AND char_length(btrim(venue)) > 0` |
| `events` | `events_price_chk` | `ticket_price >= 0` |
| `events` | `events_seats_chk` | `total_seats BETWEEN 0 AND 1000000 AND seats_available BETWEEN 0 AND total_seats` |
| `bookings` | `bookings_tickets_chk` | `tickets BETWEEN 1 AND 1000000` |
| `bookings` | `bookings_price_chk` | `ticket_price >= 0 AND total_price = ticket_price * tickets` |
| `bookings` | `bookings_cancel_chk` | `(status = 'CANCELLED') = (cancelled_at IS NOT NULL)` |
| `bookings` | `bookings_idem_pair_chk` | `(idempotency_key IS NULL) = (request_fingerprint IS NULL)` |
| `bookings` | `bookings_idem_len_chk` | `idempotency_key IS NULL OR char_length(idempotency_key) BETWEEN 8 AND 128` |
| `audit_logs` | `audit_logs_append_only` (`BEFORE UPDATE OR DELETE`) | Executes `audit_logs_immutable()`, raising an exception to make audit rows strictly append-only. |

---

## 3. Migrations & Seeding Commands

Run from `backend/`:

```bash
npx prisma migrate deploy   # Apply migrations to PostgreSQL
npm run db:generate         # Generate Prisma Client into src/generated/prisma
npm run seed:admin          # Seed initial ADMIN user from .env
```

From the repository root (while the backend is running):

```bash
node scripts/seed-demo.mjs  # Idempotently seed 8 demo events + demo user & booking
```
