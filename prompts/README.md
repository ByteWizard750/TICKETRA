# AI Conversation Histories & Traceability (`prompts/`)

This directory preserves the available raw Antigravity conversation export (`gemini-4-hydrogen-medium`) and documents its exact scope, derived reading aid, workflow mechanics, and missing conversation coverage.

---

## 1. Preserved Exports & Reading Aids

| File | Role | Exact Scope & Record Counts | Status |
| --- | --- | --- | --- |
| [`antigravity/01-complete-session.jsonl`](antigravity/01-complete-session.jsonl) | **Authoritative Raw Export** | `1,877` JSONL records (`46` `USER_INPUT` across `45` unique `step_index` values with Step `1663` duplicated; `571` `PLANNER_RESPONSE` using model `gemini-4-hydrogen-medium`; `1,149` `GENERIC`; `90` `SYSTEM_MESSAGE`; `19` `ERROR_MESSAGE`; `2` `CHECKPOINT`). Ends at Step `1869` (`2026-12-13T06:05:55Z`, during M8.1). | Unmodified raw snapshot (`M0` – mid-`M8.1`) |
| [`antigravity/01-complete-session.md`](antigravity/01-complete-session.md) | **Non-Authoritative Reading Aid** | Converted Markdown containing `46` `USER_INPUT` entries (`45` unique steps), `107` text-bearing `PLANNER_RESPONSE` entries, and `19` `ERROR_MESSAGE` blocks. Omits `1,149` `GENERIC` tool outputs, `90` `SYSTEM_MESSAGE` records, tool-call-only planner turns, and `2` `CHECKPOINT` records. | Derived reading aid only |

---

## 2. Contribution Breakdown & Workflow Facts

- **A. Human-Directed Decisions:** Set assessment scope, frozen stack, milestone boundaries (`M0`–`M8`), concurrency/idempotency/audit invariants, *The Programme* editorial direction, `TICKETRA` branding, and requested pre-M6 and post-M8 technical/compliance audits.
- **B. AI-Proposed & AI-Implemented Work:**
  - **Claude:** Authored the architectural blueprint (`Event_Ticket_Booking_Blueprint_v2.pdf`), M0–M5 backend audit refinement plan, and M6/M7 frontend execution briefs/templates.
  - **Antigravity (`gemini-4-hydrogen-medium`):** Proposed database/SQL locking, idempotency fingerprinting, and trigger mechanisms; generated backend modules, migrations, React/Tailwind/SVG frontend, Jest/Vitest/Playwright scripts, and documentation (`README.md`, `docs/*.md`).
- **C. Human Verification & Feedback:** Reviewed live UI renders and screenshots, rejected weak visual iterations, caught GitHub contributor attribution matching `<AI@users.noreply.github.com>` to a third-party account (leading to the one-time M0–M3 trailer rewrite to `<antigravity-ai@users.noreply.github.com>`), checked GitHub sync status, and directed M7.5/M8 fixes.
- **Queued Approvals:** Several milestone approval prompts (e.g., M6.4–M6.7 at `15:04:56Z–15:05:21Z`, M7.0–M7.4 at `16:02:42Z–16:03:18Z`, and M8.0–M8.2 at `06:01:57Z–06:02:13Z`) were queued in advance rather than written after full manual inspection of every preceding diff.
- **Verification Execution:** Automated Jest, Vitest, ESLint, build, and Playwright checks were run by Antigravity and inspected through reported outputs.

---

## 3. Milestone-to-AI Traceability

| Milestone | Human Direction & Feedback | AI Work Involved |
| --- | --- | --- |
| **M0 – Foundation** | Set frozen stack and milestone gate. | Antigravity scaffolded NestJS, Prisma 7, PostgreSQL, Vite/React, and test harnesses. |
| **M1 – Authentication** | Specified JWT, `bcryptjs`, and `USER`/`ADMIN` RBAC rules. | Antigravity implemented auth module, DTOs, guards, and auth integration tests. |
| **M2 – Event Management & Search** | Required unique codes, search filters, pagination, and auth on all routes. | Antigravity implemented CRUD, Prisma queries, pagination, and event E2E tests. |
| **M3 – Booking Engine & Attribution** | Required real-PostgreSQL concurrency tests; caught GitHub contributor attribution issue (`Steps 552–565`). | Antigravity implemented atomic `UPDATE ... RETURNING`, CTE cancellation, concurrency tests, and rewrote M0–M3 trailers. |
| **M4 – Idempotency** | Required DB-backed uniqueness and retry-safe conflict handling. | Antigravity implemented `(userId, idempotencyKey)` + SHA-256 fingerprint recovery and idempotency tests. |
| **M5 – Audit Logging** | Required immutable transactional `AuditLog` records and `ADMIN`-only access. | Antigravity implemented `AuditService`, `audit_logs_immutable()` trigger, and rollback/audit tests. |
| **M6 – User Frontend** | Selected *The Programme*, INR currency, and `TICKETRA` branding; queued M6.4–M6.7 approvals. | Claude supplied design/execution briefs; Antigravity implemented M6.0–M6.7 UI, Vitest suites, and Playwright QA. |
| **M7 – Admin Frontend & M7.5 QA** | Rejected weak visual drafts, requested vintage playbills & mobile auth crest, approved M7.5 fixes. | Antigravity implemented M7.0–M7.4 admin UI, SVG illustrations, and M7.5 bug fixes/tests. |
| **M8 – Docs, Audits & Test Fix** | Requested compliance/concurrency/doc audits, `test:e2e` fix, and honest AI attribution. | Antigravity drafted docs, fixed `jest-e2e.json`, added concurrency tests, and exported M0–mid-M8.1 logs. |

---

## 4. Missing Conversation Coverage (Requires Fresh Export)

1. **Antigravity Post-M8.1 Work (`M8.2` onward):**
   - `01-complete-session.jsonl` ends at Step `1869` (`2026-12-13T06:05:55Z`, during M8.1) and omits M8.2 fresh-clone verification, M8.3 audits, documentation discrepancy fixes, `jest-e2e.json` fix, concurrency test strengthening, and subsequent turns.
   - **To include:** Export a fresh copy of `transcript_full.jsonl` from Antigravity after the final turn.
2. **External Claude Conversations:**
   - **Claude — Blueprint & *The Programme* Visual Design Exploration** and **M6/M7 Audit/Execution Briefs** are evidenced by user-supplied PDFs/HTML/PNGs, but original Claude chat transcripts are not present on disk.
   - **To include:** Export original Claude transcripts into `prompts/claude/` without summarizing or reconstructing them.
