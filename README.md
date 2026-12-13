# TICKETRA — *The Illustrated Programme*

> **Full-Stack Event Ticket Booking System & Editorial Operations Platform**

Built with **NestJS 11**, **TypeScript**, **Prisma 7** (`@prisma/adapter-pg`), **PostgreSQL 16**, **React 19**, **Vite 8**, **React Router 7**, **TanStack Query 5**, and **Tailwind CSS 4** in a **Modular Monolith** architecture.

---

## 1. Problem Statement & Core Features

Event ticketing platforms fail under real load when seat availability is checked in application memory before updating inventory, when network retries create duplicate reservations, or when ticket prices change after purchase and alter historical receipts.

**TICKETRA** solves these invariants end to end:

- **Concurrency-Safe Ticket Booking**: Atomic conditional SQL updates and strict PostgreSQL transaction lock ordering prevent overselling under simultaneous booking attempts.
- **Idempotent Reservations**: Client-generated `Idempotency-Key` headers backed by a composite PostgreSQL unique constraint `(user_id, idempotency_key)` and SHA-256 request fingerprinting make retries safe while rejecting conflicting payloads (`409`).
- **Historical Price Snapshots**: Each booking persists unit `ticketPrice` and `totalPrice` at reservation time so receipts stay immutable even if event pricing changes later.
- **Atomic Cancellation & Seat Restoration**: Owner-only pre-event cancellation atomically marks the booking `CANCELLED`, blocks double-cancellation, and restores seats to `events.seats_available`.
- **Immutable Audit Trail**: Every event and booking mutation is recorded inside the same database transaction with before/after JSON snapshots and actor attribution.
- **Role-Based Access Control**: JWT authentication + `bcrypt` password hashing with server-enforced `USER` and `ADMIN` guards across all protected routes.
- **Editorial Frontend (*The Illustrated Programme*)**: Inspired by printed theatre programmes and independent cultural broadsheets — warm archival paper (`#F2EBDD`), ink rules (`#16130F`), restrained vermilion (`#C8321A`) and ochre (`#E0A526`), self-hosted `Fraunces` / `Instrument Sans` / `DM Mono` typography, architectural box-office engraving, category-specific playbill illustrations, and perforated admission stubs.

---

## 2. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | NestJS 11, TypeScript, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL 16, `@nestjs/jwt`, `bcryptjs`, `class-validator`, `helmet`, Swagger/OpenAPI |
| **Frontend** | React 19, Vite 8, React Router 7, TanStack Query 5, Tailwind CSS 4, self-hosted Fontsource fonts (`Fraunces`, `Instrument Sans`, `DM Mono`) |
| **Testing** | Jest + Supertest (real PostgreSQL integration/concurrency), Vitest + React Testing Library + jsdom, Playwright (desktop & mobile E2E/visual QA) |
| **Infrastructure** | Docker Compose (`postgres:16-alpine`), Node.js `22.12+` (`.nvmrc`) |

---

## 3. System Architecture & Project Structure

```mermaid
flowchart TB
  Browser["React 19 SPA (Vite 8 + React Router 7 + TanStack Query 5)"]
  API["NestJS 11 Modular Monolith (/api)"]
  Auth["AuthModule (JWT + bcrypt + Guards)"]
  Events["EventsModule (CRUD + Search + Add Seats)"]
  Bookings["BookingsModule (Atomic Book + Cancel + Idempotency)"]
  Audit["AuditModule (Transactional AuditLog)"]
  DB[("PostgreSQL 16 (Prisma 7 + @prisma/adapter-pg)")]

  Browser -->|"Bearer JWT + Idempotency-Key"| API
  API --> Auth & Events & Bookings & Audit
  Bookings --> Audit
  Events --> Audit
  Auth & Events & Bookings & Audit --> DB
```

