# AASA ID Center — Enterprise Upgrade Roadmap

**Status:** Planning baseline created; implementation and production verification are not yet complete.  
**Base:** Existing AASA ID Center on `main`.  
**Branch:** `feature/id-center-enterprise-upgrade`

## Product objective

Upgrade the existing AASA ID Center into a secure, modern identity and credential lifecycle service suitable for a large educational association or institution. Preserve AASA's canonical Membership identity as the single source of truth. ID Center owns card issuance, renewal, replacement, printing, revocation and credential verification; it must not create or edit member identities.

This is an AASA association credential system. Any future student/staff institutional credentials must be introduced only through an explicitly approved identity source and ownership boundary, not by silently treating association members as school students or employees.

## Verified existing foundation

The current source already includes:
- Dedicated ID Center workspace and card register.
- Active-member eligibility checks and permission-gated issue/revoke controls.
- Existing `aasa_issue_member_card` and `aasa_revoke_member_card` RPC workflows.
- Front/back CR80 card preview and browser printing.
- QR generation and public verification route.
- English, Hausa and Arabic UI copy.
- Private member-photo handling across the current and legacy storage buckets.
- Existing card/member identity separation and regression tests.

The current implementation is not yet evidence of enterprise production readiness. Browser, privacy, authorization and recovery tests remain necessary.

## Non-negotiable architecture rules

1. Membership remains the canonical person/member record.
2. ID Center alone owns credential lifecycle operations.
3. All privileged operations are enforced in PostgreSQL/RPCs, not only in the UI.
4. Deny by default; separate read, issue, renew, replace, revoke, print/export and configuration permissions.
5. Public verification returns minimum necessary information and never exposes private member fields or raw storage paths.
6. QR tokens are unguessable, revocable, rate-limited at the verification boundary and never treated as proof of identity without a live server-side status check.
7. No fabricated member/card records; no destructive data migration without backup, inventory and verified rollback.
8. Preserve existing card numbers, QR verification compatibility and historical audit evidence unless a reviewed migration explicitly provides a safe transition.

## Upgrade phases

### Phase 1 — Baseline and security acceptance
- Trace the full UI → RPC → database → storage → public verification path.
- Inventory card tables, constraints, indexes, triggers, policies, grants, RPC signatures and migrations.
- Confirm card-number uniqueness and one-active-card-per-member invariant at database level.
- Test authorised and denied issue/revoke/print/read actions.
- Confirm revoked, expired, suspended-member and deleted/unknown-token behaviour.
- Review QR token exposure, public response fields, rate limiting and signed-photo URL lifetime.
- Produce a findings matrix before schema changes.

### Phase 2 — Credential lifecycle
- Add explicit lifecycle states and transition rules where missing: pending, active, expired, suspended, revoked, replaced.
- Add renewal and replacement workflows with reason, actor, timestamp and predecessor/successor links.
- Keep old cards historically verifiable as revoked/replaced without presenting them as valid.
- Add expiry policy configuration only after AASA confirms its membership/card validity policy.

### Phase 3 — Enterprise issuance operations
- Search, filters, pagination and server-side reporting.
- Bulk issue/renew/print with preview, eligibility validation and per-record outcomes.
- Batch jobs must be idempotent, resumable and auditable.
- Card template/version management with approval and immutable issued-card snapshots.
- Controlled reprint tracking and duplicate-print warnings.

### Phase 4 — Digital credentials
- Authenticated member wallet showing the current card.
- Secure PDF export and mobile-friendly digital card.
- Optional offline verification using signed, time-bounded status snapshots with explicit stale-data warning.
- NFC or wallet credential support only after threat modelling and platform requirements are approved.

### Phase 5 — Verification and analytics
- Public verification page with minimal disclosure and accessible EN/HA/AR presentation.
- Verification event logging with privacy-aware retention and abuse controls.
- Operational metrics: issued, active, expired, revoked, replaced, pending and failed batches.
- Exportable reports restricted by permissions.

### Phase 6 — Release readiness
- Regression tests, database positive/negative authorization tests and browser tests on mobile/desktop.
- Backup and rollback rehearsal for every migration.
- Verify existing cards and QR links remain compatible.
- Deploy only after explicit release approval; no direct unreviewed changes to `main`.

## Acceptance criteria

