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


## Phase 1 — Database migration review (read-only, partial evidence)

### Confirmed migration evidence

1. Migration `20261104100300_separate_id_center_read_access.sql` creates/updates the `cards.read` permission and uses it in the `aasa_member_cards` SELECT RLS policy. The migration also creates `aasa_list_id_center_members()`, `aasa_issue_member_card(uuid)` and `aasa_revoke_member_card(uuid)`.
2. The three RPCs are declared SECURITY DEFINER with an empty search_path. Their execute grants are revoked from PUBLIC/anon/authenticated and then granted to authenticated. The list RPC checks authenticated identity and `cards.read`; issue checks `cards.issue`; revoke checks `cards.revoke`.
3. Issue RPC checks active membership and a non-empty photo path, then checks for an existing active card before inserting. It records an audit event. Revoke changes an active card to revoked and records an audit event.
4. Migration `20261104100700_reduce_id_center_member_lookup_fields.sql` narrows the list RPC output compared with its earlier version, but it still returns email, phone, address, nationality, residence, LGA, ward and occupation to the authorised ID Center reader.
5. Migration `20261029150000_member_card_public_verification.sql` defines a private SECURITY DEFINER verifier with empty search_path and a public invoker wrapper callable by anon/authenticated. It calculates validity using both card and member status and exposes only the limited verification columns. The currently inspected frontend Edge Function uses a separate service-role lookup path; both verification paths must be kept consistent and the deployed route must be confirmed.
6. The migration directory currently contains no obvious migration that creates the base `aasa_member_cards` table or its original indexes/constraints. The exact base table DDL and any externally-applied schema changes therefore remain unverified from this repository snapshot.

### Findings requiring resolution before implementation

- **High — race condition risk to verify:** the issue RPC performs a SELECT-then-INSERT check for an existing active card. In the inspected function body there is no explicit row lock or advisory lock. Unless a database unique/partial unique index independently prevents two active cards for one member, concurrent issue requests could both pass the check. The relevant table DDL/index definitions were not found in the inspected migration set, so this is a risk to verify, not a confirmed exploit.
- **High — card-number and QR-token uniqueness unverified:** the issue RPC generates a card number from a UUID fragment and relies on the table default for qr_token. The unique constraints/default expressions were not visible in the migrations inspected.
- **Medium — ID Center lookup limit:** the member lookup RPC returns at most 500 members. The frontend also loads at most 1,000 card rows. This will not scale to a large institution without server-side search, pagination and aggregate metrics.
- **Medium — privacy minimisation:** authorised ID Center lookup currently returns contact and residential details, and the physical card reverse side prints several of them. Separate the credential's display attributes from the confidential membership profile.
- **Medium — verification path duplication:** a SQL public verification RPC and a service-role Edge Function both exist in source. Confirm which is deployed/used, retire or consolidate the unused path only after compatibility review, and ensure both paths return identical safe outcomes.
- **Outstanding — database truth:** no live Supabase catalog inspection was performed. RLS, grants, table constraints, token defaults, triggers and actual production migration state cannot be certified from source migrations alone.

**Phase 1 status remains IN PROGRESS.** Do not deploy schema or application changes until the base table DDL/indexes and actual production database state are inspected. Next implementation should begin with a reviewed database invariant for one active card per member and unique card/QR tokens, then add tests for concurrent issuance and permission-denied operations. Preserve current card history and QR compatibility.


## Phase 1 — Live Supabase catalog verification (read-only, 2026-12-06)

**Connected project:** `AASA-Management-System` (`pedmroseihpaflbzqgkf`), region `eu-west-1`, PostgreSQL 17.11, status `ACTIVE_HEALTHY`. Queries in this section were read-only SELECT/catalog inspections. No data, schema, policies, functions, migrations or deployments were changed.

### Confirmed live `public.aasa_member_cards` schema

- Columns: `id` UUID PK default `gen_random_uuid()`; `member_id` UUID NOT NULL; `card_number` TEXT NOT NULL; `qr_token` UUID NOT NULL default `gen_random_uuid()`; `status` TEXT NOT NULL default `active`; `issued_by` UUID NOT NULL; `issued_at` timestamptz NOT NULL default `now()`; nullable `revoked_by`, `revoked_at`, `card_template_version`, `card_file_path`; and `created_at` timestamptz NOT NULL default `now()`.
- Constraints: primary key on `id`; UNIQUE on `card_number`; UNIQUE on `qr_token`; FK `member_id` → `aasa_members(id)` ON DELETE RESTRICT; issuer/revoker FKs to `auth.users`; status check limited to active/revoked/expired; and a check requiring revoked timestamp and actor when status is revoked.
- Indexes: unique indexes for card number, QR token and primary key; supporting `(member_id,status)` index.
- RLS is enabled. Live SELECT policies include `cards.read` permission and a member-own-card policy. A DELETE policy exists for the platform super-admin bootstrap permission; no direct INSERT/UPDATE policies were found in the catalog query, consistent with RPC-based writes.