```text
TICKETRA/
├── backend/
│   ├── prisma/
│   │   ├── migrations/              # PostgreSQL schema migrations
│   │   └── schema.prisma            # User, Event, Booking, AuditLog models
│   ├── src/
│   │   ├── audit/                   # AuditService & ADMIN GET /api/audit-logs
│   │   ├── auth/                    # Register, Login, /me, JwtAuthGuard, RolesGuard
│   │   ├── bookings/                # Transactional booking, idempotency, cancellation
│   │   ├── common/                  # ClockService, GlobalExceptionFilter, LoggingInterceptor, RequestId
│   │   ├── config/                  # Startup environment validation
│   │   ├── events/                  # Event CRUD, search, pagination, add-seats
│   │   ├── health/                  # GET /api/health
│   │   └── prisma/                  # PrismaService (@prisma/adapter-pg) & seed-admin.ts
│   └── test/                        # Jest + Supertest PostgreSQL integration suites
├── frontend/
│   ├── docs/
│   │   ├── screenshots/             # Desktop & mobile admin/detail/booking captures
│   │   └── visual-review/           # Illustrated Programme desktop & mobile captures
│   └── src/
│       ├── app/                     # Providers, router, RootLayout, RouteShells
│       ├── components/              # Masthead, CategoryPlate, AdmitStub, CapacityTicks, Dialogs
│       ├── features/
│       │   ├── admin/               # AdminEventsPage, EventFormPage, AddSeatsDialog, DeleteDialog, AuditPage
│       │   ├── auth/                # AuthProvider, LoginPage, RegisterPage, AuthSpecimen, Guards
│       │   ├── bookings/            # ReservePanel, BookDialog, MyBookingsPage, BookingRow, CancelDialog
│       │   └── events/              # BrowsePage, LeadStory, RefineBar, EventIndex, EventDetailPage
│       └── lib/                     # Typed API client, errorCopy, formatting, validation, idempotency
├── docs/
│   ├── ARCHITECTURE.md              # Deep dive: modular monolith, concurrency, idempotency, UI tokens
│   ├── DATABASE.md                  # ERD, constraints, indexes, migration & seed commands
│   ├── API.md                       # Endpoint contracts, headers, error envelope & domain codes
│   └── TESTING.md                   # TDD suites, verified counts, Playwright QA notes
├── scripts/
│   └── seed-demo.mjs                # Idempotent demo data seeder (8 events + sample booking)
├── docker-compose.yml               # PostgreSQL 16 service
└── .env.example                     # Environment variable template (no secrets)
```

For detailed technical documentation, see:
- [Architecture Overview](docs/ARCHITECTURE.md)
- [Database Schema & Constraints](docs/DATABASE.md)
- [API Contracts & Error Codes](docs/API.md)
- [Testing & Verification Guide](docs/TESTING.md)

---

## 4. Environment Variables

Copy `.env.example` to `.env` at the repository root before starting the stack:

| Variable | Description | Example / Default |
| --- | --- | --- |
| `POSTGRES_USER` | PostgreSQL container user | `ticketra` |
| `POSTGRES_PASSWORD` | PostgreSQL container password | `ticketra_dev_password` |
| `POSTGRES_DB` | PostgreSQL database name | `ticketra` |
| `POSTGRES_PORT` | Host port mapped to PostgreSQL | `5432` |
| `NODE_ENV` | Runtime environment (`development` / `production` / `test`) | `development` |
| `PORT` | Backend HTTP port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string for Prisma 7 | `postgresql://ticketra:ticketra_dev_password@localhost:5432/ticketra?schema=public` |
| `JWT_SECRET` | Secret for signing JWT access tokens (32+ chars) | *(set locally in `.env`)* |
| `JWT_EXPIRES_IN` | JWT expiration duration | `1d` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |
| `ADMIN_EMAIL` | Initial admin email for `seed:admin` | `admin@ticketra.local` |
| `ADMIN_PASSWORD` | Initial admin password for `seed:admin` | `ChangeMeAdmin123!` |
| `ADMIN_NAME` | Initial admin display name | `Ticketra Admin` |
| `VITE_API_URL` | Frontend API base URL | `http://localhost:3000/api` |

---

## 5. Local Development Setup (Fresh Machine)

### Prerequisites
- **Node.js** `22.12+` (see `.nvmrc`)
- **npm** `10+`
- **Docker** & **Docker Compose**

