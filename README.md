# Opmaint Permit to Work (PTW) Module

A safety-critical Permit to Work (PTW) module for Opmaint CMMS that authorizes hazardous industrial jobs (Hot Work, Confined Space Entry, Working at Height, Electrical Isolation/LOTO) with rigorous multi-role sign-offs, dynamic safety validation, an immutable audit trail, and automatic validity window expiry.

---

## Architecture & The Permit-Type Abstraction

Instead of hardcoding separate forms and validation routes for each permit type, all permits share a unified core entity (`permits` table) paired with a `type_data` JSONB payload.

```
+-----------------------------------------------------------------------------------+
|                           Permit Type Registry                                    |
| (Hot Work, Confined Space, Working at Height, Electrical LOTO, Excavation...)     |
+-----------------------------------------+-----------------------------------------+
                                          |
                      +-------------------+-------------------+
                      |                                       |
                      v                                       v
        Dynamic Zod Schema Generator                Dynamic UI Form Generator
          (buildTypeDataZodSchema)                    (<DynamicTypeForm />)
                      |                                       |
                      +-------------------+-------------------+
                                          |
                                          v
                              Pure State Machine Engine
                            (transition / role checks)
```

Adding a 5th permit type (e.g., **Excavation**) requires **only adding one definition** to the registry. The dynamic schema engine automatically derives Zod validators and the UI dynamically renders corresponding form controls with zero modifications to routes, models, or state logic.

---

## DECISIONS (Where the spec was silent)

1. **Database-Level Immutability for Audit Trail:** In addition to application-level append-only logic, a PostgreSQL trigger (`prevent_audit_log_modification`) is deployed on `permit_audit_log` that raises an exception on any `UPDATE` or `DELETE` statement.
2. **Dynamic Schema Validation Architecture:** Zod schemas are generated dynamically via `buildTypeDataZodSchema()` which combines primitive field constraints (`min`, `max`, `options`) with type-level safety refinements (e.g. LEL < 5%, O2 19.5%–23.5%, minimum 10m combustible radius, and gas test age < 2 hours).
3. **Strict Zero-Self-Approval Policy:** Enforced in the pure state machine across all roles: no user may approve or reject their own permit even if they possess `ADMIN` or `SAFETY_OFFICER` privileges.
4. **Resumption from Suspension Time Window:** When resuming a `SUSPENDED` permit, the state machine verifies `now < planned_end`. If the shift validity window has elapsed, resumption is strictly rejected with `PERMIT_EXPIRED` and a new permit must be raised.
5. **Pending Approval Edit Invalidation:** If a draft is modified after submission while in `PENDING_APPROVAL`, any partial approvals are reset and the change is audited with before/after diffs to guarantee approvers only sign off on finalized work scopes.
6. **Dual Expiry Engine (Lazy + Cron Sweep):**
   - **Why both exist:** Free-tier cloud crons (Vercel cron) fire on coarse intervals (every 10 minutes). If a permit expires at 14:00:00, a worker could theoretically hit the API at 14:02:00 before the 14:10:00 cron sweep.
   - **The Solution:** Every single API read and write executes `checkAndApplyLazyExpiry(permit, now)` inside the transaction before processing. The cron sweeps in the background when no users are active, while the lazy check guarantees strict millisecond-level correctness on every query.
7. **Extension Limits:** Extensions are capped at 4 hours maximum per request, and at most 2 extensions total per permit (`extension_count <= 2`), requiring Safety Officer approval.

---

## API Error Response Contract

All API error responses follow a uniform JSON schema with mapped HTTP status codes:
```json
{
  "error": {
    "code": "SELF_APPROVAL_FORBIDDEN",
    "message": "Safety Violation: A user can NEVER approve their own permit",
    "details": null
  }
}
```
- `403 Forbidden`: `SELF_APPROVAL_FORBIDDEN`, `WRONG_AREA`, `FORBIDDEN_ROLE`, `NOT_PERMIT_OWNER`
- `409 Conflict`: `ILLEGAL_TRANSITION`, `WORK_NOT_ALLOWED`, `EDIT_FORBIDDEN`
- `422 Unprocessable`: `NOT_ALL_APPROVED`, `BEFORE_START_TIME`, `PERMIT_EXPIRED`, `MANDATORY_REASON_REQUIRED`, `SAFETY_VALIDATION_FAILED`, `EXTENSION_LIMIT_REACHED`

---

## KNOWN_ISSUES (Tracking & Simplifications)

- Local development uses Node.js with in-memory / local test suites and Neon connection pooling for serverless environments.
- In-memory mock tests run against the pure state machine and dynamic schema without requiring a local Postgres daemon.

---

## Setup & Running Tests

```bash
# Install dependencies
npm install

# Run TypeScript strict typecheck
npm run typecheck

# Run test suite (38 unit & invariant tests)
npm run test
```
