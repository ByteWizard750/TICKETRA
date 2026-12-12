# TICKETRA Frontend — *The Programme*

Editorial event discovery and ticket booking web application for TICKETRA, built with React 19, Vite 8, React Router 7, TanStack Query 5, and Tailwind CSS 4.

## Prerequisites

- **Node.js** `22.12+` (see root `.nvmrc`)
- Running TICKETRA backend API (`http://localhost:3000/api` by default)

## Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `/api` (proxied to `http://localhost:3000` in Vite dev) | Base URL for backend API requests |

When running locally with `npm run dev`, Vite proxies `/api/*` to `http://localhost:3000` (see `vite.config.ts`). For production builds served separately, set `VITE_API_URL` to your backend `/api` origin (see root `.env.example`).

## Setup & Commands

```bash
cd frontend
npm ci
```

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on `http://localhost:5173` with `/api` proxy |
| `npm run lint` | Run ESLint across `src/` |
| `npm test -- --run` | Run Vitest unit & integration suite |
| `npm test -- --run --coverage` | Run Vitest with V8 coverage report |
| `npm run build` | Type-check (`tsc -b`) and build production bundle into `dist/` |
| `npm run preview` | Preview the production `dist/` bundle locally |

## Architecture & Key Flows

- **Design System (*The Programme*)**: Self-hosted `@fontsource-variable/fraunces`, `@fontsource-variable/instrument-sans`, and `@fontsource/dm-mono` with editorial paper/ink/vermilion tokens in `src/styles/index.css` and `prefers-reduced-motion` support.
- **Authentication (`src/features/auth/`)**: Persists only the JWT token in `localStorage` (`programme.token`), hydrates the active user via `GET /api/auth/me` on boot, preserves tokens on `NetworkError` with retry, and clears token + query cache on `401`.
- **Event Discovery (`src/features/events/`)**: `BrowsePage` uses `GET /api/events` when unfiltered and `GET /api/events/search` when filters are active, converts local date bounds to ISO instants, validates price/date ranges, groups rows by local date, and preserves previous results during transitions.
- **Booking & Idempotency (`src/features/bookings/`)**: Supports booking from both `EventDetailPage` (`ReservePanel`) and Browse `EventRow` (`BookDialog`), computes live totals in integer paise, manages `Idempotency-Key` reuse on `NetworkError`/`5xx`/`CONFLICT_RETRY`, clamps on `SEATS_UNAVAILABLE`, and renders a physical `AdmitStub` confirmation using the server's `totalPrice`.
- **My Bookings (`src/features/bookings/MyBookingsPage.tsx`)**: Preserves server ordering from `GET /api/bookings/me`, derives `All`/`Upcoming`/`Past`/`Cancelled` tabs, handles deleted events, and gates cancellation with `canCancel` and an inline `CancelDialog`.

## Screenshots

Captured against the live NestJS + PostgreSQL backend in `docs/screenshots/`:

- [Login](docs/screenshots/login.png)
- [Browse Programme](docs/screenshots/browse.png)
- [Event Detail & Admission Stub](docs/screenshots/detail-stub.png)
- [My Bookings](docs/screenshots/my-bookings.png)