### Step-by-Step Setup

1. **Configure environment and start PostgreSQL 16:**

   ```bash
   cp .env.example .env
   docker compose up -d
   ```

2. **Install dependencies, migrate, seed admin, and start the backend (`backend/`):**

   ```bash
   cd backend
   npm install
   npx prisma migrate deploy
   npm run db:generate
   npm run seed:admin
   npm run start:dev
   ```

   - API Base URL: `http://localhost:3000/api`
   - Health Check: `http://localhost:3000/api/health`
   - Swagger UI: `http://localhost:3000/api/docs`

3. **Install dependencies and start the frontend (`frontend/`):**

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   - App URL: `http://localhost:5173`

4. **Seed sample events and demo booking (from repo root while backend is running):**

   ```bash
   node scripts/seed-demo.mjs
   ```

   Seeds 8 upcoming events across all 5 categories (`CONCERT`, `THEATRE`, `CONFERENCE`, `SPORTS`, `OTHER`) — covering `ON SALE`, `FEW LEFT`, and `SOLD OUT` states — plus a demo user (`asha@example.com`) and sample booking.

### Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| **ADMIN** | `admin@ticketra.local` | `ChangeMeAdmin123!` |
| **USER** | `asha@example.com` | `Password123!` |

*(New `USER` accounts can also be created at `/register`.)*

---

## 6. Testing & Verification Results

### Commands

```bash
# Backend (from backend/ with PostgreSQL running)
npm test              # Jest unit + PostgreSQL integration/concurrency/idempotency suites
npm run build         # NestJS TypeScript build

# Frontend (from frontend/)
npm run lint          # ESLint
npm test -- --run     # Vitest + React Testing Library + jsdom
npm run test:cov      # Vitest with V8 coverage
npm run build         # TypeScript (tsc -b) + Vite 8 production build
```

### Verified Results

- **Backend (`cd backend && npm test`)**: **10 test suites / 72 tests passed** (`foundation`, `auth`, `auth-rbac`, `events`, `bookings`, `bookings-concurrency`, `idempotency`, `audit`, `roles.guard`, `env.validation`).
- **Frontend (`cd frontend && npm run lint && npm test -- --run && npm run build`)**: ESLint clean, **28 test files / 78 tests passed**, `tsc -b && vite build` passed.
- **Playwright QA (`1280px` desktop & `390px` mobile)**: Verified login, registration, event browsing/filtering, detail reservation, perforated admission stub, My Bookings cancellation, Admin event management, URL Back/Forward search sync, and Audit Log pagination with **0 console errors**, **0 page errors**, and **0 horizontal overflow**.

---

## 7. Visual Walkthrough — *The Illustrated Programme*

### Box Office Sign-In (`/login`) — Architectural Proscenium Engraving
Desktop pairs the sign-in broadsheet with an original fine-line theatre box-office engraving; mobile/tablet renders a compact architectural pediment crest below the form.

![Login Desktop](frontend/docs/visual-review/login-1280.png)

### Upcoming Programme & Discovery (`/`) — Desktop & Mobile
Features the lead event (`LeadStory`), range/category filters (`RefineBar`), chronologically grouped listings, deterministic category playbills (`CategoryPlate`), and quick `Book` actions.

| Desktop (`1280px`) | Mobile (`390px`) |
| --- | --- |
| ![Browse Desktop](frontend/docs/visual-review/browse-1280.png) | ![Browse Mobile](frontend/docs/visual-review/browse-390.png) |

### Event Detail & Perforated Admission Stub (`/events/:id`)
Displays full event metadata, category playbill artwork, 20-tick capacity bar (`CapacityTicks`), integer-paise live total calculation, idempotent booking, and a physical admission stub (`ADMIT N`, `CONFIRMED` stamp, 8-character reference).

| Theatre Playbill Detail (`1280px`) | Confirmed Admission Stub (`1280px`) |
| --- | --- |
| ![Theatre Detail](frontend/docs/visual-review/theatre-detail-1280.png) | ![Detail Ticket Stub](frontend/docs/screenshots/detail-stub-1280.png) |

