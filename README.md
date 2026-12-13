# TICKETRA — *The Illustrated Programme*

> **Full-Stack Event Ticket Booking System & Editorial Operations Platform**

- **Live App (Vercel):** https://ticketra-kappa.vercel.app
- **Live API & Swagger Docs (Render):** https://ticketra-v8ht.onrender.com/api/docs *(Health: https://ticketra-v8ht.onrender.com/api/health — Render free tier may take ~30–50s on initial cold start)*
- **Demo Accounts:** Admin `admin@ticketra.local` / `ChangeMeAdmin123!` · User `asha@example.com` / `Password123!`

Built with **NestJS 11**, **TypeScript**, **Prisma 7** (`@prisma/adapter-pg`), **PostgreSQL 16**, **React 19**, **Vite 8**, **React Router 7**, **TanStack Query 5**, and **Tailwind CSS 4** in a **Modular Monolith** architecture.

---

## 1. Problem Statement & Core Features

Event ticketing platforms fail under real load when seat availability is checked in application memory before updating inventory, when network retries create duplicate reservations, or when ticket prices change after purchase and alter historical receipts.

**TICKETRA** solves these invariants end to end:

- **Concurrency-Safe Ticket Booking**: Atomic conditional SQL updates and strict PostgreSQL transaction lock ordering prevent overselling under simultaneous booking attempts.
- **Idempotent Reservations**: Client-generated `Idempotency-Key` headers backed by a composite PostgreSQL unique constraint `(user_id, idempotency_key)` and SHA-256 request fingerprinting make retries safe while rejecting conflicting payloads (`422`).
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
│   ├── TESTING.md                   # Automated suites, fresh-clone reproducibility, QA notes
│   └── ENGINEERING_DECISIONS.md     # Architectural decisions & human vs. AI attribution
├── prompts/
│   ├── README.md                    # Prompt traceability, model disclosure & coverage gaps
│   └── antigravity/                 # Raw JSONL snapshot (M0–mid-M8.1) & Markdown reading aid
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
- [Engineering Decisions](docs/ENGINEERING_DECISIONS.md)
- [AI Conversation Histories & Traceability](prompts/README.md)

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
npm test              # Jest unit + PostgreSQL integration/concurrency/idempotency suites (10 suites / 75 tests)
npm run test:e2e      # Jest PostgreSQL E2E suites (8 suites / 70 tests)
npm run build         # NestJS TypeScript build