### Live RPC security evidence

- `aasa_issue_member_card(uuid)`, `aasa_revoke_member_card(uuid)`, and `aasa_list_id_center_members()` are SECURITY DEFINER with `search_path = ''`; catalog privilege checks show authenticated EXECUTE=true, anon=false, PUBLIC=false.
- `aasa_verify_member_card(uuid)` is SECURITY INVOKER; anon/authenticated execute is enabled for public verification.
- The live issue RPC confirms active-member/photo eligibility and checks for an existing active card before inserting. It has no explicit lock around that check.
- Live card counts at inspection: 45 active and 2 revoked (47 total). A read-only duplicate scan found no member with more than one active card at that moment.
- The current database therefore confirms unique card numbers and QR tokens, but **does not show a unique partial index or constraint for one active card per member**. The observed absence of duplicates does not prevent a race during concurrent issuance.

### Security advisor findings observed

- Supabase security advisor reported one anonymous-executable SECURITY DEFINER function: `public.aasa_verify_payment_receipt(uuid)`. This is outside the ID Center feature scope but requires separate review of its response fields, token handling and authorization before treating the wider AASA API as security-cleared.
- Advisor also reports 33 authenticated-executable SECURITY DEFINER functions, including the three ID Center RPCs. This is not automatically a vulnerability: each function must enforce its own authorization, which the ID Center issue/revoke/list definitions visibly check. The remaining functions require a broader separate review.
- Advisor reported leaked-password protection disabled in Supabase Auth; this is an account-level hardening item outside the ID Center schema change.
- A table-list advisory flags RLS disabled on three `private` legacy mapping tables. A direct catalog privilege check found no anon/authenticated SELECT/INSERT/UPDATE/DELETE grants on those tables. They are not directly exposed through those roles in the inspected grants, but enabling RLS still requires dependency and service-role review; no automatic change was made.
- Security advisor also reports five RLS-enabled tables with no policies: `private.super_admin_bootstrap`, `public.aasa_member_number_counters`, `public.aasa_member_number_history`, `public.aasa_secret_ballots`, and `public.aasa_vote_receipts`. These may be intentionally service-role/RPC-only. Review ownership, grants and function access before adding policies.

### Updated findings and decision

1. **Confirmed medium/high — missing DB invariant for one active card per member:** current data has no duplicate active cards, but the database does not enforce the invariant. The current SELECT-then-INSERT RPC can race. Proposed fix: after checking current active-card data and confirming intended business rules, add a partial unique index on `member_id WHERE status='active'` (or an equivalent transactionally safe design), then handle unique-violation responses cleanly. This is a proposed change only; it has NOT been applied.
2. **Positive — card number and QR token uniqueness:** both have live unique constraints; QR UUID has a database default.
3. **Positive — card status consistency:** check constraints require valid statuses and revoked metadata.
4. **Positive — no current duplicate active cards:** live duplicate query returned zero rows.
5. **Medium — list and UI caps remain:** member RPC limit 500 and frontend card fetch limit 1,000 still need server-side pagination/search.
6. **Medium — privacy and duplicated verification concerns remain:** previously documented PII and two verification paths still require product-level review.
7. **Separate security follow-up:** inspect `aasa_verify_payment_receipt(uuid)` because the advisor flags it as anon-executable SECURITY DEFINER; do not conflate this finding with ID Center verification.

### Phase 1 status and next safe step

Phase 1 live catalog verification is now substantially evidenced, but not fully accepted: no authenticated negative/positive RPC tests, concurrency test, browser test, deployed Edge Function configuration/rate-limit test, or backup/restore rehearsal has been performed. No production mutation has occurred.

Next step is to prepare a narrowly scoped migration proposal for the one-active-card-per-member invariant, including preflight duplicate check, safe failure/rollback plan, RPC error handling and regression/concurrency tests. Review the migration on the feature branch and obtain explicit approval before applying it to production.
