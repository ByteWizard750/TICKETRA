# Testing & Verification — TICKETRA

Every milestone in TICKETRA was developed using **Test-Driven Development (`RED → GREEN → REFACTOR`)**.

---

## 1. Backend Test Suite (`backend/`)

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
- `test/idempotency.e2e-spec.ts` — First-time booking, same-key replay, payload-mismatch conflict (`409`), simultaneous identical/conflicting requests, retry safety.
- `test/audit.e2e-spec.ts` — Audit record creation, transactional rollback integrity, actor attribution, `ADMIN`-only access control.

> **Note on `npm run test:e2e`:** `backend/test/jest-e2e.json` does not include the CommonJS `tsconfig` override (`module: "commonjs"`, `moduleResolution: "node"`, `resolvePackageJsonExports: false`) or `globalSetup` configured in `backend/package.json`, which causes `ERR_VM_MODULES` with Prisma 7 ESM imports when invoking `test:e2e` directly. Use `npm test` (the primary Jest script in `backend/package.json`), which runs all `*.spec.ts` and `*.e2e-spec.ts` suites against PostgreSQL.

---

## 2. Frontend Test Suite (`frontend/`)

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

## 3. Live Browser & Responsive QA (Playwright)

End-to-end Playwright checks against the running NestJS + PostgreSQL + Vite stack verified at both **`1280px` (desktop)** and **`390px` (mobile)**:
- Sign-in & registration flows, JWT session hydration, and `USER` access denial on `/admin/*`.
- Event discovery, detail views, ticket reservation, perforated stub confirmation, and booking cancellation.
- Admin event creation/filtering, URL Back/Forward search synchronization, and Audit Log pagination.
- **0 console errors**, **0 uncaught page errors**, and **0 horizontal overflow** across all inspected routes.
