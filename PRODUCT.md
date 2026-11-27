# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Technicians & Contractor Supervisors (`REQUESTER`)**: Raise hazardous work permits, define task bounds, coordinate isolation, and submit completion housekeeping notes.
- **Production & Area Owners (`AREA_OWNER`)**: Approvers who physically own plant zones, verifying equipment de-energization and safe handover for equipment strictly inside their designated areas.
- **Safety Officers (`SAFETY_OFFICER`)**: EHS leads possessing unilateral Stop-Work authority (instant suspension), responsible for safety precautions sign-off and final site closure verification.
- **Plant Operations Directors (`ADMIN`)**: Oversee plant hierarchy, user role assignments, and statutory safety audit records.

## Product Purpose

Permit to Work (PTW) module for Opmaint CMMS. A digital safety-critical authorization system that prevents industrial fatalities and workplace injuries by requiring multi-role sign-offs, dynamic safety checks, and strict time-window enforcement before dangerous industrial work begins in high-risk manufacturing plants.

## Positioning

Unlike generic CRUD task trackers with a "permit" label, this system models real industrial EHS compliance: zero self-approvals, geographic area ownership boundaries, pure mathematical state machines, database-enforced immutable audit trails, and automatic shift expiry that functions even when no browser is open.

## Operating Context

- **Environment:** High-risk continuous manufacturing plants (petrochemical distillation, automated automotive assembly, high-voltage substations, and boiler rooms). Real plant examples include the Manali Petrochemical Corridor and Sriperumbudur SIPCOT Industrial Park in Chennai.
- **Shop-Floor Conditions:** Mobile devices held with work gloves outdoors in bright sunlight and dusty/humid conditions.
- **Risk Level:** Life-critical. An unauthorized ignition near volatile solvent vapors or failure to Lockout/Tagout (LOTO) a 33kV switchgear leads to fatal explosions or electrocution.

## Capabilities and Constraints

- **Single Core Entity with Dynamic Abstraction:** One shared `permits` table paired with dynamic `type_data` JSONB schemas for Hot Work, Confined Space Entry, Working at Height, and Electrical Isolation (LOTO).
- **Zero-Touch 5th Type Extensibility:** New hazardous work classifications (e.g. Excavation & Trenching) can be added as data definitions with zero modifications to application routes or core models.
- **Strict Invariants:**
  - Zero self-approval across all roles (including Admin and Safety Officer).
  - Area Owners cannot sign off outside their assigned areas.
  - Permits auto-expire at planned end time; expired permits are terminal and cannot be reopened.
  - Work can only be logged against `ACTIVE` permits.
- **Dual Expiry Engine:** 10-minute automated background cron sweep (`/api/cron/expire`) backed by transactional millisecond-level lazy expiry on every API query.

## Brand Commitments

- **Tone & Voice:** Authoritative, disciplined, precise, safety-first.
- **Industrial Standards:** OSHA / ISO compliant color-coding and status terminology.

## Evidence on Hand

- 11 pre-seeded realistic Indian plant permits spanning all 10 states (including active permits with countdowns and permits expiring within 45 minutes).
- 49 automated Vitest test cases validating the state transition matrix, self-approval prevention, area scoping, dynamic Zod validation, and injectable mock-clock expiry.

## Product Principles

1. **Auditability and Correctness Outrank Cleverness:** Every state change, edit, or approval must generate an immutable, trigger-protected database audit record.
2. **Glove-Friendly & Sunlight-Readable Ergonomics:** High-contrast color tokens (WCAG AAA $\ge 7:1$), large tap targets ($\ge 48\text{px}$), and one-handed reachable actions.
3. **Fail-Safe by Default:** Ambiguity or missing sign-offs automatically halts work. Resuming from suspension after time window expiry is strictly blocked.

## Accessibility & Inclusion

- WCAG AAA contrast for status telemetry and gas readings.
- High-visibility status indicator badges with distinct iconography (never color alone).
- Full keyboard navigation and visible focus rings.
