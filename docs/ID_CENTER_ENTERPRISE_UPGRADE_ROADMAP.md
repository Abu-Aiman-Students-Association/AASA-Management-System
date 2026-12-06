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
