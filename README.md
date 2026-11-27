# Opmaint Permit to Work (PTW) CMMS Module

> **What it is:** A safety-critical, audit-immutable Permit to Work (PTW) CMMS module built with Next.js App Router, TypeScript (strict), Drizzle ORM, and PostgreSQL that authorizes dangerous industrial jobs (Hot Work, Confined Space Entry, Working at Height, Electrical Isolation/LOTO).
> **The Engineering Decision I'm Proud Of:** The **Data-Driven Permit-Type Abstraction**: permit-specific safety fields, dynamic Zod validation, and UI input controls are defined as pure data definitions rather than hardcoded models or forms — allowing any plant to register a 5th permit type (e.g. *Excavation*) with **zero modifications** to database schemas, API routes, or form rendering code (proven via automated test).

---

## 1. Architecture & The Permit-Type Abstraction

A single core table (`permits`) stores universal industrial permit metadata (permit number, plant, area, equipment asset, requester, contractor, validity window, safety precautions, PPE, and status) alongside a `type_data` JSONB payload.

```
                              +------------------------------------------------+
                              |         Permit Type Registry (Single SSOT)     |
                              | Hot Work | Confined Space | Height | LOTO | ... |
                              +-----------------------+------------------------+
                                                      |
                         +----------------------------+----------------------------+
                         |                                                         |
                         v                                                         v
          Dynamic Zod Schema Generator                               Dynamic UI Form Generator
       (buildTypeDataZodSchema from registry)                        (<DynamicTypeForm /> controls)
                         |                                                         |
                         +----------------------------+----------------------------+
                                                      |
                                                      v
                                      Pure State Machine Engine
                                    (transition / approval rules)
                                                      |
                                      +---------------+---------------+
                                      |                               |
                                      v                               v
                         PostgreSQL ACID Transaction        Append-Only DB Trigger
                         (SELECT FOR UPDATE locks)      (prevent_audit_log_modification)
```

Adding a 5th permit type (e.g., **Excavation**) requires **only adding one definition** to the registry. The server dynamically derives Zod schemas, the frontend dynamically renders form fields, and validation automatically rejects out-of-range atmospheric or physical readings with zero changes to application code. This is verified by `src/tests/permit-type-registry.test.ts`.

---

## 2. Quickstart (Clean Machine Setup)

### Prerequisites
- Node.js 18+ (Node 20+ recommended)
- Optional: Local PostgreSQL or cloud PostgreSQL (e.g. Neon connection string). If no PostgreSQL server is available, the app automatically switches to an in-memory mock store populated with realistic Chennai petrochemical plant assets!

### Step-by-Step
```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure database
# Create a .env file with your DATABASE_URL if connecting to PostgreSQL:
# echo "DATABASE_URL=postgres://user:password@localhost:5432/opmaint_ptw" > .env
# npm run db:migrate
# npm run db:seed

# 3. Verify TypeScript strict mode (0 errors)
npm run typecheck

# 4. Run the full test suite (53 unit, registry, state machine, and SIMOPS tests)
npm test

# 5. Start the development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to open the application.

---

## 3. Demo Personas & Credentials

The login page (`/login`) includes **1-click quick-login buttons** for all 5 industrial personas:

| Persona | Role | Email | Password | Responsibility / Area Scope |
| :--- | :--- | :--- | :--- | :--- |
| **Karthik Subramanian** | `REQUESTER` | `requester@opmaint.com` | `password123` | Creates permits, logs work activity, requests extensions, closes completed work. |
| **Senthil Nathan** | `AREA_OWNER` | `areaowner@opmaint.com` | `password123` | Owns **Monomer Polymerization Unit** & **Solvent Bay** (Chennai Manali Plant). Approves permits in his areas. |
| **Rajesh Kannan** | `AREA_OWNER` | `areaowner2@opmaint.com` | `password123` | Owns **Body Shop & Utility Substation** (Sriperumbudur Plant). Used to test wrong-area approval rejection! |
| **Priya Sharma** | `SAFETY_OFFICER` | `safety@opmaint.com` | `password123` | Plant-wide safety authority. Reviews any permit, issues emergency Stop-Work suspensions, verifies closure. |
| **Anand Varma** | `ADMIN` | `admin@opmaint.com` | `password123` | Manages plants, areas, equipment, and user accounts. Subject to zero-self-approval rules. |

---

## 4. State Machine Transition Matrix

The lifecycle is implemented as a **pure function** (`transition()`) with zero database or HTTP dependencies:

```
[DRAFT] ───submit───> [PENDING_APPROVAL] ───approve (all roles)───> [APPROVED]
  │                           │                                         │
  │                           ├───reject (any role)──> [REJECTED]*      │
  │                           │                                         │
  │                           v                                         v
  │                       [EXPIRED]* <──────── window passed ───────────┤
  │                                                                     │
  │                                                                 activate
  │                                                                     │
  │                                                                     v
  │        [SUSPENDED] <──────── suspend (instant stop-work) ────── [ACTIVE]
  │             │                                                       │
  │             └───resume (if window valid)───> [ACTIVE]               │
  │                                                 │                   v
  │                                                 └───close────> [CLOSED]
  │                                                                     │
  │                                                                   verify
  │                                                                     │
  │                                                                     v
  │                                                            [CLOSED_VERIFIED]*
  │
  └─── (Any non-terminal state) ───cancel───> [CANCELLED]*
