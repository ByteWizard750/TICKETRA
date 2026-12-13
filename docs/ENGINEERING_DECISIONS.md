# Engineering Decisions — TICKETRA

This document records the core architectural, transactional, and design decisions in **TICKETRA**, distinguishing human direction and feedback from AI-proposed implementation details using verified repository evidence.

---

## 1. Modular Monolith Architecture

- **Context:** TICKETRA is a full-stack Event Ticket Booking System built with NestJS 11, TypeScript, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL 16, React 19, Vite 8, React Router 7, TanStack Query 5, and Tailwind CSS 4.
- **Problem:** The system needs clear domain boundaries (`auth`, `events`, `bookings`, `audit`, `health`) and shared transactional integrity without distributed-service overhead.
- **Decision:** Implement the backend as a single NestJS modular monolith backed by one PostgreSQL 16 database, and the frontend as a feature-based React 19 SPA (`features/auth`, `features/events`, `features/bookings`, `features/admin`).
- **Alternatives considered:** No separate microservices architecture was explored; the modular monolith was fixed upfront by the project specification.
- **Technical consequences:** Enables single-database ACID transactions spanning `events`, `bookings`, and `audit_logs` without distributed saga complexity, while preserving clean NestJS module boundaries.
- **Verification:** `backend/src/app.module.ts`, `backend/test/*.e2e-spec.ts` (`10 suites / 75 tests`), `frontend/src/**/*.test.*` (`28 files / 78 tests`).
- **Origin of the decision:** **Human decision** (frozen in the initial M0 specification).
- **Human contribution:** Defined the frozen stack, modular monolith boundary, and strict milestone sequence (`M0`–`M8`).
- **AI contribution:** Antigravity scaffolded the NestJS modules, Prisma integration, and feature-based React directory layout.
- **Evidence references:** [prompts/antigravity/01-complete-session.md](file:///Users/rohan/TICKETRA/prompts/antigravity/01-complete-session.md) (Step `0`, Step `11`), [docs/ARCHITECTURE.md](file:///Users/rohan/TICKETRA/docs/ARCHITECTURE.md).

---

## 2. Atomic Conditional `UPDATE` for Booking

- **Context:** Multiple users can attempt to reserve seats on the same event concurrently (`POST /api/events/:id/book`).
- **Problem:** Reading `seatsAvailable` in application memory and updating it afterward creates a time-of-check to time-of-use (TOCTOU) race that can oversell inventory.
- **Decision:** Perform an atomic conditional SQL `UPDATE` on `events` (`WHERE id = ... AND deleted_at IS NULL AND date_time > now AND seats_available >= tickets`) inside `$transaction`, and only call `diagnoseBookFailure` when zero rows are updated.
- **Alternatives considered:** Explicitly rejected application-level read-then-check-then-update (prohibited by the M3 prompt).
- **Technical consequences:** Prevents overselling under concurrent load and serializes competing reservations on the `events` row lock; requires a diagnostic query only on the failure path.
- **Verification:** `backend/test/bookings-concurrency.e2e-spec.ts` (`20` simultaneous requests for `5` seats; `2` simultaneous requests for the last `1` seat).
- **Origin of the decision:** **Human requirement** (`M3` concurrency constraint) with **AI-proposed implementation**.
- **Human contribution:** Prohibited in-memory seat checks and required real-PostgreSQL concurrency verification.
- **AI contribution:** Antigravity proposed and implemented the conditional `UPDATE ... RETURNING` SQL pattern and `diagnoseBookFailure` error mapping.
- **Evidence references:** [bookings.service.ts:L135-L150](file:///Users/rohan/TICKETRA/backend/src/bookings/bookings.service.ts#L135-L150), [bookings-concurrency.e2e-spec.ts:L44-L82](file:///Users/rohan/TICKETRA/backend/test/bookings-concurrency.e2e-spec.ts#L44-L82), `01-complete-session.md` (Step `494`).

---

## 3. `READ COMMITTED` Transaction Strategy

- **Context:** Booking, cancellation, and admin mutations execute inside Prisma interactive `$transaction` blocks against PostgreSQL 16.
- **Problem:** Higher isolation levels (such as `Serializable`) trigger serialization-failure retries under contention, while unlocked reads allow stale inventory checks.
- **Decision:** Use PostgreSQL's `ReadCommitted` isolation level paired with explicit row-level locks (`UPDATE ... WHERE` in booking/cancellation, `SELECT ... FOR UPDATE` via `lockEvent` in admin mutations) and a strict lock acquisition order.
- **Alternatives considered:** Not documented in repository history beyond standard `ReadCommitted` vs explicit locking.
- **Technical consequences:** Avoids unnecessary `40001` serialization aborts while guaranteeing linearizable seat updates on the locked `events` row and deadlock-free concurrency between booking (`events` → new `bookings` insert), cancellation (`bookings` → `events`), and admin `softDelete` (`events` `FOR UPDATE` → MVCC snapshot `booking.count`).
- **Verification:** `backend/test/bookings-concurrency.e2e-spec.ts` (all concurrency races pass without deadlocks or negative seats).
- **Origin of the decision:** **AI-proposed implementation** accepted under **human concurrency review**.
- **Human contribution:** Required PostgreSQL transaction isolation investigation and deadlock-free concurrency verification.
- **AI contribution:** Antigravity configured `ReadCommitted`, `lockEvent`, atomic CTE cancellation, and documented the deadlock-freedom invariants.
- **Evidence references:** [bookings.service.ts:L49-L56](file:///Users/rohan/TICKETRA/backend/src/bookings/bookings.service.ts#L49-L56), [bookings.service.ts:L194-L198](file:///Users/rohan/TICKETRA/backend/src/bookings/bookings.service.ts#L194-L198), [events.service.ts:L53-L67](file:///Users/rohan/TICKETRA/backend/src/events/events.service.ts#L53-L67).

---

## 4. Idempotency Using Request Fingerprints

- **Context:** Network retries or double-submissions on `POST /api/events/:id/book` must not create duplicate bookings.
- **Problem:** An in-memory idempotency cache does not survive restarts or concurrent transactions, and reusing the same `Idempotency-Key` with a different payload must be rejected.
- **Decision:** Enforce a composite unique index `bookings_user_idem_uq` on `(user_id, idempotency_key)` plus a `64`-char SHA-256 `request_fingerprint` of `${eventId}:${tickets}`, paired with PostgreSQL `CHECK` constraints (`bookings_idem_pair_chk`, `bookings_idem_len_chk`). On conflict or post-winner last-seat failure, `bookTickets` re-queries `findByIdempotencyKey` and returns `{ replayed: true }` (`Idempotency-Replayed: true`) or throws `422 IDEMPOTENCY_KEY_REUSED`.
- **Alternatives considered:** Rejected in-memory maps (explicitly prohibited in the M4 prompt).
- **Technical consequences:** Guarantees per-user idempotency across server restarts and concurrent last-seat races without extra idempotency tables; failed attempts that never commit a booking leave the key free for safe retries.
- **Verification:** `backend/test/idempotency.e2e-spec.ts` (replays, `422 IDEMPOTENCY_KEY_REUSED`, 10 simultaneous last-seat identical requests, cross-restart persistence, and DB `CHECK` constraints).
- **Origin of the decision:** **Human requirement** (`M4` persistence & conflict rules) with **AI-proposed implementation**.
- **Human contribution:** Required database-backed uniqueness, retry-safe failure policy, and real-PostgreSQL simultaneous request testing.
- **AI contribution:** Antigravity designed the composite `(userId, idempotencyKey)` + SHA-256 `requestFingerprint` schema, `catch`-block recovery, and integration tests.
- **Evidence references:** [schema.prisma:L80-L85](file:///Users/rohan/TICKETRA/backend/prisma/schema.prisma#L80-L85), [bookings.service.ts:L74-L112](file:///Users/rohan/TICKETRA/backend/src/bookings/bookings.service.ts#L74-L112), [idempotency.e2e-spec.ts](file:///Users/rohan/TICKETRA/backend/test/idempotency.e2e-spec.ts), `01-complete-session.md` (Step `567`).

---

## 5. Price Snapshot Using `RETURNING`

- **Context:** Admins can update an event's `ticketPrice` (`PUT /api/events/:id`) while users book tickets.
- **Problem:** Reading `ticketPrice` outside the booking update transaction or recomputing totals dynamically would corrupt historical booking totals if the event price changed later.
- **Decision:** Capture `ticket_price::text AS ticket_price` directly from the `UPDATE events ... RETURNING` clause inside `executeBookTransaction`, compute `totalPrice = ticketPrice.mul(tickets)` with `Prisma.Decimal`, and persist both on `bookings` (enforced by `bookings_price_chk`).
- **Alternatives considered:** None documented; computing from a separate `SELECT` was avoided to prevent price-update race conditions.
- **Technical consequences:** Historical receipts remain accurate even when an admin updates `ticketPrice` concurrently.
- **Verification:** `backend/test/bookings-concurrency.e2e-spec.ts:L160-L185` (`snapshots exact locked price when booking races with admin price update`).
- **Origin of the decision:** **Human requirement** (`M3` booking snapshot rule) with **AI-proposed SQL implementation**.
- **Human contribution:** Specified that every booking must preserve unit price and total at booking time.
- **AI contribution:** Antigravity used `RETURNING ticket_price::text` in the atomic seat-decrement query and added the `bookings_price_chk` constraint.
- **Evidence references:** [bookings.service.ts:L145-L162](file:///Users/rohan/TICKETRA/backend/src/bookings/bookings.service.ts#L145-L162), [20261212072606_m3_bookings/migration.sql:L35](file:///Users/rohan/TICKETRA/backend/prisma/migrations/20261212072606_m3_bookings/migration.sql#L35).

---

## 6. Allowing `PUT` Updates on Started Events

- **Context:** Admins can update event metadata via `PUT /api/events/:id` (`EventsService.update`).
- **Problem:** While booking (`bookings.service.ts:L143`) and cancellation (`bookings.service.ts:L252`) strictly require `date_time > now`, `EventsService.update` needs a clear rule for non-deleted events.
- **Decision:** `EventsService.update` locks the event via `lockEvent(tx, id)` (`WHERE id = ... AND deleted_at IS NULL FOR UPDATE`) without restricting `date_time > now`, allowing admins to update non-deleted events even if already started (while rejecting empty updates with `400 EMPTY_UPDATE`).
- **Alternatives considered:** Not documented in repository history.
- **Technical consequences:** Admins can correct metadata on existing non-deleted events without affecting historical booking price snapshots (`bookings.ticket_price` / `total_price`).
- **Verification:** `backend/src/events/events.service.ts:L113-L178` and `backend/test/events.e2e-spec.ts`.
- **Origin of the decision:** **AI-proposed implementation detail** (part of `M2` CRUD implementation, accepted in review).
- **Human contribution:** Required `PUT /api/events/:id` admin validation and prevention of invalid updates.
- **AI contribution:** Antigravity implemented `lockEvent` (`deleted_at IS NULL`) and `EMPTY_UPDATE` validation in `EventsService.update`.
- **Evidence references:** [events.service.ts:L53-L67](file:///Users/rohan/TICKETRA/backend/src/events/events.service.ts#L53-L67), [events.service.ts:L113-L147](file:///Users/rohan/TICKETRA/backend/src/events/events.service.ts#L113-L147).

---

## 7. Soft Deletion and Booking Protection

- **Context:** Admins can remove events via `DELETE /api/events/:id`, while users hold historical and active bookings referencing `events.id`.
- **Problem:** Hard-deleting an event would violate foreign-key integrity (`onDelete: Restrict` on `bookings.event_id`) or erase booking history; deleting an upcoming event with active bookings could strand attendees.
- **Decision:** Implement `EventsService.softDelete` using a nullable `deletedAt` timestamp. Inside `$transaction`, `lockEvent(tx, id)` acquires `FOR UPDATE` on the event row, checks `tx.booking.count` for `CONFIRMED` bookings on upcoming events (`dateTime > now`), rejects with `409 EVENT_HAS_ACTIVE_BOOKINGS` if any exist, and otherwise sets `deletedAt = now`.
- **Alternatives considered:** Hard deletion (incompatible with historical booking ledger and `onDelete: Restrict`).
- **Technical consequences:** Preserves foreign-key and historical `My Bookings` / `AuditLog` integrity while preventing deletion races with concurrent bookings.
- **Verification:** `backend/test/events.e2e-spec.ts` and `backend/test/bookings-concurrency.e2e-spec.ts:L120-L158`.
- **Origin of the decision:** **AI-proposed design** satisfying **human deletion-conflict requirements** (`M2` & `M7.3`).
- **Human contribution:** Required handling deletion conflicts appropriately and exposing `EVENT_HAS_ACTIVE_BOOKINGS` clearly in the admin UI.
- **AI contribution:** Antigravity implemented `deletedAt` soft deletion, `lockEvent` + active-booking guard, and `DeleteDialog`.
- **Evidence references:** [events.service.ts:L220-L271](file:///Users/rohan/TICKETRA/backend/src/events/events.service.ts#L220-L271), [schema.prisma:L59-L83](file:///Users/rohan/TICKETRA/backend/prisma/schema.prisma#L59-L83).

---

## 8. Transactional Audit Logging

- **Context:** Important mutations (`EVENT_CREATED`, `EVENT_UPDATED`, `EVENT_SEATS_ADDED`, `EVENT_DELETED`, `BOOKING_CREATED`, `BOOKING_CANCELLED`) must be traceable (`M5`).
- **Problem:** Writing audit logs asynchronously or outside the business transaction risks orphaned audit records when a mutation rolls back, or missing audit logs on partial failures.
- **Decision:** Pass the active Prisma transaction client (`tx`) to `AuditService.record(tx, ...)` inside the same `$transaction` as every mutation, capturing `actorId`, `actorRole`, `action`, `entityType`, `entityId`, `beforeState`, `afterState`, and `metadata` without storing credentials or tokens.
- **Alternatives considered:** Scattering audit calls in controllers (explicitly rejected by the M5 prompt).
- **Technical consequences:** Guarantees atomicity between business state changes and audit history: if a booking or event mutation fails and rolls back, no misleading audit row is committed.
- **Verification:** `backend/test/audit.e2e-spec.ts` (mutation coverage, rollback behavior, actor attribution, and `ADMIN`-only `GET /api/audit-logs`).
- **Origin of the decision:** **Human requirement** (`M5` transactional consistency & reusable service) with **AI-proposed implementation**.
- **Human contribution:** Required reusable `AuditService`, transactional consistency, and zero credential logging.
- **AI contribution:** Antigravity implemented `AuditModule`, `AuditService.record(tx, ...)`, and integration/rollback tests.
- **Evidence references:** [bookings.service.ts:L172-L190](file:///Users/rohan/TICKETRA/backend/src/bookings/bookings.service.ts#L172-L190), [events.service.ts:L89-L96](file:///Users/rohan/TICKETRA/backend/src/events/events.service.ts#L89-L96), [audit.e2e-spec.ts](file:///Users/rohan/TICKETRA/backend/test/audit.e2e-spec.ts), `01-complete-session.md` (Step `631`).

---

## 9. Append-Only Audit Protection

- **Context:** `M5` requires that audit records must not be casually editable or deletable.
- **Problem:** Application-layer omission of `UPDATE`/`DELETE` endpoints alone does not stop accidental or buggy code from mutating `audit_logs` rows.
- **Decision:** Enforce immutability at the PostgreSQL database level using the `audit_logs_immutable()` trigger function and `audit_logs_append_only` (`BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW`) trigger.
- **Alternatives considered:** Application-only restriction without a DB trigger.
- **Technical consequences:** Any SQL `UPDATE` or `DELETE` against `audit_logs` raises a PostgreSQL exception, guaranteeing tamper-resistant append-only behavior inside the database.
- **Verification:** `backend/test/audit.e2e-spec.ts` verifies that updating or deleting an `audit_logs` row fails at the database level.
- **Origin of the decision:** **AI-proposed database enforcement** implementing **human `M5` immutability requirement**.
- **Human contribution:** Specified that audit records must not be casually editable or deletable.
- **AI contribution:** Antigravity authored the PL/pgSQL `audit_logs_immutable()` trigger in the M5 migration and wrote the corresponding integration test.
- **Evidence references:** [20261212085309_m5_audit_logs/migration.sql:L28-L31](file:///Users/rohan/TICKETRA/backend/prisma/migrations/20261212085309_m5_audit_logs/migration.sql#L28-L31), [audit.e2e-spec.ts](file:///Users/rohan/TICKETRA/backend/test/audit.e2e-spec.ts).

---

## 10. Editorial Visual Direction and *The Programme* Concept

- **Context:** The frontend (`M6`–`M7.5`) needed a cohesive visual identity distinct from generic SaaS templates, gradients, or stock photography.
- **Problem:** Initial generated plate designs and branding (`[The Programme]` placeholder name, plain dot-matrix patterns, empty mobile auth layout) felt generic or misaligned with `TICKETRA`.
- **Decision:** Adopt **The Illustrated Programme** aesthetic — warm archival paper (`#F2EBDD`), ink rules (`#16130F`), restrained vermilion (`#C8321A`) and ochre (`#E0A526`), self-hosted `Fraunces` / `Instrument Sans` / `DM Mono` fonts, architectural box-office engraving + mobile pediment crest (`AuthSpecimen`), category-specific SVG playbills (`CategoryPlate`), and perforated admission stubs (`AdmitStub`).
- **Alternatives considered:** Generic SaaS card dashboards and pure CSS dot-matrix plates (rejected by human review).
- **Technical consequences:** Self-contained SVG/CSS artwork avoids external image requests and scales cleanly across `390px` mobile and `1280px` desktop viewports.
- **Verification:** `frontend/src/**/*.test.*` (`28 files / 78 tests`) and Playwright visual captures in `frontend/docs/visual-review/` & `frontend/docs/screenshots/`.
- **Origin of the decision:** **Human-selected direction** refined through **Claude design specs** and **human rejection/iteration feedback** on Antigravity implementations.
- **Human contribution:** Selected *The Programme* concept, rejected boring/repetitive visual drafts, enforced `TICKETRA` branding, and requested ticket-stub and illustrated playbill upgrades.
- **AI contribution:** Claude produced editorial design specs and execution briefs; Antigravity implemented Tailwind tokens, SVG illustrations, and responsive layouts.
- **Evidence references:** `01-complete-session.md` (Steps `712`, `1484`, `1486`, `1491`, `1566`, `1588`, `1590`), [AuthSpecimen.tsx](file:///Users/rohan/TICKETRA/frontend/src/features/auth/AuthSpecimen.tsx), [CategoryPlate.tsx](file:///Users/rohan/TICKETRA/frontend/src/components/CategoryPlate.tsx).

---

## 11. Repository Attribution and Commit-History Practices

- **Context:** The assessment requires transparent `Co-authored-by` trailers on AI-assisted commits, preservation of full unsquashed history, and honest AI usage documentation.
- **Problem:** Early commits used a trailer email that GitHub matched to an unintended third-party account in the Contributors sidebar; additionally, later audits caught overstated ownership framing and incomplete transcript scope claims in Markdown exports.
- **Decision:** Standardize the AI co-author trailer (`Co-authored-by: Antigravity <antigravity-ai@users.noreply.github.com>`), preserve all existing milestone commits without squashing, preserve the raw `01-complete-session.jsonl` export untouched, label derived Markdown as a non-authoritative reading aid, and document exact human vs. AI responsibilities and missing external Claude exports.
- **Alternatives considered:** Rewriting or squashing historical commits (prohibited by project rules).
- **Technical consequences:** Full `68+`-commit history remains intact on `main`, and evaluators have verifiable, unedited raw JSONL evidence alongside accurate documentation.
- **Verification:** `git log` inspection, `prompts/README.md`, and the M8 AI usage audit.
- **Origin of the decision:** **Modified after human feedback** (human flagged contributor attribution and requested honest documentation).
- **Human contribution:** Identified the GitHub contributor attribution issue, enforced no-rewriting rules, and required transparent AI usage & prompt preservation.
- **AI contribution:** Antigravity applied standardized trailers on subsequent commits, exported raw JSONL logs, and corrected documentation discrepancies.
- **Evidence references:** `01-complete-session.md` (Steps `552`, `554`, `561`, `565`, `1814`, `1858`), [prompts/README.md](file:///Users/rohan/TICKETRA/prompts/README.md), [README.md](file:///Users/rohan/TICKETRA/README.md).
