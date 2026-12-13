# AI Conversation Histories & Traceability (`prompts/`)

This directory preserves the available raw Antigravity conversation export and documents its exact scope, derived reading aid, and missing conversation coverage.

---

## 1. Preserved Exports & Reading Aids

| File | Role | Exact Scope & Record Counts | Status |
| --- | --- | --- | --- |
| [`antigravity/01-complete-session.jsonl`](antigravity/01-complete-session.jsonl) | **Authoritative Raw Export** | `1,877` JSONL records (`46` `USER_INPUT` across `45` unique `step_index` values with Step `1663` duplicated; `571` `PLANNER_RESPONSE`; `1,149` `GENERIC`; `90` `SYSTEM_MESSAGE`; `19` `ERROR_MESSAGE`; `2` `CHECKPOINT`). Ends at Step `1869` (`2026-12-13T06:05:55Z`, during M8.1). | Unmodified raw snapshot (`M0` – mid-`M8.1`) |
| [`antigravity/01-complete-session.md`](antigravity/01-complete-session.md) | **Non-Authoritative Reading Aid** | Converted Markdown containing `46` `USER_INPUT` entries (`45` unique steps), `107` text-bearing `PLANNER_RESPONSE` entries, and `19` `ERROR_MESSAGE` blocks. Omits `1,149` `GENERIC` tool outputs, `90` `SYSTEM_MESSAGE` records, tool-call-only planner turns, and `2` `CHECKPOINT` records. | Derived reading aid only |

---

## 2. Milestone-to-AI Traceability

| Milestone | Human Direction & Review | AI Assistance Involved |
| --- | --- | --- |
| **M0 – Foundation** | Selected frozen stack (`NestJS 11`, `Prisma 7`, `PostgreSQL 16`, `React 19`, `Vite 8`, `Tailwind 4`) and enforced TDD milestone gates. | Antigravity drafted project scaffolding, Docker/Prisma/test configs, and initial code/tests. |
| **M1 – Authentication** | Specified JWT, `bcryptjs`, `USER`/`ADMIN` RBAC rules, and verified protected routes. | Antigravity implemented auth module, DTOs, guards, and auth integration tests. |
| **M2 – Event Management & Search** | Required unique event codes, search filters, pagination, and auth on all event routes. | Antigravity implemented CRUD, Prisma queries, pagination, and event E2E tests. |
| **M3 – Booking Engine** | Required row-level locking, price snapshots, pre-event cancellation, and real-PostgreSQL concurrency tests. | Antigravity designed and implemented atomic SQL updates, CTE cancellation, and concurrency tests. |
| **M4 – Idempotency** | Required DB-backed `(user_id, idempotency_key)` uniqueness and payload conflict rejection. | Antigravity implemented SHA-256 fingerprinting, replay headers, and idempotency E2E tests. |
| **M5 – Audit Logging** | Required immutable transactional `AuditLog` snapshots and `ADMIN`-only access. | Antigravity implemented `AuditService`, append-only SQL trigger, and rollback/audit tests. |
| **M6 – User Frontend** | Rejected generic UI drafts, enforced `TICKETRA` branding, and directed *The Programme* / *The Illustrated Programme* direction. | Claude produced design specifications and M6/M7 execution briefs; Antigravity implemented M6.0–M6.7 UI, Vitest suites, and QA checks. |
| **M7 – Admin Frontend & M7.5 QA** | Reviewed live screens, requested vintage playbill/box-office illustrations and mobile crest, approved M7.5 fixes. | Antigravity implemented M7.0–M7.4 admin UI, SVG playbill/engraving pass, and M7.5 bug fixes/tests. |
| **M8 – Documentation & Final Audits** | Directed transparent AI disclosure, concurrency/doc audits, and `test:e2e` fix. | Antigravity drafted `README.md`/`docs/*.md`, fixed `jest-e2e.json`, added concurrency tests, and exported the M0–M8.1 snapshot. |

---

## 3. Missing Conversation Coverage (Requires Fresh Export)

The following conversation histories are **not** completely captured in `prompts/`:

1. **Antigravity Post-M8.1 Work (`M8.2` onward):**
   - `01-complete-session.jsonl` ends at Step `1869` (`2026-12-13T06:05:55Z`, during M8.1) and therefore omits M8.2 fresh-clone verification, M8.3 submission audit, documentation discrepancy fixes, `jest-e2e.json` fix, concurrency test strengthening, and this audit.
   - **To include:** Export a fresh copy of `transcript_full.jsonl` from Antigravity after the final turn.
2. **External Claude Conversations:**
   - **Claude — *The Programme* Visual Design Exploration & HTML/PNG UI Template** (referenced by user-supplied HTML/PNG files).
   - **Claude — Backend Audit Review & M6/M7 Execution Briefs** (referenced by user-supplied PDFs).
   - **To include:** Export the original Claude chat transcripts (Markdown/JSON) and place them under `prompts/claude/` without summarizing or reconstructing them.