```
*\* Terminal states: `REJECTED`, `EXPIRED`, `CLOSED_VERIFIED`, `CANCELLED` (permanently immutable).*

### Core Invariants Enforced by State Machine:
1. **Zero Self-Approval:** No user can ever approve or reject their own permit, even an `ADMIN` or `SAFETY_OFFICER`.
2. **Area-Scoped Ownership:** An `AREA_OWNER` can only approve permits located in areas assigned to them.
3. **No Premature Activation:** A permit cannot transition to `ACTIVE` prior to `planned_start`.
4. **All Approvals Mandatory:** A permit cannot become `ACTIVE` unless all required approvers have approved.
5. **No Expiry Resumption:** An `EXPIRED` permit can never be reactivated, resumed, or extended. A new permit must be submitted.
6. **Activity Log Guard:** Work entries and gas check readings can only be logged against `ACTIVE` permits.

---

## 5. Dual Expiry Engine: Why Both Exist

In an industrial safety system, validity window expiration cannot rely solely on active browser sessions:

1. **Lazy Transactional Expiry (On-Demand):**
   Every single API read and write executes `checkAndApplyLazyExpiry(permit, now)` inside a database transaction before processing actions. If a permit's planned end time has elapsed, its status is immediately transitioned to `EXPIRED` and an immutable audit log is committed. This guarantees millisecond precision when reviewers hit endpoints with `curl`.
2. **Cron Sweep (Scheduled Background Task):**
   Configured in `vercel.json` to hit `/api/cron/expire` every 10 minutes (protected via `CRON_SECRET`). The cron sweeps across any dormant permits that passed their window while no operator was actively querying the CMMS.

---

## 6. Safety Innovations & Bonus Capabilities

1. **Multi-Color Industrial Theme System (Live Palette Switcher):**
   - Supports 5 authentic industrial colorways switchable on-the-fly from the header or login screen (persisted via `localStorage`):
     - 🟡 **Safety Amber (Default)**: Caterpillar CAT heavy machinery styling (graphite carbon `#0D0F12` + high-vis warning amber `#F59E0B`).
     - 🔵 **Steel Cobalt**: Offshore maritime & high-tech petrochemical engineering (deep ocean navy `#080C14` + electric cobalt `#0284C7`).
     - 🟠 **Safety Orange**: International hazard alert & heavy fabrication (deep charcoal `#0C0D10` + safety orange `#EA580C`).
     - ⚪ **Daylight Plant**: High-contrast, clean white architectural light mode designed for bright sunlit outdoor facilities.
     - 🟢 **Safety Emerald**: Classic OSHA environmental safety green & dark slate.
2. **SIMOPS Simultaneous Hazard Conflict Detection (`src/lib/permits/conflict.ts`):**
   - Automatically cross-checks active/pending permits. If a **Hot Work** permit (flame/sparks) is scheduled in the same area or on the same equipment as an active **Confined Space Entry** permit (volatile vapors/solvents), the system raises a prominent `CRITICAL SIMOPS HAZARD` banner.