The upgrade is complete only when:
- Existing member identities and card history are preserved.
- Only eligible members can receive a card, enforced server-side.
- No user can issue/revoke/renew/replace beyond their explicit permissions.
- Duplicate active cards are prevented by database constraints, not just UI checks.
- Every lifecycle action is attributable and auditable.
- Revoked/expired/replaced cards never verify as active.
- Public verification discloses only approved fields.
- Bulk operations are safe to retry and report partial failures clearly.
- EN/HA/AR, RTL, mobile and print layouts are tested.
- CI, database tests and authenticated browser tests pass.

## Immediate next task

Complete Phase 1 as a read-only investigation of the current `main` implementation and connected database evidence. Do not alter production data, apply migrations, or deploy during this baseline. Record each finding with file/migration/RPC/test evidence, then propose the smallest safe implementation sequence.


## Phase 1 — Initial source inspection (read-only)

**Inspection scope:** main frontend source, public verification Edge Function, package scripts and implementation-status documentation. No database connection, production data, migration, deployment or application code change was performed in this inspection.

### Confirmed from source

| Area | Evidence | Finding |
|---|---|---|
| Admin ID Center | src/IDCenterModule.tsx | Lists cards and members; calls issue/revoke RPCs; creates a five-minute signed photo URL for card preview; QR token is embedded in the verification URL. |
| Public route | src/App.tsx | A ?verify= route renders the public verification component without requiring the admin portal. |
| Public verification UI | src/VerifyMemberCard.tsx | Calls the aasa-public-card-verification Edge Function; displays member name, member number, membership category, card reference and issue date only after a valid response. |
| Public verification function | supabase/functions/aasa-public-card-verification/index.ts | Looks up an active card by QR token, then confirms the linked member is active; returns a deliberately limited set of member/card fields and sets Cache-Control: no-store. |
| Card print layout | src/IDCenterModule.tsx | Current reverse side prints nationality, country/state of residence, LGA, ward, occupation, phone and residential address. This is excessive personal information for a portable card and creates avoidable exposure if a card is lost or photographed. Recommend removing these fields from the physical card and retaining them only in permission-controlled member records. |
| Public function boundary | supabase/functions/aasa-public-card-verification/index.ts | Uses the Supabase service-role key server-side and does not expose it to the browser in this file. CORS currently allows all origins; because the endpoint is intentionally public and token-gated, review abuse controls and rate limiting rather than assuming CORS is an access-control mechanism. |
| Build scripts | package.json | npm run build runs TypeScript project build and Vite production build. No dedicated test script is declared in this package manifest. |

### Findings and risk classification

1. **High — physical-card privacy:** the current printed reverse side includes contact and residential/location details. This should be reduced to the minimum approved credential fields before broad issuance.
2. **Needs database evidence — QR token strength and lifecycle:** the frontend validates UUID syntax, but that does not prove token entropy, secure generation, uniqueness, or rotation/revocation behaviour. Inspect the table defaults and issuing RPC.
3. **Needs database evidence — duplicate prevention:** the UI calculates eligibility from the first 1,000 cards returned and hides members with an active card. This is a presentation safeguard only; a database uniqueness constraint/transactional invariant must be verified.
4. **Needs operational evidence — abuse protection:** the public verification function performs a service-role lookup and has no visible rate limiter in this function source. Confirm whether gateway-level protection or another shared control exists before concluding the endpoint is unprotected.
5. **Positive source finding — public response minimisation:** the Edge Function returns only member number, name, membership type, card number and issue date; it does not return contact details, address, photo or storage paths.
6. **Positive source finding — live status check:** public verification checks both card status and current member status before returning a valid result.
7. **Outstanding — RPC/database security:** the SQL definitions, grants, RLS policies, constraints, indexes, audit triggers and migration history for aasa_member_cards, aasa_issue_member_card, aasa_revoke_member_card and aasa_list_id_center_members have not yet been independently inspected. No claim is made that database-level protections have passed.
8. **Outstanding — runtime verification:** no live positive/negative role tests, browser tests, rate-limit tests, backup/restore rehearsal or production deployment test has been run in this phase.

### Next Phase 1 evidence required

- Locate and inspect the exact migrations and definitions for the four ID Center database objects/RPCs.
- Verify database uniqueness, one-active-card-per-member enforcement, token generation and permission checks.
- Inspect audit-event coverage and grants/RLS on card and member records.
- Confirm edge-function deployment configuration, gateway protections and public endpoint behaviour.
- Then publish a complete findings matrix and a minimal, ordered implementation plan. Until this evidence is collected, Phase 1 remains **in progress**.
