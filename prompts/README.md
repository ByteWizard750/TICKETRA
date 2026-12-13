# AI Conversation Histories & Traceability (`prompts/`)

This directory preserves the original, unedited AI conversation histories used during the development of **TICKETRA**, alongside an honest inventory of any external AI conversations whose original exports are not yet present in the repository.

---

## 1. Preserved Original Histories

| File | Tool | Scope | Format | Status |
| --- | --- | --- | --- | --- |
| [`antigravity/01-complete-session.md`](antigravity/01-complete-session.md) | Antigravity | Complete session (`M0` – `M8.1`, 46 user prompts, all AI responses, corrections, and tool-error events) | Chronological Markdown | Complete & Verbatim |
| [`antigravity/01-complete-session.jsonl`](antigravity/01-complete-session.jsonl) | Antigravity | Raw full-fidelity transcript log (`Conversation ID: 08c6d16d-e1a2-4ce0-9818-42d13801a8dd`) | JSON Lines | Complete & Verbatim |

---

## 2. Milestone-to-AI Traceability

| Milestone | Human Direction & Verification | AI Assistance Involved |
| --- | --- | --- |
| **M0 – Foundation** | Chose frozen stack, NestJS modular monolith, Prisma 7 `@prisma/adapter-pg`, PostgreSQL 16, Vite/React 19; reviewed setup & health checks. | Antigravity (scaffolding, Docker/Prisma/Vitest/Jest wiring, TDD commits). |
| **M1 – Authentication** | Specified JWT, bcrypt, `USER`/`ADMIN` RBAC, and server-side guard rules; verified protected routes against PostgreSQL. | Antigravity (DTOs, guards, auth module, integration tests). |
| **M2 – Event Management & Search** | Enforced event uniqueness, search filters, pagination, and auth on all event endpoints. | Antigravity (CRUD, Prisma queries, pagination, E2E specs). |
| **M3 – Booking Engine** | Enforced row-level locking, price snapshots, pre-event cancellation, and real-PostgreSQL concurrency tests. | Antigravity (atomic SQL updates, deadlock-free lock order, concurrency tests). |
| **M4 – Idempotency** | Required DB-backed `(user_id, idempotency_key)` uniqueness and payload conflict rejection. | Antigravity (SHA-256 fingerprinting, replay header, idempotency E2E tests). |
| **M5 – Audit Logging** | Required immutable transactional `AuditLog` snapshots and `ADMIN`-only access. | Antigravity (`AuditService`, interceptor/transaction hooks, rollback tests). |
| **M6 – User Frontend** | Rejected generic UI drafts; selected *The Programme* / *The Illustrated Programme* direction, INR formatting, `TICKETRA` branding, and ticket stub UX. | Claude (design specs & execution briefs); Antigravity (M6.0–M6.7 implementation, Vitest/RTL, Playwright QA). |
| **M7 – Admin Frontend & M7.5 QA** | Reviewed live screens, requested illustrated box-office & category playbills, approved M7.5 audit fixes and mobile auth crest. | Antigravity (M7.0–M7.4 admin UI, SVG playbill/engraving pass, M7.5 bug fixes & coverage). |
| **M8 – Documentation & Transparency** | Directed documentation structure, honest attribution, and human-led disclosure. | Antigravity (`README.md`, `docs/*.md`, verbatim transcript export). |

---

## 3. Missing Original Histories (Inventory)

The following external AI conversations occurred outside the Antigravity workspace and their original chat exports are **not** currently present on disk:

1. **Claude — *The Programme* Visual Design Exploration & HTML/PNG UI Template**
   - **Evidence in workflow:** User-supplied reference artifacts (`The Programme - Event Booking UI Template.html`, `The Programme - Event Booking UI Template-png/*.png`) used to guide M6 design direction.
   - **Missing:** Original Claude chat transcript (prompts, iterations, and responses).
2. **Claude — Backend M0–M5 Audit Review & M6/M7 Execution Briefs**
   - **Evidence in workflow:** User-supplied PDF briefs (`The Programme Design Refinement, Backend Audit and M6 M7 Plan.pdf`, `The Programme M6 Frontend Execution Brief.pdf`) provided in M6.
   - **Missing:** Original Claude chat transcript(s) that produced those briefs.

> **Action Required Before Final Submission (if required by evaluator):** Export the original Claude conversation logs (Markdown/JSON) and place them under `prompts/claude/` without editing or summarizing. No synthetic transcripts have been created in their place.