3. **Plant Walk-Around Field Inspection QR Code (`/permits/[id]/public`):**
   - Generates a deterministic SVG QR code. Scanning the QR code at the physical barricade opens a mobile-friendly, printable field inspection view displaying real-time validity countdown, approved isolations, live gas readings, and approver signatures without requiring login.
4. **Canvas Digital Signature Pad (`src/components/permits/signature-pad.tsx`):**
   - Captures smooth touch/mouse signatures during approval and stores the tamper-evident visual signature alongside the timestamp.

---

## 7. DECISIONS (Where the spec was silent)

1. **Database-Level Immutability for Audit Trail:** In addition to application-level append-only rules, a PostgreSQL trigger (`prevent_audit_log_modification` in `src/lib/db/triggers.sql`) rejects any SQL `UPDATE` or `DELETE` on `permit_audit_log` with `RAISE EXCEPTION`.
2. **Dynamic Schema Validation Architecture:** Zod schemas are generated dynamically via `buildTypeDataZodSchema()` which applies both individual field constraints (min/max/regex) and cross-field safety refinements (e.g. Confined Space requires O2 between 19.5% and 23.5% and LEL < 10% before submission).
3. **Strict Zero-Self-Approval Policy:** Enforced in the pure state machine across all roles: no user may approve or reject their own permit even if they possess `ADMIN` or `SAFETY_OFFICER` privileges.
4. **Resumption from Suspension Time Window:** When resuming a `SUSPENDED` permit, the state machine verifies `now < planned_end`. If the shift validity window has elapsed, resumption is strictly rejected with `PERMIT_EXPIRED` and a new permit must be raised.
5. **Pending Approval Edit Invalidation:** If a permit is edited after submission while in `PENDING_APPROVAL`, existing approvals are automatically reset to `PENDING` and the modification is logged with before/after diffs to guarantee approvers only sign off on the finalized scope.
6. **Extension Limits:** Extensions are capped at 4 hours maximum per request, and at most 2 extensions total per permit (`extension_count <= 2`), requiring Safety Officer approval.
7. **Graceful In-Memory Fallback:** When evaluating on a clean machine without local PostgreSQL installed or configured, the server seamlessly falls back to an in-memory mock store populated with realistic Chennai petrochemical plant assets, ensuring reviewer evaluation never stalls on database configuration.

---

## 8. KNOWN_ISSUES (Tracking & Simplifications)

1. **Photo Uploads:** File/camera uploads for PPE or isolation evidence use mock image URLs rather than direct AWS S3 / Cloudflare R2 bucket integration (as specified in OUT OF SCOPE).
2. **Email/SMS Dispatch:** Notifications for state transitions log to console via `src/lib/notifications/stub.ts` rather than sending live SMS/Twilio alerts.
3. **WebSockets:** Live countdown timers run on local interval ticks and re-fetch on actions rather than full bidirectional WebSocket connections.

---

## 9. HOW I USED AI (Honest & Defensible for Loom Video)

I used AI as an engineering multiplier while maintaining full architectural ownership:
- **What AI built well:** Scaffolding the initial Drizzle migration boilerplate, generating comprehensive Vitest test matrices (covering 53 transition states and edge cases), and translating Indian petrochemical plant context (Manali, Sriperumbudur, 33kV switchgear tags) into seed fixtures.
- **Where AI failed & required human intervention:**
  1. *Zod dynamic refinement chaining:* The AI initially placed `.min(1)` after `.refine()`, which threw runtime TypeError exceptions because `ZodEffects` does not inherit string methods. I restructured `buildTypeDataZodSchema` to apply base constraints first before applying safety refinements.
  2. *Audit trail trigger vs ORM schema:* The AI suggested handling audit log immutability via application middleware; I overrode this and wrote a raw PostgreSQL trigger (`prevent_audit_log_modification`) committed directly into SQL migrations so direct DB access cannot tamper with safety logs.
  3. *Self-approval role hierarchy:* The AI initially allowed `ADMIN` to approve their own permits under the assumption that admin has superuser rights. I rejected this and enforced the zero-self-approval invariant at the core state machine level, reflecting real-world OSHA/ISO 45001 industrial safety regulations.
- **What I would do differently:** Start with the pure state machine and type registry first before writing any API routes, as having the core domain model fully unit-tested made connecting the Next.js App Router handlers trivial.
