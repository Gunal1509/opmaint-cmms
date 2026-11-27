# Loom Video Walkthrough Script (6–8 Minutes)
### Take-Home Assignment Submission for Opmaint (CMMS Permit to Work)

This guide provides a structured, high-scoring walkthrough script and screen demonstration checklist for your Loom recording.

---

## Video Outline & Time Allocation (Total: 6–8 Minutes)

| Time | Section | Screen Activity | Key Talking Points |
| :--- | :--- | :--- | :--- |
| **0:00 - 1:00** | **The Core Problem & Architecture** | Code: `src/lib/permits/registry.ts` & Architecture diagram in `README.md` | "Permit to Work is a safety-critical authorization system where failure means severe injury or fatalities. Correctness and auditability are priority #1." Explain the Permit-Type Abstraction (30% of grade). |
| **1:00 - 2:00** | **Pure State Machine & Zero-Self-Approval** | Code: `src/lib/permits/state-machine.ts` & `src/tests/state-machine.test.ts` | Highlight that the state machine is a pure function with 0 DB/HTTP dependencies. Show zero-self-approval rule across all roles (even Admin/Safety Officer) and terminal states. |
| **2:00 - 3:00** | **Database Immutability & Dual Expiry Engine** | Code: `src/lib/db/triggers.sql` & `src/lib/permits/lazy-expire.ts` | Show the PostgreSQL trigger rejecting UPDATE/DELETE on audit logs. Explain why dual expiry exists (lazy transactional check on every request + 10-minute cron sweep). |
| **3:00 - 5:00** | **Live System Demo (http://localhost:3000)** | Browser: Login, Dashboard, New Permit, Detail Page | 1. 1-Click login as Karthik (`REQUESTER`).<br>2. Filter dashboard by active & expiring within 2h.<br>3. Open `PTW-2026-0002` (Confined Space) or `PTW-2026-0005` (Hot Work).<br>4. Show live countdown timer and SIMOPS conflict hazard alert.<br>5. Log in as Senthil (`AREA_OWNER`) and sign with Canvas Signature Pad.<br>6. Show how Rajesh (`AREA_OWNER` from other plant) is blocked from approving Senthil's area. |
| **5:00 - 6:30** | **Extensibility Proof & Test Suite** | Terminal: `npm test` & `src/tests/permit-type-registry.test.ts` | Show all 53 passing tests. Specifically show the 5th *Excavation* permit type test proving zero-touch extensibility without modifying forms or routes. |
| **6:30 - 7:30** | **Safety Innovations & Field QR View** | Browser: Plant Walk-Around QR & `/permits/[id]/public` | Show the printable walk-around inspection card designed for operators scanning QR codes at physical barriers. |
| **7:30 - 8:00** | **Conclusion & How AI Was Used** | Camera / `README.md` AI Section | Honest summary of how AI was used as an accelerator for tests and seed data, while architectural invariants, DB triggers, and state machine rules were strictly human-directed. |

---

## Detailed Minute-by-Minute Talking Points

### Minute 0:00 - 1:00: Problem & Architecture
- *"Hi Tanzeel and the Opmaint team, I'm excited to present my Permit to Work module for Opmaint CMMS."*
- *"PTW is safety-critical. If a worker enters a confined space or sparks fly during welding without isolation, lives are at risk. Therefore, every single business rule is enforced strictly on the server."*
- *"Our biggest architectural highlight is the **Data-Driven Permit-Type Abstraction**. Rather than creating separate tables or forms for Hot Work, Confined Space, Height, and LOTO, we have one core `permits` table with a `type_data` JSONB column."*
- *"The registry in `src/lib/permits/registry.ts` is the single source of truth. From this definition, `buildTypeDataZodSchema` dynamically generates Zod schemas on the fly, and `<DynamicTypeForm />` renders the UI fields dynamically."*

### Minute 1:00 - 2:00: Pure State Machine & Invariants
- *"Look at `src/lib/permits/state-machine.ts`. It's a completely pure TypeScript module with zero database or network dependencies. That makes it lightning fast, 100% deterministic, and trivial to unit test."*
- *"Notice rule #1: **Zero Self-Approval**. Even an Admin or Safety Officer cannot approve their own permit. That is enforced right here in the pure transition function, not just in UI button hiding."*
- *"Notice rule #2: **Area-Scoped Ownership**. Area Owners can only sign off on permits in their assigned physical zone."*
- *"Notice rule #3: An expired permit can never be reactivated or resumed. Terminal states reject every subsequent action."*

### Minute 2:00 - 3:00: DB Immutability & Dual Expiry
- *"In safety audits (OSHA / ISO 45001), audit logs must be tamper-proof. In `src/lib/db/triggers.sql`, we deployed a real PostgreSQL trigger `prevent_audit_log_modification` that aborts any `UPDATE` or `DELETE` at the database engine level."*
- *"For permit expiration, we built a **Dual Expiry Engine**:*
  1. *A lazy check on every read and write inside a transaction (`checkAndApplyLazyExpiry`) so even a curl request at 14:01 will instantly transition an expired permit.*
  2. *A scheduled Vercel cron job hitting `/api/cron/expire` every 10 minutes to sweep permits when no users are active."*

### Minute 3:00 - 5:00: Live Demo
- *"Let's see it in action at `localhost:3000`."*
- *"On the login page, we have 1-click personas with realistic Chennai industrial corridor plants (Manali Petrochemicals & Sriperumbudur Advanced Manufacturing)."*
- *"Log in as Karthik (`REQUESTER`). On the dashboard, notice the high-density industrial layout with active countdown clocks, expiring soon alerts (<2h), and status tabs."*
- *"Open `PTW-2026-0005`. Notice the **SIMOPS Hazard Detection**: our system detected an active Confined Space permit overlapping this Hot Work job on the same area, warning operators of severe explosion risks."*
- *"Log out and quick-login as Senthil (`AREA_OWNER`). Switch to 'Pending My Approval'. Open the permit, review the gas tests, sign on the HTML5 Canvas signature pad, and approve. The signature and audit log are captured immediately."*
- *"Log in as Rajesh (Area Owner 2). Notice that Rajesh cannot approve Senthil's permit because his assignment is limited to Sriperumbudur."*

### Minute 5:00 - 6:30: Extensibility Proof & Test Suite
- *"Let's run the test suite in the terminal: `npm test`."*
- *"All 53 tests pass in under 2 seconds across 4 test suites."*
- *"Look closely at `src/tests/permit-type-registry.test.ts`. We registered a dynamic 5th type — **Excavation** (trench depth, underground utilities checked, soil type) — and successfully validated and created an Excavation permit with **zero changes to routes, state machine, or schema code**."*

### Minute 6:30 - 7:30: Plant Walk-Around QR & Public View
- *"In industrial facilities, safety inspectors perform walk-arounds. In our permit detail view, click 'Plant QR Code' or 'Public Inspection View'."*
- *"This opens `/permits/[id]/public` with an SVG QR code, live validity window countdown, verified gas test readings, and approver signatures. It's fully printable and mobile-friendly."*

### Minute 7:30 - 8:00: Wrap-Up & AI Transparency
- *"Finally, as detailed in `README.md`, I used AI as an accelerator for test scaffolding and realistic Indian plant seed fixtures, but took full control of the core architecture: rejecting flawed AI suggestions like handling immutability in middleware, and instead implementing database-level triggers and strict zero-self-approval."*
- *"Thank you for your time and review! I look forward to your feedback."*
