# TICKETRA — *The Programme*

> **Full-Stack Event Discovery, Transactional Ticket Booking & Editorial Operations Platform**

Built with **NestJS 11**, **TypeScript**, **Prisma 7** (`@prisma/adapter-pg`), **PostgreSQL 16**, **React 19**, **Vite 8**, **React Router 7**, **TanStack Query 5**, and **Tailwind CSS 4** in a **Modular Monolith** architecture.

---

## Key Engineering Highlights

- **Concurrency-Safe Inventory**: Row-level locking (`SELECT ... FOR UPDATE`) and atomic Prisma transactions prevent overselling under simultaneous booking requests and guarantee single-use cancellation restoration.
- **Idempotent Booking Engine**: Client-supplied `Idempotency-Key` headers backed by PostgreSQL uniqueness constraints ensure safe retries on network/5xx/conflict errors without duplicate bookings, while rejecting mismatched payloads (`409`).
- **Historical Price Snapshots**: Every booking stores the unit `ticketPrice` and `totalPrice` at booking time, keeping receipts accurate even if event prices change later.
- **Immutable Audit Trail**: Every event and booking mutation (`EVENT_CREATED`, `EVENT_UPDATED`, `EVENT_SEATS_ADDED`, `EVENT_DELETED`, `BOOKING_CREATED`, `BOOKING_CANCELLED`) is recorded transactionally with before/after JSON snapshots.
- **Editorial Design System (*The Programme*)**: Inspired by printed cultural programmes and broadsheets — warm archival paper (`#F2EBDD`), ink rules (`#16130F`), vermilion accents (`#C8321A`), self-hosted `Fraunces` / `Instrument Sans` / `DM Mono` typography, deterministic CSS halftone plates, and perforated physical admission stubs.

---

## Prerequisites

- **Node.js** `22.12+` (see `.nvmrc`)
- **npm** `10+`
- **Docker** & **Docker Compose** (for PostgreSQL 16)

---

## Local Development Setup

1. **Copy environment variables:**

   ```bash
   cp .env.example .env
   ```

2. **Start PostgreSQL 16:**

   ```bash
   docker compose up -d
   ```

3. **Backend setup (`backend/`):**

   ```bash
   cd backend
   npm install
   npx prisma migrate deploy
   npm run db:generate
   npm run seed:admin
   npm run start:dev
   ```

   - API base URL: `http://localhost:3000/api`
   - Health check: `GET http://localhost:3000/api/health`
   - Swagger UI: `http://localhost:3000/api/docs`

4. **Frontend setup (`frontend/`):**

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   - Frontend URL: `http://localhost:5173`

5. **Seed sample events & demo booking (recommended for evaluation):**

   From the repository root (while the backend is running):

   ```bash
   node scripts/seed-demo.mjs
   ```

   This idempotently populates 8 upcoming events across all 5 categories (`CONCERT`, `THEATRE`, `CONFERENCE`, `SPORTS`, `OTHER`) — including `ON SALE`, `FEW LEFT`, and `SOLD OUT` states — plus a demo user booking.

### Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| **ADMIN** | `admin@ticketra.local` | `ChangeMeAdmin123!` |
| **USER** | `asha@example.com` | `Password123!` |

*(You can also register a new `USER` account at `/register`.)*

---

## Visual Tour — *The Programme*

### 1. Box Office Sign-In Broadsheet (`/login`)
An asymmetric broadsheet layout pairing the Box Office sign-in form with a CSS-generated halftone press plate and perforated specimen ticket.

![Box Office Sign-In](frontend/docs/screenshots/login.png)

### 2. Upcoming Programme & Discovery (`/`)
Features the lead upcoming event with deterministic CSS halftone artwork (`CategoryPlate`), live search & range refinement (`name`, `venue`, `dateFrom`/`dateTo`, `minPrice`/`maxPrice`, `category`), chronologically grouped listings, and quick `Book` modal triggers on every row.

![Browse Programme](frontend/docs/screenshots/browse.png)

### 3. Event Detail & Perforated Admission Stub (`/events/:id`)
Displays full event metadata, a 20-tick remaining-capacity bar, integer-paise live total calculation, idempotent reservation, and a physical admission stub (`ADMIT N`, `CONFIRMED` stamp, 8-character reference, and server-verified total).

![Event Detail and Ticket Stub](frontend/docs/screenshots/detail-stub.png)

### 4. My Bookings Ledger (`/bookings`)
A ruled ticket ledger with `All`, `Upcoming`, `Past`, and `Cancelled` tabs, historical `"Priced at time of booking"` notes, deleted-event handling, and inline cancellation confirmation (`canCancel`).

![My Bookings Ledger](frontend/docs/screenshots/my-bookings.png)

### 5. Admin Operations Desk — Events Ledger (`/admin`)
Role-gated (`ADMIN` only) operations ledger for creating, editing, adding seats (`AddSeatsDialog`), and soft-deleting events (`DeleteDialog`), with active-booking protection (`EVENT_HAS_ACTIVE_BOOKINGS`).

![Admin Events Ledger](frontend/docs/screenshots/admin-events.png)

### 6. Admin Audit Log & Snapshot Diffs (`/admin/audit`)
Immutable mutation history with action/entity/UUID filters, `History` deep-links from the Events ledger, changed-fields summaries, and expandable raw JSON snapshots.

![Admin Audit Log](frontend/docs/screenshots/admin-audit.png)

---

## Running Tests & Quality Checks

### Backend (`backend/`)

```bash
cd backend
npm test          # Jest unit + PostgreSQL integration/concurrency/idempotency suites
npm run build     # NestJS TypeScript build
```

### Frontend (`frontend/`)

```bash
cd frontend
npm run lint                  # ESLint
npm test -- --run --coverage  # Vitest + React Testing Library + V8 coverage
npm run build                 # tsc -b && vite build
```

---

## My AI Usage

*(To be completed with full tool usage reflections and verified commit/prompt references in M8.)*