# Frontend (from frontend/)
npm run lint          # ESLint
npm test -- --run     # Vitest + React Testing Library + jsdom (28 files / 78 tests)
npm run test:cov      # Vitest with V8 coverage
npm run build         # TypeScript (tsc -b) + Vite 8 production build
```

### Verified Results

- **Backend (`cd backend && npm test` / `npm run test:e2e`)**: `npm test` **10 test suites / 75 tests passed**; `npm run test:e2e` **8 test suites / 70 tests passed** (`foundation`, `auth`, `auth-rbac`, `events`, `bookings`, `bookings-concurrency`, `idempotency`, `audit`, `roles.guard`, `env.validation`).
- **Frontend (`cd frontend && npm run lint && npm test -- --run && npm run build`)**: ESLint clean, **28 test files / 78 tests passed**, `tsc -b && vite build` passed.
- **Fresh-Clone Reproducibility (M8.2)**: Verified from a clean `git clone` against an isolated PostgreSQL 16 scratch database (`npm ci`, 5 Prisma migrations, `seed:admin`, `seed-demo.mjs`, full backend & frontend test/build gates, and live API + Playwright E2E flows with **0 errors**).
- **Live Playwright QA (`1280px` desktop & `390px` mobile)**: Verified unauthenticated visitor, regular user, and admin workflows (registration, login, browsing, filtering, empty search state, detail reservation, perforated admission stub, My Bookings cancellation, Admin event management, Audit Log) with **0 uncaught page errors** and **0 horizontal overflow**.

---

## 7. Reviewer Walkthrough

To inspect TICKETRA's core engineering guarantees directly in code and tests:

1. **Booking Implementation & Price Snapshots:** Inspect `executeBookTransaction` and `cancelBooking` in [backend/src/bookings/bookings.service.ts](backend/src/bookings/bookings.service.ts) for the atomic `UPDATE events ... WHERE seats_available >= tickets RETURNING ticket_price` reservation, single-statement CTE cancellation, and deadlock-free lock ordering.
2. **Concurrency Tests:** Inspect [backend/test/bookings-concurrency.e2e-spec.ts](backend/test/bookings-concurrency.e2e-spec.ts) and run `cd backend && npm run test:e2e -- bookings-concurrency` against PostgreSQL (covers 20-request oversell prevention, 2-request last-seat race, 10-request duplicate cancellation guard, concurrent cancel + book, booking vs. `softDelete`, booking vs. `add-seats`, and locked price snapshots).
3. **Idempotency Implementation:** Inspect `bookTickets` / `resolveIdempotent` in [backend/src/bookings/bookings.service.ts](backend/src/bookings/bookings.service.ts), client key lifecycle in [frontend/src/lib/idempotency.ts](frontend/src/lib/idempotency.ts), and PostgreSQL tests in [backend/test/idempotency.e2e-spec.ts](backend/test/idempotency.e2e-spec.ts) (`Idempotency-Replayed: true`, `422 IDEMPOTENCY_KEY_REUSED`, and winner-took-last-seat recovery).
4. **Database Constraints & Migrations:** Inspect [backend/prisma/schema.prisma](backend/prisma/schema.prisma) and `backend/prisma/migrations/*/migration.sql` for `UNIQUE` constraints (`users_email_uq`, `events_code_uq`, `bookings_user_idem_uq`), `CHECK` constraints, and foreign-key `RESTRICT` rules.
5. **Audit Logging & Immutability:** Inspect [backend/src/audit/audit.service.ts](backend/src/audit/audit.service.ts), the PL/pgSQL `audit_logs_append_only` trigger in [20261212085309_m5_audit_logs/migration.sql](backend/prisma/migrations/20261212085309_m5_audit_logs/migration.sql), and [backend/test/audit.e2e-spec.ts](backend/test/audit.e2e-spec.ts).
6. **Final Running Application:** Start PostgreSQL (`docker compose up -d`), backend (`cd backend && npm run start:dev`), frontend (`cd frontend && npm run dev`), seed demo data (`node scripts/seed-demo.mjs`), and open `http://localhost:5173` locally.

---

## 8. Visual Walkthrough — *The Illustrated Programme*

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

## 9. Known Limitations & Future Improvements

- **Upcoming-Only Event Listing API**: `GET /api/events` and `GET /api/events/search` return upcoming non-deleted events; past or deleted events remain traceable in `GET /api/bookings/me` and `GET /api/audit-logs`.
- **Future Improvements**: Admin view toggle for past/archived events, downloadable PDF/wallet tickets alongside the printable admission stub, and rate limiting on authentication endpoints.

---

## 10. My AI Usage

This project was built through human-directed AI-assisted engineering using **Claude** (planning/design specifications) and **Antigravity** (running model `gemini-4-hydrogen-medium` for implementation, testing, and documentation). Below is a transparent breakdown of responsibilities, workflow mechanics, and export limitations.

### A. Human-Directed Decisions
- **Requirements & Project Scope:** Set the Incubyte Event Ticket Booking System assessment requirements and sequential milestone structure (`M0`–`M8`).
- **Technology & Implementation Constraints:** Enforced the frozen stack (`NestJS 11`, `Prisma 7 + @prisma/adapter-pg`, `PostgreSQL 16`, `React 19`, `Vite 8`, `React Router 7`, `TanStack Query 5`, `Tailwind CSS 4`), modular monolith boundaries, and TDD checkpoints.
- **Booking & Cancellation Invariants:** Required concurrency-safe reservations, no in-memory seat checks, real-PostgreSQL concurrency verification, DB-backed idempotency, historical price snapshots, pre-event cancellation restoration, and immutable audit logs.
- **Architecture Challenges & Corrections:** Requested focused read-only backend audits (before M6 and post-M8) and documentation discrepancy corrections against the actual source code.
- **Product Direction & Design Selection:** Selected *The Programme* / *The Illustrated Programme* editorial direction, INR (`₹`) currency formatting, `TICKETRA` branding, and ticket-stub confirmation UX.
- **Live Review & Attribution Oversight:** Tested/reviewed the running application and caught GitHub repository attribution issues.

### B. AI-Proposed and AI-Implemented Work
- **Claude (External Design & Planning):** Produced the technical blueprint (`Event_Ticket_Booking_Blueprint_v2.pdf`), backend M0–M5 audit refinement plan, and M6/M7 frontend execution briefs and reference HTML/PNG templates.
- **Antigravity (`gemini-4-hydrogen-medium`):** Proposed concrete implementation mechanisms (atomic `UPDATE ... RETURNING`, `ReadCommitted` row-locking order, SHA-256 `requestFingerprint` idempotency recovery, PL/pgSQL `audit_logs_immutable()` trigger) and generated the backend NestJS modules, Prisma migrations, React/Tailwind/SVG frontend components, Jest/Vitest test suites, Playwright verification scripts, and technical documentation (`README.md`, `docs/*.md`, `docs/ENGINEERING_DECISIONS.md`).

### C. Human Verification and Feedback
- **Reviewing the Running Application:** Inspected the live app and screenshots after M7 and M7.5.
- **Rejecting Unsatisfactory Design Iterations:** Rejected generic/repetitive plate visuals, weak login artwork, and `[The Programme]` placeholder branding, steering the upgrade to custom architectural box-office engraving and category-specific playbills.
- **Correcting Attribution & Checking GitHub State:** Inspected the live GitHub repository, flagged that `<AI@users.noreply.github.com>` attributed commits to an unintended GitHub account (`ai` / Andrey Sitnik), and verified unpushed local commits vs. `origin/main`.
- **Providing Implementation Feedback:** Directed fixes for M7.5 QA gaps, `npm run test:e2e`, concurrency test coverage, and documentation accuracy. *(Automated test suites and Playwright scripts were executed by Antigravity and reviewed via its reported outputs rather than independently authored or line-by-line audited by the human developer.)*

### Process & Export Transparency Disclosures
1. **Commit-History Rewrite Scope:** During M3 (`Steps 552–565`), early M0–M3 commits were rewritten once (preserving original code and commit sequence without squashing) to replace `<AI@users.noreply.github.com>` with `<antigravity-ai@users.noreply.github.com>` so GitHub Contributors would not attribute work to an unrelated user. All `71`+ commits on `main` carry `Co-authored-by: Antigravity <antigravity-ai@users.noreply.github.com>`.
2. **Queued Milestone Prompts:** Several milestone approval prompts (including M6.4–M6.7, M7.0–M7.4, and M8.0–M8.2 batches) were queued in advance in rapid succession based on milestone outputs, rather than written after full manual code inspection between every sub-step.
3. **Conversation Export Limitations:** [prompts/antigravity/01-complete-session.jsonl](prompts/antigravity/01-complete-session.jsonl) (`1,877` records, `45` unique `USER_INPUT` steps) ends at Step `1869` (`2026-12-13T06:05:55Z`, during M8.1) and omits subsequent work; [prompts/antigravity/01-complete-session.md](prompts/antigravity/01-complete-session.md) is a non-authoritative reading aid omitting tool outputs and system messages; original external Claude chat transcripts are not present on disk ([prompts/README.md](prompts/README.md)).

For full engineering decision attribution, see [docs/ENGINEERING_DECISIONS.md](docs/ENGINEERING_DECISIONS.md).