### My Bookings Ledger (`/bookings`)
A ruled ticket ledger with `All`, `Upcoming`, `Past`, and `Cancelled` tabs, historical `"Priced at time of booking"` pricing, deleted-event safety, and inline cancellation confirmation.

| Desktop (`1280px`) | Mobile (`390px`) |
| --- | --- |
| ![My Bookings Desktop](frontend/docs/visual-review/my-bookings-1280.png) | ![My Bookings Mobile](frontend/docs/visual-review/my-bookings-390.png) |

### Admin Operations Desk & Audit Log (`/admin`, `/admin/audit`)
Role-gated (`ADMIN` only) event ledger with `Create`, `Edit`, `Add Seats`, `History`, and active-booking-protected `Delete`, alongside an immutable filterable Audit Log with changed-fields diffs and raw JSON snapshots.

| Admin Events (`1280px`) | Admin Audit Log (`1280px`) |
| --- | --- |
| ![Admin Events](frontend/docs/screenshots/admin-events-1280.png) | ![Admin Audit Log](frontend/docs/screenshots/admin-audit-1280.png) |

---

## 8. Known Limitations & Future Improvements

- **Upcoming-Only Event Listing API**: `GET /api/events` and `GET /api/events/search` return upcoming non-deleted events; past or deleted events remain traceable in `GET /api/bookings/me` and `GET /api/audit-logs`.
- **`backend/ npm run test:e2e` script**: `test/jest-e2e.json` omits the CommonJS `ts-jest` override and `globalSetup` present in `backend/package.json`; use `npm test`, which already executes all `*.spec.ts` and `*.e2e-spec.ts` suites against PostgreSQL.
- **Future Improvements**: Admin view toggle for past/archived events, downloadable PDF/wallet tickets alongside the printable admission stub, and rate limiting on authentication endpoints.

---

## 9. My AI Usage

I owned the architecture, milestone sequencing, engineering standards, visual direction, and final verification of **TICKETRA**, using AI assistants as pair-programming and specification tools under my direct review:

- **Engineering Leadership & Architectural Ownership (My Role)**:
  - Defined and froze the modular monolith architecture (`NestJS 11`, `Prisma 7 + @prisma/adapter-pg`, `PostgreSQL 16`, `React 19`, `Vite 8`, `Tailwind CSS 4`) and enforced strict `RED → GREEN → REFACTOR` TDD progression across every milestone (`M0`–`M8.0`).
  - Directed critical correctness requirements: atomic SQL conditional updates and deadlock-free transaction lock ordering for concurrent bookings, `Idempotency-Key` SHA-256 fingerprinting, historical price snapshots, and transactional `AuditLog` persistence verified against real PostgreSQL rather than mocks.
  - Shaped the visual identity (*The Illustrated Programme*) by rejecting generic UI drafts, insisting on authentic `TICKETRA` branding, directing the architectural box-office engraving and category-specific playbill direction, and requesting the ticket-stub experience on booking views.
  - Audited milestone outputs, caught attribution and UI/UX polish issues (such as GitHub contributor trailer formatting, search/URL synchronization, and mobile responsiveness), and verified every build, test suite, and live browser flow before approving commits.
- **AI Tools Used & How They Assisted**:
  - **Antigravity**: Used as an implementation and TDD pair-programming assistant across `M0`–`M8.0` to scaffold modules, write failing tests first (`RED`), implement services/components (`GREEN`), refactor cleanly, run Jest/Vitest/Playwright checks, and draft structured documentation — with every change reviewed and verified against actual codebase contracts.
  - **Claude**: Used during pre-frontend planning to explore editorial typography/layout specifications for *The Programme* design direction before translating them into Tailwind CSS 4 tokens and React components.
- **Reflection**:
  - Treating AI as a disciplined implementer inside strict milestone boundaries, real PostgreSQL integration tests, and explicit visual/QA reviews accelerated boilerplate and test authoring significantly while keeping architectural integrity, domain correctness, and final product quality firmly under my control.
