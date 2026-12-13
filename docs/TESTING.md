# Testing & Verification — TICKETRA

Feature and bug-fix milestones in TICKETRA were developed using **Test-Driven Development (`RED → GREEN → REFACTOR`)**; pure visual styling and documentation passes were committed and verified directly against ESLint, existing unit/component tests, and production builds.

---

## 1. Committed Backend Test Suite (`backend/`)

Run from `backend/` (requires PostgreSQL 16 running, e.g. `docker compose up -d`):

```bash
cd backend
npm test          # Runs all unit + PostgreSQL integration/e2e suites
npm run test:cov  # Same suites with coverage report
npm run build     # NestJS TypeScript build verification
```

### Verified Suites (`10 suites / 72 tests passed`)
- `src/config/env.validation.spec.ts` — Environment schema validation.
- `src/auth/guards/roles.guard.spec.ts` — Role-based access guard unit tests.
- `test/foundation.e2e-spec.ts` — Health check, request ID middleware, global validation & error envelope.
- `test/auth.e2e-spec.ts` & `test/auth-rbac.e2e-spec.ts` — Registration, duplicate email, login, JWT verification, `USER` vs `ADMIN` authorization.
- `test/events.e2e-spec.ts` — CRUD, duplicate codes, search/filter combinations, pagination, ordering, active-booking deletion conflict.
- `test/bookings.e2e-spec.ts` — Booking creation, price snapshots, past events, sold-out events, cancellation ownership, duplicate cancellation, `add-seats`.
- `test/bookings-concurrency.e2e-spec.ts` — Simultaneous booking race tests and concurrent cancellation checks against real PostgreSQL.
- `test/idempotency.e2e-spec.ts` — First-time booking, same-key replay, payload-mismatch rejection (`422 IDEMPOTENCY_KEY_REUSED`), simultaneous identical/conflicting requests, retry safety.
- `test/audit.e2e-spec.ts` — Audit record creation, transactional rollback integrity, append-only trigger enforcement, actor attribution, `ADMIN`-only access control.

> **Verified `npm run test:e2e` Behavior (`ERR_VM_MODULES`):** Re-verified in M8.2 that `cd backend && npm run test:e2e` fails with `TypeError: A dynamic import callback was invoked without --experimental-vm-modules` at `src/generated/prisma/internal/class.ts:48` because `backend/test/jest-e2e.json` configures `"transform": { "^.+\\.(t|j)s$": "ts-jest" }` without the CommonJS `tsconfig` override (`module: "commonjs"`, `moduleResolution: "node"`, `resolvePackageJsonExports: false`) or `globalSetup` present in `backend/package.json`. Rather than modifying backend test config unnecessarily, `npm test` remains the primary supported Jest command and already executes all `*.spec.ts` and `*.e2e-spec.ts` suites against PostgreSQL.

---

## 2. Committed Frontend Test Suite (`frontend/`)

Run from `frontend/`:

```bash
cd frontend
npm run lint                  # ESLint
npm test -- --run             # Vitest + React Testing Library + jsdom
npm run test:cov              # Vitest with V8 coverage
npm run build                 # TypeScript (tsc -b) + Vite 8 production bundle
```

### Verified Suites (`28 files / 78 tests passed`)
- **Pure Core Logic**: Money/INR integer-paise formatting (`money.test.ts`), date/time conversion (`datetime.test.ts`), event/booking derivation (`derive.test.ts`), deterministic plate params (`plate.test.ts`), validation (`validation.test.ts`), idempotency lifecycle (`idempotency.test.ts`).
- **API & Error Layer**: HTTP client (`client.test.ts`), endpoint contracts (`endpoints.test.ts`), audit query serialization (`audit.test.ts`), error-copy mapping (`errorCopy.test.ts`).
- **UI & Flows**: `AuthFlow.test.tsx`, `AuthSpecimen.test.tsx`, `BrowsePage.test.tsx`, `LeadStory.test.tsx`, `EventDetailPage.test.tsx`, `BookingFlow.test.tsx`, `BookDialog.test.tsx`, `MyBookingsPage.test.tsx`, `AdminEventsPage.test.tsx`, `EventFormPage.test.tsx`, `AddSeatsDialog.test.tsx`, `DeleteDialog.test.tsx`, `AuditPage.test.tsx`, `Pagination.test.tsx`, `CategoryPlate.test.tsx`, `SectionsMenu.test.tsx`, `App.test.tsx`, `dialogStub.test.tsx`.

---

## 3. Ad-Hoc Live Browser & Responsive QA (Temporary Playwright Verification)

Unlike the committed Jest and Vitest suites above, end-to-end browser checks were executed using temporary local Playwright scripts during M6.7, M7.5, and M8.2 QA against the running NestJS + PostgreSQL + Vite stack (not committed as a test suite inside `frontend/` or `backend/`). Verified at both **`1280px` (desktop)** and **`390px` (mobile)**:
- Sign-in & registration flows, JWT session hydration, and `USER` access denial on `/admin/*`.
- Event discovery, detail views, ticket reservation, perforated stub confirmation, and booking cancellation.
- Admin event creation/filtering, URL Back/Forward search synchronization, and Audit Log pagination.
- **0 console errors**, **0 uncaught page errors**, and **0 horizontal overflow** across all inspected routes.

---

## 4. Fresh-Clone Reproducibility Verification (M8.2)

Verified on Node `v22.12.0` / npm `10.9.0` using a clean `git clone` and an isolated scratch PostgreSQL 16 database (`ticketra_m82_verify`):
- `backend/`: `npm ci`, all 5 Prisma migrations (`prisma migrate deploy` + `prisma migrate status`), `npm run db:generate`, `npm run seed:admin`, `npm test` (**10 suites / 72 tests passed** in `7.677 s`), and `npm run build` all succeeded.
- `frontend/`: `npm ci`, `npm run lint`, `npm test -- --run` (**28 files / 78 tests passed** in `14.46 s`), and `npm run build` (`264ms`) all succeeded.
- Live stack (`seed-demo.mjs` + API + temporary Playwright E2E): verified `/api/health`, registration, login, `/api/auth/me`, event browsing/filtering, detail reservation, `Idempotency-Key` replay (`Idempotency-Replayed: true`) and payload-mismatch rejection (`422 IDEMPOTENCY_KEY_REUSED`), booking cancellation, My Bookings, Admin Events, and Audit Log with **0 console/page errors**.
